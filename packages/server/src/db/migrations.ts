import type { DatabaseSync } from 'node:sqlite';

export interface MigrationDefinition {
  version: number;
  name: string;
  sql: string;
}

const MIGRATIONS: readonly MigrationDefinition[] = [
  {
    version: 1,
    name: '001_system_design_foundation',
    sql: `
CREATE TABLE IF NOT EXISTS sd_user_profiles (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  target_level TEXT NOT NULL CHECK (target_level IN ('junior', 'mid', 'senior')),
  daily_goal_minutes INTEGER NOT NULL CHECK (daily_goal_minutes >= 5 AND daily_goal_minutes <= 240),
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO sd_user_profiles (
  id, display_name, target_level, daily_goal_minutes, total_xp, created_at, updated_at
) VALUES (
  'local-learner', 'Local Architect', 'mid', 30, 0, datetime('now'), datetime('now')
);

CREATE TABLE IF NOT EXISTS sd_lesson_progress (
  user_id TEXT NOT NULL REFERENCES sd_user_profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  world_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('not_started', 'in_progress', 'completed')),
  content_version INTEGER NOT NULL DEFAULT 1,
  completed_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS sd_lesson_progress_world_idx
  ON sd_lesson_progress (user_id, world_id, status);

CREATE TABLE IF NOT EXISTS sd_challenge_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES sd_user_profiles(id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL,
  challenge_type TEXT NOT NULL,
  score REAL NOT NULL,
  max_score REAL NOT NULL,
  passed INTEGER NOT NULL CHECK (passed IN (0, 1)),
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  submission_json TEXT NOT NULL,
  evaluation_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS sd_challenge_attempts_user_challenge_idx
  ON sd_challenge_attempts (user_id, challenge_id, created_at DESC);

CREATE INDEX IF NOT EXISTS sd_challenge_attempts_recent_idx
  ON sd_challenge_attempts (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sd_xp_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES sd_user_profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('lesson_complete', 'challenge_first_pass', 'review_pass', 'achievement_bonus')
  ),
  source_id TEXT NOT NULL,
  xp_amount INTEGER NOT NULL CHECK (xp_amount >= 0),
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS sd_xp_events_once_idx
  ON sd_xp_events (user_id, event_type, source_id)
  WHERE event_type IN ('lesson_complete', 'challenge_first_pass', 'achievement_bonus');

CREATE INDEX IF NOT EXISTS sd_xp_events_user_idx
  ON sd_xp_events (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sd_user_skills (
  user_id TEXT NOT NULL REFERENCES sd_user_profiles(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  passed_count INTEGER NOT NULL DEFAULT 0 CHECK (passed_count >= 0),
  mastery_score REAL NOT NULL DEFAULT 0 CHECK (mastery_score >= 0 AND mastery_score <= 100),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE IF NOT EXISTS sd_user_achievements (
  user_id TEXT NOT NULL REFERENCES sd_user_profiles(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TEXT NOT NULL,
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS sd_review_schedule (
  user_id TEXT NOT NULL REFERENCES sd_user_profiles(id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL,
  repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
  interval_days REAL NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
  ease_factor REAL NOT NULL DEFAULT 2.5 CHECK (ease_factor >= 1.3),
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  passed_count INTEGER NOT NULL DEFAULT 0 CHECK (passed_count >= 0),
  accuracy_rate REAL NOT NULL DEFAULT 0 CHECK (accuracy_rate >= 0 AND accuracy_rate <= 100),
  mastery_estimate REAL NOT NULL DEFAULT 0 CHECK (mastery_estimate >= 0 AND mastery_estimate <= 100),
  last_reviewed_at TEXT,
  next_review_at TEXT NOT NULL,
  PRIMARY KEY (user_id, challenge_id)
);

CREATE INDEX IF NOT EXISTS sd_review_schedule_due_idx
  ON sd_review_schedule (user_id, next_review_at);
`,
  },
];

export function applyMigrations(db: DatabaseSync): number[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare(`SELECT version FROM schema_migrations ORDER BY version ASC`)
    .all() as Array<{ version: number }>;
  const appliedSet = new Set(appliedRows.map((row) => row.version));

  const newlyApplied: number[] = [];

  for (const migration of MIGRATIONS) {
    if (appliedSet.has(migration.version)) {
      continue;
    }

    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec(migration.sql);
      db.prepare(
        `INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)`,
      ).run(migration.version, migration.name, new Date().toISOString());
      db.exec('COMMIT;');
      newlyApplied.push(migration.version);
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  return newlyApplied;
}

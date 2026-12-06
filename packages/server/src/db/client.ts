import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applyMigrations } from './migrations.js';

export interface DatabaseHandle {
  db: DatabaseSync;
  close: () => void;
}

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  challenge_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  files_json TEXT NOT NULL,
  compilation_success INTEGER NOT NULL,
  visible_passed INTEGER NOT NULL,
  visible_total INTEGER NOT NULL,
  hidden_passed INTEGER NOT NULL,
  hidden_total INTEGER NOT NULL,
  structural_score REAL NOT NULL,
  overall_score REAL NOT NULL,
  passed_all INTEGER NOT NULL,
  execution_result_json TEXT NOT NULL,
  validation_result_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS attempts_challenge_idx ON attempts (challenge_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_reviews (
  id TEXT PRIMARY KEY,
  attempt_id TEXT REFERENCES attempts(id) ON DELETE SET NULL,
  challenge_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  review_json TEXT NOT NULL,
  architecture_score REAL NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_reviews_challenge_idx ON ai_reviews (challenge_id, created_at DESC);

CREATE TABLE IF NOT EXISTS drafts (
  challenge_id TEXT PRIMARY KEY,
  files_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS challenge_drafts (
  challenge_id TEXT NOT NULL,
  language TEXT NOT NULL,
  files_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (challenge_id, language)
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS notes_target_idx ON notes (target_type, target_id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

export function createDatabase(dbPath: string): DatabaseHandle {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(MIGRATION_SQL);

  const attemptColumns = db.prepare(`PRAGMA table_info(attempts)`).all() as Array<{ name: string }>;
  if (!attemptColumns.some((col) => col.name === 'language')) {
    db.exec(`ALTER TABLE attempts ADD COLUMN language TEXT NOT NULL DEFAULT 'typescript';`);
  }

  applyMigrations(db);

  return {
    db,
    close: () => {
      db.close();
    },
  };
}

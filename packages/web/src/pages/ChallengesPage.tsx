import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import type { ChallengeDifficulty, PatternCategory } from '@dp/shared';
import { api, type ChallengeWithProgress } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

export function ChallengesPage() {
  const [challenges, setChallenges] = useState<ChallengeWithProgress[]>([]);
  const [category, setCategory] = useState<'all' | PatternCategory>('all');
  const [difficulty, setDifficulty] = useState<'all' | ChallengeDifficulty>('all');

  useEffect(() => {
    api.getChallenges().then((res) => setChallenges(res.challenges));
  }, []);

  const filtered = useMemo(() => {
    return challenges.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (difficulty !== 'all' && c.difficulty !== difficulty) return false;
      return true;
    });
  }, [challenges, category, difficulty]);

  const difficultyVariant = (d: ChallengeDifficulty) => {
    switch (d) {
      case 'beginner':
        return 'success';
      case 'intermediate':
        return 'info';
      case 'advanced':
        return 'warning';
      case 'expert':
        return 'danger';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-4">
        <div>
          <h1 className="text-base font-semibold text-zinc-100">Implementation Challenges</h1>
          <p className="text-xs text-zinc-400">
            Solve real-world software engineering challenges across supported languages, evaluated for behavior, architecture, and optional AI critique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | PatternCategory)}
            className="h-8 rounded border border-[#27272a] bg-[#111113] px-2 text-xs text-zinc-200"
          >
            <option value="all">All Categories</option>
            <option value="creational">Creational</option>
            <option value="structural">Structural</option>
            <option value="behavioral">Behavioral</option>
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'all' | ChallengeDifficulty)}
            className="h-8 rounded border border-[#27272a] bg-[#111113] px-2 text-xs text-zinc-200"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-[#27272a] bg-[#111113]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#27272a] bg-[#18181b] text-[11px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-4 py-2.5">Challenge</th>
              <th className="px-4 py-2.5">Pattern</th>
              <th className="px-4 py-2.5">Difficulty</th>
              <th className="px-4 py-2.5">Mode</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#27272a]">
            {filtered.map((ch) => {
              const status = ch.progress?.status ?? 'not_started';
              return (
                <tr key={ch.id} className="hover:bg-[#18181b]/60">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/playground/${ch.id}`}
                        className="font-medium text-zinc-100 hover:text-blue-400"
                      >
                        {ch.title}
                      </Link>
                      {(ch.supportedLanguages ?? ['typescript']).map((lang) => (
                        <Badge
                          key={lang}
                          variant={lang === 'cpp' ? 'info' : 'secondary'}
                          className="font-mono text-[10px]"
                        >
                          {lang === 'cpp' ? 'C++20' : 'TS'}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">{ch.summary}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/patterns/${ch.patternId}`}
                      className="font-mono text-[11px] text-blue-300 hover:underline"
                    >
                      {ch.patternId}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={difficultyVariant(ch.difficulty)} className="capitalize">
                      {ch.difficulty}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary" className="capitalize">
                      {ch.mode}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {status === 'completed' ? (
                      <Badge variant="success">Completed ({ch.progress?.bestScore}%)</Badge>
                    ) : status === 'in_progress' ? (
                      <Badge variant="warning">In Progress ({ch.progress?.bestScore}%)</Badge>
                    ) : (
                      <span className="text-zinc-500">Not started</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" asChild>
                      <Link to={`/playground/${ch.id}`}>
                        <Play className="h-3 w-3" /> Solve
                      </Link>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import type { PatternCategory } from '@dp/shared';
import { api, type PatternWithChallenges } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';

const CATEGORIES: Array<{ key: 'all' | PatternCategory; label: string }> = [
  { key: 'all', label: 'All (22)' },
  { key: 'creational', label: 'Creational (5)' },
  { key: 'structural', label: 'Structural (7)' },
  { key: 'behavioral', label: 'Behavioral (10)' },
];

export function PatternsLibraryPage() {
  const [patterns, setPatterns] = useState<PatternWithChallenges[]>([]);
  const [category, setCategory] = useState<'all' | PatternCategory>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPatterns()
      .then((res) => setPatterns(res.patterns))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patterns.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.intent.toLowerCase().includes(q) ||
        p.problem.toLowerCase().includes(q)
      );
    });
  }, [patterns, category, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-4">
        <div>
          <h1 className="text-base font-semibold text-zinc-100">Design Patterns Library</h1>
          <p className="text-xs text-zinc-400">
            22 classic Gang of Four patterns with UML diagrams, TypeScript implementations, trade-offs, and interactive challenges.
          </p>
        </div>

        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter patterns..."
            className="pl-8"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setCategory(tab.key)}
            className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              category === tab.key
                ? 'border-blue-500/60 bg-blue-950/40 text-blue-200'
                : 'border-[#27272a] bg-[#111113] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-xs text-zinc-500">Loading patterns...</div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pattern) => {
            const completed = pattern.challenges.filter(
              (c) => c.progress?.status === 'completed',
            ).length;
            return (
              <Link
                key={pattern.id}
                to={`/patterns/${pattern.id}`}
                className="group flex flex-col justify-between rounded-md border border-[#27272a] bg-[#111113] p-3.5 transition-colors hover:border-zinc-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-100 group-hover:text-blue-400">
                      {pattern.name}
                    </span>
                    <Badge variant="secondary" className="capitalize">
                      {pattern.category}
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-400">
                    {pattern.intent}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#27272a] pt-2 text-[11px] text-zinc-500">
                  <span>
                    {pattern.challenges.length > 0
                      ? `${completed}/${pattern.challenges.length} challenge(s) solved`
                      : 'Documentation & UML'}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-zinc-200" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import type { PatternCategory } from '@dp/shared';
import { api, type PatternWithChallenges } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { MarkdownHeading, MarkdownInline } from '../components/ui/markdown';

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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPatterns()
      .then((res) => setPatterns(res.patterns))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load patterns'))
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
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-cc-border pb-3">
        <div className="space-y-1">
          <div className="font-mono text-[11px] text-cc-muted">
            [DP-LIB] 22 GANG OF FOUR PATTERNS
          </div>
          <MarkdownHeading level={1} underline={false}>
            Design Patterns Library
          </MarkdownHeading>
          <p className="text-[15px] text-cc-secondary">
            <MarkdownInline text="22 classic Gang of Four patterns with UML diagrams, TypeScript examples, trade-offs, and interactive challenges." />
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="pattern-search" className="sr-only">
            Filter design patterns
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cc-muted"
            aria-hidden="true"
          />
          <Input
            id="pattern-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter patterns..."
            className="pl-8"
          />
        </div>
      </div>

      <section className="space-y-3 rounded-md border border-cc-border bg-cc-well p-4" aria-labelledby="pattern-primer-title">
        <div>
          <div className="font-mono text-[11px] text-cc-muted">START HERE · NO PATTERN KNOWLEDGE ASSUMED</div>
          <h2 id="pattern-primer-title" className="mt-1 font-display text-lg font-bold text-cc-heading">
            A short guide to learning design patterns
          </h2>
          <p className="mt-1 max-w-4xl text-sm leading-relaxed text-cc-secondary">
            A design pattern is a reusable way to resolve a recurring design tension. It is a name for a relationship among objects and responsibilities, not a block of code to copy. Learn the pressure first; use the pattern only when its trade-offs fit.
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          <article className="rounded border border-cc-border bg-cc-surface p-3">
            <h3 className="font-semibold text-cc-accent">1 · Find the pressure</h3>
            <p className="mt-1 text-sm leading-relaxed text-cc-primary">Name what changes, what must stay stable, and what is currently coupled. A pattern is useful when it resolves that specific tension; adding classes without a real pressure is extra complexity.</p>
          </article>
          <article className="rounded border border-cc-border bg-cc-surface p-3">
            <h3 className="font-semibold text-cc-accent">2 · Choose a family</h3>
            <p className="mt-1 text-sm leading-relaxed text-cc-primary"><strong>Creational</strong> patterns control how objects are made. <strong>Structural</strong> patterns organize objects and interfaces. <strong>Behavioral</strong> patterns organize communication, decisions, and work over time.</p>
          </article>
          <article className="rounded border border-cc-border bg-cc-surface p-3">
            <h3 className="font-semibold text-cc-accent">3 · Read the collaboration</h3>
            <p className="mt-1 text-sm leading-relaxed text-cc-primary">For each pattern, identify the client, the abstraction it depends on, the concrete roles, and the direction a request or piece of data travels. The diagram and code should tell the same story.</p>
          </article>
        </div>
        <details className="rounded border border-cc-border bg-cc-surface p-3">
          <summary className="cursor-pointer text-sm font-semibold text-cc-heading">Core vocabulary and a pattern chooser</summary>
          <div className="mt-3 grid gap-4 text-sm leading-relaxed text-cc-primary md:grid-cols-2">
            <dl className="space-y-2">
              <div><dt className="inline font-semibold text-cc-heading">Object</dt><dd className="inline"> — a running value that combines data with operations that use or change that data.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Class</dt><dd className="inline"> — a definition from which objects can be created; many TypeScript patterns can also be written with functions and plain objects.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Method</dt><dd className="inline"> — a function exposed by an object or class.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Interface</dt><dd className="inline"> — a contract describing which operations a value provides, without prescribing how they work.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Dependency</dt><dd className="inline"> — another value or service that a part of a program needs in order to do its work.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Polymorphism</dt><dd className="inline"> — using different implementations through the same contract, letting the caller avoid concrete-type branches.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Coupling</dt><dd className="inline"> — how much one part knows about or relies on another.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Cohesion</dt><dd className="inline"> — how closely the responsibilities inside one part belong together.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Abstraction</dt><dd className="inline"> — the stable contract that hides details that may vary.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Composition</dt><dd className="inline"> — building behavior by connecting objects that delegate to one another.</dd></div>
              <div><dt className="inline font-semibold text-cc-heading">Trade-off</dt><dd className="inline"> — a benefit gained at a cost, such as easier extension but more indirection.</dd></div>
            </dl>
            <ul className="space-y-2">
              <li><strong className="text-cc-heading">Need to vary object creation?</strong> Begin with Factory Method, Abstract Factory, or Builder depending on whether one product, a compatible family, or step-by-step construction varies.</li>
              <li><strong className="text-cc-heading">Need to change an interface or compose objects?</strong> Compare Adapter, Facade, Decorator, Proxy, and Bridge by the relationship each preserves or changes.</li>
              <li><strong className="text-cc-heading">Need to vary an algorithm or coordinate behavior?</strong> Compare Strategy, State, Template Method, Observer, Mediator, and Chain by who chooses, owns, or receives the behavior.</li>
            </ul>
          </div>
        </details>
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by pattern category">
        {CATEGORIES.map((tab) => (
          <button
            type="button"
            key={tab.key}
            aria-pressed={category === tab.key}
            onClick={() => setCategory(tab.key)}
            className={`min-h-[44px] sm:min-h-0 rounded border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === tab.key
                ? 'border-cc-accent bg-cc-accent text-cc-accent-ink font-semibold'
                : 'border-cc-border-strong bg-cc-surface text-cc-primary hover:border-cc-border-control hover:text-cc-heading'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div role="status" className="py-6 text-xs text-cc-secondary">
          Loading patterns...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger"
        >
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded border border-cc-border bg-cc-surface p-6 text-xs text-cc-secondary">
          No patterns match &ldquo;{query}&rdquo; in the selected category.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((pattern) => {
            const completed = pattern.challenges.filter(
              (c) => c.progress?.status === 'completed',
            ).length;
            return (
              <Link
                key={pattern.id}
                to={`/patterns/${pattern.id}`}
                className="group flex flex-col justify-between rounded-md border border-cc-border bg-cc-surface p-3.5 transition-colors hover:border-cc-accent"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-cc-heading group-hover:text-cc-accent">
                      {pattern.name}
                    </span>
                    <Badge variant="secondary" className="capitalize">
                      {pattern.category}
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-cc-secondary">
                    <MarkdownInline text={pattern.intent} />
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-cc-border pt-2.5 font-mono text-xs text-cc-muted">
                  <span>
                    {pattern.challenges.length > 0
                      ? `${completed}/${pattern.challenges.length} challenge(s) solved`
                      : 'Documentation & UML'}
                  </span>
                  <span className="text-cc-accent">Open</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

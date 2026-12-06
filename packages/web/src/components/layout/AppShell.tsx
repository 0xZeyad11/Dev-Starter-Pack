import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Blocks,
  BookOpen,
  Code2,
  Cpu,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api, type HealthResponse } from '../../lib/api';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/patterns', label: 'Patterns', icon: BookOpen, end: false },
  { to: '/challenges', label: 'Challenges', icon: Code2, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: ReactNode;
  fullBleed?: boolean;
}) {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getHealth()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        // Ignore transient offline health poll
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex h-screen flex-col bg-[#09090b] text-zinc-100">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-[#27272a] bg-[#111113] px-4">
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-2 text-xs font-semibold tracking-tight text-zinc-100">
            <Blocks className="h-4 w-4 text-blue-500" />
            <span>PatternForge</span>
            <span className="rounded border border-[#27272a] bg-[#18181b] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              TS · C++
            </span>
          </NavLink>

          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-[#18181b] text-zinc-100 border border-[#27272a]'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 border border-transparent',
                    )
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          {health ? (
            <>
              <NavLink
                to="/settings"
                title={health.runner.message}
                className="flex items-center gap-1.5 rounded border border-[#27272a] bg-[#09090b] px-2 py-0.5 text-zinc-300 hover:border-zinc-600"
              >
                {health.runner.available ? (
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-3 w-3 text-amber-400" />
                )}
                <span className="font-mono">runner:{health.runner.mode}</span>
              </NavLink>
              <NavLink
                to="/settings"
                className="flex items-center gap-1.5 rounded border border-[#27272a] bg-[#09090b] px-2 py-0.5 text-zinc-300 hover:border-zinc-600"
              >
                <Sparkles
                  className={cn(
                    'h-3 w-3',
                    health.ai.configured ? 'text-blue-400' : 'text-zinc-500',
                  )}
                />
                <span className="font-mono">
                  {health.ai.configured ? `ai:${health.ai.provider}` : 'ai:off'}
                </span>
              </NavLink>
            </>
          ) : (
            <span className="flex items-center gap-1 text-zinc-500">
              <Cpu className="h-3 w-3" /> local
            </span>
          )}
        </div>
      </header>

      <main className={cn('flex-1 overflow-auto', fullBleed && 'overflow-hidden')}>
        {fullBleed ? children : <div className="mx-auto max-w-6xl px-6 py-6">{children}</div>}
      </main>
    </div>
  );
}

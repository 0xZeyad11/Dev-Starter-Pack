import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Code2,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import { sdApi } from '../../lib/sd-api';
import { cn } from '../../lib/utils';
import { useTrackStore } from '../../stores/track-store';

const DP_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/patterns', label: 'Patterns', icon: BookOpen, end: false },
  { to: '/challenges', label: 'Challenges', icon: Code2, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

const SD_NAV_ITEMS = [
  { to: '/sd', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/sd/map', label: 'Learning Map', icon: MapIcon, end: false },
  { to: '/sd/review', label: 'Review', icon: RotateCcw, end: false },
  { to: '/sd/skills', label: 'Skills & Badges', icon: Award, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: ReactNode;
  fullBleed?: boolean;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { track, setTrack } = useTrackStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (location.pathname.startsWith('/sd')) {
      setTrack('system-design');
    } else if (location.pathname !== '/settings') {
      setTrack('design-patterns');
    }
    setMobileMenuOpen(false);
  }, [location.pathname, setTrack]);

  useEffect(() => {
    if (location.pathname.startsWith('/sd')) {
      document.title = 'CoreCraft: System Design Studio';
    } else if (location.pathname === '/settings') {
      document.title = 'CoreCraft: Studio Settings';
    } else {
      document.title = 'CoreCraft: Design Patterns Studio';
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const sdDashQuery = useQuery({
    queryKey: ['sd', 'dashboard'],
    queryFn: sdApi.getDashboard,
    enabled: track === 'system-design',
  });

  const navItems = track === 'system-design' ? SD_NAV_ITEMS : DP_NAV_ITEMS;

  const handleTrackSwitch = (nextTrack: 'design-patterns' | 'system-design') => {
    setTrack(nextTrack);
    setMobileMenuOpen(false);
    if (nextTrack === 'system-design' && !location.pathname.startsWith('/sd')) {
      navigate('/sd');
    } else if (nextTrack === 'design-patterns' && location.pathname.startsWith('/sd')) {
      navigate('/');
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col bg-cc-canvas text-cc-primary',
        fullBleed ? 'h-dvh overflow-hidden' : 'min-h-dvh',
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-cc-accent focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-cc-accent-ink"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 shrink-0 border-b border-cc-border bg-cc-surface shadow-[0_2px_12px_rgba(25,45,34,0.04)]">
        <div className="mx-auto flex min-h-16 w-full max-w-[1600px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
          <div className="flex flex-nowrap items-center gap-2 sm:gap-4">
            <NavLink
              to={track === 'system-design' ? '/sd' : '/'}
              className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 text-xs font-semibold tracking-tight text-cc-heading"
            >
              <img
                src="/corecraft-logo.png"
                alt="CoreCraft logo"
                className="h-8 w-8 rounded-md object-contain"
              />
              <span className="font-display text-base font-bold">CoreCraft</span>
            </NavLink>

            <div
              role="group"
              aria-label="Track switcher"
              className="flex shrink-0 items-center rounded-xl border border-cc-border bg-cc-well p-1 text-xs"
            >
              <button
                type="button"
                aria-pressed={track === 'design-patterns'}
                onClick={() => handleTrackSwitch('design-patterns')}
                className={cn(
                  'min-h-[36px] rounded-lg px-3 py-1.5 font-medium transition-colors',
                  track === 'design-patterns'
                    ? 'border border-cc-border bg-cc-surface text-cc-heading shadow-sm'
                    : 'text-cc-secondary hover:text-cc-heading',
                )}
              >
                Design Patterns
              </button>
              <button
                type="button"
                aria-pressed={track === 'system-design'}
                onClick={() => handleTrackSwitch('system-design')}
                className={cn(
                  'min-h-[36px] rounded-lg px-3 py-1.5 font-medium transition-colors',
                  track === 'system-design'
                    ? 'bg-cc-accent font-semibold text-cc-accent-ink shadow-sm'
                    : 'text-cc-secondary hover:text-cc-heading',
                )}
              >
                System Design
              </button>
            </div>

            <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const dueBadge =
                  item.to === '/sd/review' &&
                  sdDashQuery.data &&
                  sdDashQuery.data.curriculumStats.dueReviewsCount > 0
                    ? sdDashQuery.data.curriculumStats.dueReviewsCount
                    : null;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-cc-tint-info text-cc-accent'
                          : 'text-cc-secondary hover:bg-cc-well hover:text-cc-heading',
                      )
                    }
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                    {dueBadge !== null && (
                      <span className="rounded bg-cc-warn px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cc-accent-ink tabular-nums">
                        {dueBadge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="ml-auto flex items-center gap-2 text-xs">
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-cc-border-control bg-cc-elevated px-3 text-xs font-semibold text-cc-heading hover:border-cc-accent xl:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="border-t border-cc-border bg-cc-canvas px-3 py-3 xl:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const dueBadge =
                  item.to === '/sd/review' &&
                  sdDashQuery.data &&
                  sdDashQuery.data.curriculumStats.dueReviewsCount > 0
                    ? sdDashQuery.data.curriculumStats.dueReviewsCount
                    : null;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[44px] items-center justify-between rounded-lg border border-transparent px-3 py-2 text-sm font-medium',
                        isActive
                          ? 'bg-cc-tint-info text-cc-accent'
                          : 'text-cc-secondary hover:bg-cc-surface hover:text-cc-heading',
                      )
                    }
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </span>
                    {dueBadge !== null && (
                      <span className="rounded bg-cc-warn px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cc-accent-ink">
                        {dueBadge} due
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>

          </nav>
        )}
      </header>

      <main
        id="main-content"
        className={cn('flex-1', fullBleed ? 'overflow-hidden' : 'overflow-x-hidden')}
      >
        {fullBleed ? (
          children
        ) : (
          <div className="mx-auto w-full max-w-[1520px] px-4 py-5 sm:px-7 sm:py-7">{children}</div>
        )}
      </main>
    </div>
  );
}

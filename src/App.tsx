import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Home,
  Lock,
  LogOut,
  Menu,
  Radio,
  Settings,
  Shield,
  Trophy,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import type { PublicAppState, UserPublic } from './shared/types.ts';
import { fetchPublicState, setAuthToken } from './lib/api.ts';
import { syncOfflineQueue } from './lib/offlineSync.ts';
import { AdminView } from './components/AdminView.tsx';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { LiveScorerView } from './components/LiveScorerView.tsx';
import { MatchesView } from './components/MatchesView.tsx';
import { PlayersView } from './components/PlayersView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { RecordsView } from './components/RecordsView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { TeamsView } from './components/TeamsView.tsx';
import { TournamentsView } from './components/TournamentsView.tsx';

type NavKey =
  | 'dashboard'
  | 'scoring'
  | 'players'
  | 'teams'
  | 'matches'
  | 'tournaments'
  | 'records'
  | 'analytics'
  | 'profile'
  | 'settings'
  | 'admin';

const NAV_ITEMS: { key: NavKey; label: string; icon: typeof Home }[] = [
  { key: 'dashboard', label: 'Home', icon: Home },
  { key: 'scoring', label: 'Live Score', icon: Radio },
  { key: 'players', label: 'Players', icon: Users },
  { key: 'teams', label: 'Teams', icon: Shield },
  { key: 'matches', label: 'Matches', icon: CalendarDays },
  { key: 'tournaments', label: 'Tournaments', icon: Trophy },
  { key: 'records', label: 'Records', icon: Activity },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'profile', label: 'Profile', icon: UserCircle2 },
  { key: 'settings', label: 'Settings', icon: Settings },
];

function CricNexaLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#0B1220" stroke="#10B981" strokeWidth="1.5" />
      <path
        d="M11 22V10M16 22V8M21 22V10"
        stroke="#34D399"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M9.5 10H22.5" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
      <circle cx="23.5" cy="21.5" r="3" fill="#10B981" />
    </svg>
  );
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');
  const [state, setState] = useState<PublicAppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Drill-down selections
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const refreshState = useCallback(async () => {
    try {
      const next = await fetchPublicState();
      setState(next);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load cricket data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 750);
    return () => window.clearTimeout(timer);
  }, []);

  // Real-time Server-Sent Events subscription
  useEffect(() => {
    const es = new EventSource('/api/stream');
    es.addEventListener('state_updated', () => {
      refreshState();
    });
    return () => {
      es.close();
    };
  }, [refreshState]);

  // Auto-sync queued offline scoring deliveries when connectivity returns
  useEffect(() => {
    const handleOnline = async () => {
      const res = await syncOfflineQueue();
      if (res.synced > 0) {
        refreshState();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [refreshState]);

  const navigateTo = (tab: string) => {
    const key = tab as NavKey;
    setActiveNav(key);
    setMobileMenuOpen(false);
    if (key !== 'matches') setSelectedMatchId(null);
    if (key !== 'players') setSelectedPlayerId(null);
  };

  const handleOpenMatch = (matchId: string) => {
    setSelectedMatchId(matchId);
    setActiveNav('matches');
    setMobileMenuOpen(false);
  };

  const handleOpenPlayer = (playerId: string) => {
    setSelectedPlayerId(playerId);
    setActiveNav('players');
    setMobileMenuOpen(false);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setCurrentUser(null);
  };

  const activeNavMeta =
    activeNav === 'admin'
      ? { key: 'admin', label: 'Admin Console' }
      : (NAV_ITEMS.find((i) => i.key === activeNav) ?? NAV_ITEMS[0]);
  const hasLiveMatch = Boolean(state?.matches.some((m) => m.status === 'live'));

  return (
    <div className="min-h-screen bg-[#060B14] text-slate-100 flex flex-col lg:flex-row">
      {/* Branded Splash Overlay */}
      {showSplash && (
        <div
          onClick={() => setShowSplash(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04070D] px-6 text-center transition-opacity duration-300 cursor-pointer"
          aria-label="CRICNEXA Splash"
        >
          <CricNexaLogo size={56} />
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white">
            CRIC<span className="text-emerald-400">NEXA</span>
          </h1>
          <p className="mt-1.5 text-xs tracking-wide text-slate-400">
            Every Run. Every Wicket. Every Record.
          </p>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/[0.07] bg-[#04070D] no-print">
        <div className="flex h-16 items-center px-5 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <CricNexaLogo size={28} />
            <div>
              <div className="font-display text-base font-bold tracking-tight text-white leading-none">
                CRIC<span className="text-emerald-400">NEXA</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Performance & Analytics
              </div>
            </div>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigateTo(item.key)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.key === 'scoring' && hasLiveMatch && (
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.06] p-4">
          {currentUser ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white">
                  {currentUser.name}
                </div>
                <div className="text-[11px] text-emerald-400 capitalize">
                  {currentUser.role.replace('_', ' ')}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              Scorer / Admin Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Header Bar (Strict 3-zone / single-row contract) */}
        <header className="sticky top-0 z-30 flex h-14 lg:h-16 items-center justify-between gap-4 border-b border-white/[0.06] bg-[#060B14]/90 px-4 sm:px-6 backdrop-blur-md no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="lg:hidden flex items-center gap-2 font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              <CricNexaLogo size={24} />
              <span>
                CRIC<span className="text-emerald-400">NEXA</span>
              </span>
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-white whitespace-nowrap">
              {activeNavMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/40 whitespace-nowrap shrink-0"
              >
                <span className="truncate max-w-[140px]">{currentUser.name}</span>
                <span className="text-emerald-400 capitalize">
                  · {currentUser.role.replace('_', ' ')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0 transition-colors"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="space-y-6">
              <div className="h-48 rounded-2xl bg-[#0B1220] animate-pulse border border-white/[0.05]" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl bg-[#0B1220] animate-pulse border border-white/[0.05]"
                  />
                ))}
              </div>
            </div>
          ) : loadError || !state ? (
            <div className="mx-auto max-w-md rounded-2xl border border-rose-500/30 bg-[#0B1220] p-6 text-center space-y-3">
              <h2 className="font-display text-base font-semibold text-white">
                Unable to load application data
              </h2>
              <p className="text-xs text-rose-300">{loadError}</p>
              <button
                type="button"
                onClick={refreshState}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {activeNav === 'dashboard' && (
                <DashboardView
                  state={state}
                  onNavigate={navigateTo}
                  onOpenMatch={handleOpenMatch}
                  onOpenPlayer={handleOpenPlayer}
                />
              )}
              {activeNav === 'scoring' && (
                <LiveScorerView
                  state={state}
                  currentUser={currentUser}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onStateChanged={refreshState}
                  initialMatchId={selectedMatchId}
                />
              )}
              {activeNav === 'players' && (
                <PlayersView
                  state={state}
                  selectedPlayerId={selectedPlayerId}
                  onSelectPlayer={setSelectedPlayerId}
                  onOpenMatch={handleOpenMatch}
                />
              )}
              {activeNav === 'teams' && (
                <TeamsView state={state} onOpenPlayer={handleOpenPlayer} />
              )}
              {activeNav === 'matches' && (
                <MatchesView
                  state={state}
                  selectedMatchId={selectedMatchId}
                  onSelectMatch={setSelectedMatchId}
                  onSelectPlayer={handleOpenPlayer}
                />
              )}
              {activeNav === 'tournaments' && (
                <TournamentsView
                  state={state}
                  currentUser={currentUser}
                  onStateChanged={refreshState}
                  onOpenMatch={handleOpenMatch}
                  onOpenPlayer={handleOpenPlayer}
                />
              )}
              {activeNav === 'records' && (
                <RecordsView state={state} onOpenPlayer={handleOpenPlayer} />
              )}
              {activeNav === 'analytics' && (
                <AnalyticsView state={state} onOpenPlayer={handleOpenPlayer} />
              )}
              {activeNav === 'profile' && (
                <ProfileView
                  state={state}
                  currentUser={currentUser}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onSignOut={handleSignOut}
                  onOpenAdmin={() => navigateTo('admin')}
                  onStateChanged={refreshState}
                />
              )}
              {activeNav === 'admin' && (
                <AdminView
                  state={state}
                  currentUser={currentUser}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onStateChanged={refreshState}
                />
              )}
              {activeNav === 'settings' && (
                <SettingsView
                  state={state}
                  currentUser={currentUser}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onStateChanged={refreshState}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 h-14 border-t border-white/[0.08] bg-[#04070D]/95 backdrop-blur-md no-print"
        aria-label="Mobile Navigation"
      >
        {(
          [
            ['dashboard', 'Home', Home],
            ['scoring', 'Live Score', Radio],
            ['matches', 'Matches', CalendarDays],
            ['records', 'Records', Activity],
          ] as [NavKey, string, typeof Home][]
        ).map(([key, label, Icon]) => {
          const active = activeNav === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => navigateTo(key)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-400"
        >
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full rounded-t-3xl border-t border-white/10 bg-[#0B1220] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-semibold text-white">
                CRICNEXA Sections
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateTo(item.key)}
                    className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium ${
                      active
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-[#060B14] text-slate-200 border border-white/[0.06]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </div>
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  handleSignOut();
                  setMobileMenuOpen(false);
                }}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Sign Out ({currentUser.name})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {state && (
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          authStatus={state.authStatus}
          onAuthenticated={(user) => {
            setCurrentUser(user);
            refreshState();
          }}
        />
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Flame, Home, Loader2, Trophy, User } from 'lucide-react';
import { HomeScanner } from './components/HomeScanner';
import { LeaderboardPage } from './components/LeaderboardPage';
import { ProfilePage } from './components/ProfilePage';
import type {
  AppStateResponse,
  LeaderboardEntry,
  ScanResponse,
  UserProfile,
} from './types';

type ActiveTab = 'home' | 'leaderboard' | 'profile';

function getLocalDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getOrCreateUserId(): string {
  const storageKey = 'loopstreak_user_id';
  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing) return existing;
    const created = `recycler_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(storageKey, created);
    return created;
  } catch {
    return 'local-recycler';
  }
}

export default function App() {
  const [userId] = useState<string>(() => getOrCreateUserId());
  const [localDate] = useState<string>(() => getLocalDateKey());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({ userId, localDate });
      const res = await fetch(`/api/state?${params.toString()}`);
      const data = (await res.json()) as AppStateResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load recycling data.');
      }
      setUser(data.user);
      setLeaderboard(data.leaderboard);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setLoading(false);
    }
  }, [userId, localDate]);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const handleScanImage = async (imageBase64: string, mimeType: string) => {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        imageBase64,
        mimeType,
        localDate,
      }),
    });

    const data = (await res.json()) as ScanResponse & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to classify image.');
    }

    setUser(data.user);
    setLeaderboard(data.leaderboard);
    return {
      scan: data.scan,
      streakIncremented: data.streakIncremented,
    };
  };

  const handleUpdateName = async (newName: string) => {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, name: newName }),
    });
    const data = (await res.json()) as AppStateResponse & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to update name.');
    }
    setUser(data.user);
    setLeaderboard(data.leaderboard);
  };

  return (
    <div className="min-h-screen neon-eco-bg text-[#041812] flex flex-col">
      {/* Compact Non-Sticky Top Bar */}
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#041812] whitespace-nowrap shrink-0 min-h-[44px] flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#041812] rounded-lg"
        >
          LoopStreak
        </button>

        {user && (
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="min-h-[44px] px-3 rounded-xl bg-[#041812]/10 hover:bg-[#041812]/15 text-[#041812] flex items-center gap-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Flame className="w-4 h-4 text-[#041812]" aria-hidden="true" />
            <span className="font-mono-num">{user.currentStreak}d</span>
            <span className="text-[#041812]/65 font-medium hidden sm:inline">
              · {user.name}
            </span>
          </button>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-2 pb-24">
        {loading ? (
          <div className="rounded-3xl bg-white/85 backdrop-blur-md p-10 flex flex-col items-center justify-center gap-3 shadow-sm">
            <Loader2 className="w-7 h-7 animate-spin text-[#041812]" />
            <p className="text-sm font-semibold text-[#041812]/80">
              Loading your recycling streak...
            </p>
          </div>
        ) : loadError || !user ? (
          <div className="rounded-3xl bg-white/90 backdrop-blur-md p-8 text-center shadow-sm">
            <p className="font-display text-lg font-bold text-[#041812]">
              Unable to load LoopStreak
            </p>
            <p className="mt-1 text-sm text-[#041812]/70">
              {loadError || 'Please check your connection and try again.'}
            </p>
            <button
              type="button"
              onClick={() => void fetchState()}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#041812] text-white text-sm font-semibold hover:bg-[#041812]/90 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeScanner
                user={user}
                localDate={localDate}
                onScanImage={handleScanImage}
              />
            )}
            {activeTab === 'leaderboard' && (
              <LeaderboardPage entries={leaderboard} currentUserId={user.id} />
            )}
            {activeTab === 'profile' && (
              <ProfilePage user={user} onUpdateName={handleUpdateName} />
            )}
          </>
        )}
      </main>

      {/* Fixed Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#041812]/95 backdrop-blur-md border-t border-white/15"
      >
        <div className="max-w-4xl mx-auto grid grid-cols-3 h-16">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#39FF14] ${
              activeTab === 'home'
                ? 'text-[#39FF14]'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Home className="w-5 h-5" strokeWidth={activeTab === 'home' ? 2.5 : 2} />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Home
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#39FF14] ${
              activeTab === 'leaderboard'
                ? 'text-[#39FF14]'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Trophy
              className="w-5 h-5"
              strokeWidth={activeTab === 'leaderboard' ? 2.5 : 2}
            />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Leaderboard
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#39FF14] ${
              activeTab === 'profile'
                ? 'text-[#39FF14]'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <User
              className="w-5 h-5"
              strokeWidth={activeTab === 'profile' ? 2.5 : 2}
            />
            <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
              Profile
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../types';

interface LeaderboardPageProps {
  entries: LeaderboardEntry[];
  currentUserId: string;
}

type SortMode = 'streak' | 'items';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function LeaderboardPage({ entries, currentUserId }: LeaderboardPageProps) {
  const [sortMode, setSortMode] = useState<SortMode>('streak');

  const sortedEntries = useMemo(() => {
    const copy = [...entries];
    copy.sort((a, b) => {
      if (sortMode === 'items') {
        if (b.totalRecycledItems !== a.totalRecycledItems) {
          return b.totalRecycledItems - a.totalRecycledItems;
        }
        return b.currentStreak - a.currentStreak;
      }
      if (b.currentStreak !== a.currentStreak) {
        return b.currentStreak - a.currentStreak;
      }
      return b.totalRecycledItems - a.totalRecycledItems;
    });
    return copy.map((entry, idx) => ({ ...entry, displayRank: idx + 1 }));
  }, [entries, sortMode]);

  const myEntry = sortedEntries.find((e) => e.id === currentUserId);

  return (
    <div className="flex flex-col gap-5">
      {/* Header Summary Card */}
      <section className="rounded-3xl bg-[#041812] text-white p-5 sm:p-6 shadow-[0_18px_40px_rgba(4,24,18,0.24)] border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#00F0FF]">
              Community Standings
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Streak Leaderboard
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/65">
              Ranked by consecutive daily recycling scans.
            </p>
          </div>

          {myEntry && (
            <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-right">
              <p className="text-xs text-white/65">Your Rank</p>
              <p className="font-mono-num text-2xl font-bold text-[#39FF14]">
                #{myEntry.displayRank}
              </p>
              <p className="font-mono-num text-xs text-white/75">
                {myEntry.currentStreak}d streak · {myEntry.totalRecycledItems} items
              </p>
            </div>
          )}
        </div>

        {/* Sort Segmented Control */}
        <div className="mt-5 inline-flex items-center gap-1 rounded-xl bg-white/10 p-1">
          <button
            type="button"
            onClick={() => setSortMode('streak')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              sortMode === 'streak'
                ? 'bg-white text-[#041812] shadow-sm'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Current Streak
          </button>
          <button
            type="button"
            onClick={() => setSortMode('items')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              sortMode === 'items'
                ? 'bg-white text-[#041812] shadow-sm'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Total Recycled
          </button>
        </div>
      </section>

      {/* Ranked User List */}
      <section aria-label="Ranked recyclers" className="flex flex-col gap-2.5">
        {sortedEntries.length === 0 ? (
          <div className="rounded-3xl bg-white/90 backdrop-blur-md p-8 text-center text-[#041812]">
            <p className="font-display text-lg font-bold">No recyclers ranked yet</p>
            <p className="mt-1 text-sm text-[#041812]/70">
              Scan your first item on Home to appear on the leaderboard.
            </p>
          </div>
        ) : (
          sortedEntries.map((entry) => {
            const isMe = entry.id === currentUserId;
            const rankStr = String(entry.displayRank).padStart(2, '0');
            const isTopThree = entry.displayRank <= 3;

            return (
              <div
                key={entry.id}
                className={`rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 transition-transform ${
                  isMe
                    ? 'bg-[#041812] text-white shadow-[0_12px_28px_rgba(4,24,18,0.25)] border border-white/15'
                    : 'bg-white/90 backdrop-blur-md text-[#041812] border border-black/10 shadow-[0_6px_20px_rgba(4,24,18,0.08)]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-8 flex items-center justify-center shrink-0">
                    {entry.displayRank === 1 ? (
                      <Trophy
                        className={`w-5 h-5 ${isMe ? 'text-[#39FF14]' : 'text-amber-600'}`}
                        aria-label="Rank 1"
                      />
                    ) : entry.displayRank === 2 || entry.displayRank === 3 ? (
                      <Award
                        className={`w-5 h-5 ${isMe ? 'text-[#00F0FF]' : 'text-emerald-700'}`}
                        aria-label={`Rank ${entry.displayRank}`}
                      />
                    ) : (
                      <span
                        className={`font-mono-num text-sm font-bold ${
                          isMe ? 'text-white/70' : 'text-[#041812]/55'
                        }`}
                      >
                        {rankStr}
                      </span>
                    )}
                  </div>

                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-xs font-bold shrink-0 ${
                      isMe
                        ? 'bg-[#39FF14] text-[#041812]'
                        : isTopThree
                          ? 'bg-[#041812] text-white'
                          : 'bg-[#041812]/10 text-[#041812]'
                    }`}
                    aria-hidden="true"
                  >
                    {getInitials(entry.name)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-display text-sm sm:text-base font-bold truncate">
                        {entry.name}
                      </p>
                      {isMe && (
                        <span className="text-xs font-semibold text-[#39FF14]">
                          (You)
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs truncate ${
                        isMe ? 'text-white/65' : 'text-[#041812]/60'
                      }`}
                    >
                      {entry.handle} · {entry.totalRecycledItems} items · Best{' '}
                      {entry.highestStreak}d
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <Flame
                    className={`w-4 h-4 ${
                      isMe
                        ? 'text-[#39FF14]'
                        : entry.currentStreak > 0
                          ? 'text-emerald-700'
                          : 'text-[#041812]/35'
                    }`}
                  />
                  <span className="font-mono-num text-lg font-bold">
                    {entry.currentStreak}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      isMe ? 'text-white/70' : 'text-[#041812]/60'
                    }`}
                  >
                    d
                  </span>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Award, Check, Flame, Pencil, Recycle } from 'lucide-react';
import type { UserProfile } from '../types';

interface ProfilePageProps {
  user: UserProfile;
  onUpdateName: (newName: string) => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function formatScanTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ProfilePage({ user, onUpdateName }: ProfilePageProps) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 2 || trimmed.length > 32) {
      setError('Name must be between 2 and 32 characters.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdateName(trimmed);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save name.');
    } finally {
      setSaving(false);
    }
  };

  const total = Math.max(1, user.totalRecycledItems);
  const plasticPct = Math.round((user.plasticCount / total) * 100);
  const paperPct = Math.round((user.paperCount / total) * 100);
  const otherPct = Math.max(0, 100 - plasticPct - paperPct);

  return (
    <div className="flex flex-col gap-5">
      {/* Profile Identity Card */}
      <section className="rounded-3xl bg-[#041812] text-white p-5 sm:p-6 shadow-[0_18px_40px_rgba(4,24,18,0.24)] border border-white/10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[#39FF14] text-[#041812] font-display text-lg font-extrabold flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              {editing ? (
                <form onSubmit={handleSave} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={32}
                    autoFocus
                    aria-label="Display name"
                    className="min-h-[44px] w-44 sm:w-56 rounded-xl bg-white/12 border border-white/20 px-3 text-sm font-semibold text-white focus:outline-none focus:border-[#39FF14]"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    aria-label="Save display name"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#39FF14] text-[#041812] flex items-center justify-center font-bold transition-colors disabled:opacity-50"
                  >
                    <Check className="w-5 h-5" />
                  </button>
                </form>
              ) : (
                <>
                  <h1 className="font-display text-2xl font-bold tracking-tight truncate">
                    {user.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-white/65 truncate">
                    {user.handle} ·{' '}
                    {user.lastScanDate ? `Last scan ${user.lastScanDate}` : 'No scans yet'}
                  </p>
                </>
              )}
            </div>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={() => {
                setNameInput(user.name);
                setError(null);
                setEditing(true);
              }}
              aria-label="Edit display name"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Pencil className="w-4 h-4" />
              <span className="hidden sm:inline">Edit Name</span>
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-xs text-rose-300">
            {error}
          </p>
        )}
      </section>

      {/* Primary Stats Grid: Total Recycled Items, Current Streak, Highest Streak */}
      <section
        aria-label="Recycling statistics"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-black/10 p-5 shadow-[0_10px_28px_rgba(4,24,18,0.1)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#041812]/65">
              Total Recycled Items
            </p>
            <Recycle className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-4xl font-bold text-[#041812]">
            {user.totalRecycledItems}
          </p>
          <p className="mt-1 text-xs text-[#041812]/60">Lifetime items logged</p>
        </div>

        <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-black/10 p-5 shadow-[0_10px_28px_rgba(4,24,18,0.1)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#041812]/65">
              Current Streak
            </p>
            <Flame className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <p className="font-mono-num text-4xl font-bold text-[#041812]">
              {user.currentStreak}
            </p>
            <span className="text-sm font-semibold text-[#041812]/70">
              {user.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#041812]/60">Increases once per day</p>
        </div>

        <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-black/10 p-5 shadow-[0_10px_28px_rgba(4,24,18,0.1)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#041812]/65">
              Highest Streak
            </p>
            <Award className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <p className="font-mono-num text-4xl font-bold text-[#041812]">
              {user.highestStreak}
            </p>
            <span className="text-sm font-semibold text-[#041812]/70">
              {user.highestStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#041812]/60">All-time personal record</p>
        </div>
      </section>

      {/* Material Breakdown & Recent Scans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-white/90 backdrop-blur-md border border-black/10 p-5 shadow-[0_10px_28px_rgba(4,24,18,0.1)]">
          <h2 className="font-display text-base font-bold text-[#041812]">
            Material Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[#041812]/60">
            Distribution across Plastic, Paper, and Other scans.
          </p>

          <div className="mt-4 h-3 w-full rounded-full overflow-hidden bg-[#041812]/10 flex">
            {user.totalRecycledItems > 0 && (
              <>
                <div
                  style={{ width: `${plasticPct}%` }}
                  className="bg-[#041812] h-full"
                  title={`Plastic: ${user.plasticCount}`}
                />
                <div
                  style={{ width: `${paperPct}%` }}
                  className="bg-emerald-600 h-full"
                  title={`Paper: ${user.paperCount}`}
                />
                <div
                  style={{ width: `${otherPct}%` }}
                  className="bg-teal-400 h-full"
                  title={`Other: ${user.otherCount}`}
                />
              </>
            )}
          </div>

          <div className="mt-4 flex flex-col divide-y divide-black/8 text-sm">
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-medium text-[#041812]">Plastic</span>
              <span className="font-mono-num font-bold text-[#041812]">
                {user.plasticCount}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-medium text-[#041812]">Paper</span>
              <span className="font-mono-num font-bold text-[#041812]">
                {user.paperCount}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-medium text-[#041812]">Other</span>
              <span className="font-mono-num font-bold text-[#041812]">
                {user.otherCount}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-white/90 backdrop-blur-md border border-black/10 p-5 shadow-[0_10px_28px_rgba(4,24,18,0.1)]">
          <h2 className="font-display text-base font-bold text-[#041812]">
            Recent Scans
          </h2>
          <p className="mt-0.5 text-xs text-[#041812]/60">
            Your latest classified items.
          </p>

          {user.recentScans.length === 0 ? (
            <div className="mt-6 py-6 text-center">
              <p className="text-sm font-medium text-[#041812]/70">
                No items scanned yet
              </p>
              <p className="mt-1 text-xs text-[#041812]/55">
                Use the Home scanner to log your first item today.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-black/8 max-h-64 overflow-y-auto">
              {user.recentScans.slice(0, 8).map((scan) => (
                <li
                  key={scan.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#041812] truncate">
                      {scan.itemName}
                    </p>
                    <p className="text-xs text-[#041812]/60">
                      {scan.category} · {formatScanTime(scan.scannedAt)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-800 shrink-0">
                    {scan.recyclable ? 'Recyclable' : 'Other'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

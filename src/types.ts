export type ScanCategory = 'Plastic' | 'Paper' | 'Other';

export interface ScanRecord {
  id: string;
  category: ScanCategory;
  itemName: string;
  recyclable: boolean;
  guidance: string;
  scannedAt: string;
  dateKey: string;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  totalRecycledItems: number;
  plasticCount: number;
  paperCount: number;
  otherCount: number;
  currentStreak: number;
  highestStreak: number;
  lastScanDate: string | null;
  recentScans: ScanRecord[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  handle: string;
  currentStreak: number;
  highestStreak: number;
  totalRecycledItems: number;
  plasticCount: number;
  rank: number;
}

export interface AppStateResponse {
  user: UserProfile;
  leaderboard: LeaderboardEntry[];
}

export interface ScanResponse {
  scan: ScanRecord;
  user: UserProfile;
  leaderboard: LeaderboardEntry[];
  streakIncremented: boolean;
}

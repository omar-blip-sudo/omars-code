import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

type ScanCategory = 'Plastic' | 'Paper' | 'Other';

interface ScanRecord {
  id: string;
  category: ScanCategory;
  itemName: string;
  recyclable: boolean;
  guidance: string;
  scannedAt: string;
  dateKey: string;
}

interface StoredUser {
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

interface StoreData {
  users: Record<string, StoredUser>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function getUtcDayMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

function isYesterday(prevDateKey: string, todayDateKey: string): boolean {
  const prevMs = getUtcDayMs(prevDateKey);
  const todayMs = getUtcDayMs(todayDateKey);
  if (prevMs === null || todayMs === null) return false;
  return todayMs - prevMs === 86_400_000;
}

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getOffsetDateKey(daysOffset: number): string {
  const date = new Date(Date.now() + daysOffset * 86_400_000);
  return date.toISOString().slice(0, 10);
}

function createSeedStore(): StoreData {
  const today = getTodayDateKey();
  const yesterday = getOffsetDateKey(-1);

  const seedUsers: StoredUser[] = [
    {
      id: 'seed-maya',
      name: 'Maya Lin',
      handle: '@mayalin',
      totalRecycledItems: 148,
      plasticCount: 94,
      paperCount: 41,
      otherCount: 13,
      currentStreak: 24,
      highestStreak: 29,
      lastScanDate: today,
      recentScans: [],
    },
    {
      id: 'seed-liam',
      name: 'Liam O’Connor',
      handle: '@liam_eco',
      totalRecycledItems: 112,
      plasticCount: 72,
      paperCount: 28,
      otherCount: 12,
      currentStreak: 19,
      highestStreak: 19,
      lastScanDate: today,
      recentScans: [],
    },
    {
      id: 'seed-sora',
      name: 'Sora Takahashi',
      handle: '@sorat',
      totalRecycledItems: 96,
      plasticCount: 64,
      paperCount: 22,
      otherCount: 10,
      currentStreak: 15,
      highestStreak: 21,
      lastScanDate: yesterday,
      recentScans: [],
    },
    {
      id: 'seed-noah',
      name: 'Noah Alvarez',
      handle: '@noahalv',
      totalRecycledItems: 78,
      plasticCount: 51,
      paperCount: 19,
      otherCount: 8,
      currentStreak: 11,
      highestStreak: 14,
      lastScanDate: today,
      recentScans: [],
    },
    {
      id: 'seed-amara',
      name: 'Amara Okafor',
      handle: '@amara_ok',
      totalRecycledItems: 64,
      plasticCount: 40,
      paperCount: 18,
      otherCount: 6,
      currentStreak: 8,
      highestStreak: 12,
      lastScanDate: yesterday,
      recentScans: [],
    },
    {
      id: 'seed-elena',
      name: 'Elena Vance',
      handle: '@elenav',
      totalRecycledItems: 43,
      plasticCount: 28,
      paperCount: 11,
      otherCount: 4,
      currentStreak: 5,
      highestStreak: 9,
      lastScanDate: today,
      recentScans: [],
    },
    {
      id: 'seed-devon',
      name: 'Devon Brooks',
      handle: '@dbrooks',
      totalRecycledItems: 29,
      plasticCount: 19,
      paperCount: 7,
      otherCount: 3,
      currentStreak: 3,
      highestStreak: 6,
      lastScanDate: yesterday,
      recentScans: [],
    },
  ];

  const users: Record<string, StoredUser> = {};
  for (const u of seedUsers) {
    users[u.id] = u;
  }
  return { users };
}

function readStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    if (!parsed || typeof parsed !== 'object' || !parsed.users) {
      throw new Error('Invalid store format');
    }
    return parsed;
  } catch {
    const fallback = createSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function sanitizeHandle(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 14);
  return `@${slug || 'recycler'}`;
}

function ensureUser(store: StoreData, userId: string): StoredUser {
  const cleanId = userId.trim().slice(0, 64) || 'local-recycler';
  if (!store.users[cleanId]) {
    store.users[cleanId] = {
      id: cleanId,
      name: 'You',
      handle: '@loopmember',
      totalRecycledItems: 0,
      plasticCount: 0,
      paperCount: 0,
      otherCount: 0,
      currentStreak: 0,
      highestStreak: 0,
      lastScanDate: null,
      recentScans: [],
    };
    writeStore(store);
  }
  return store.users[cleanId];
}

function refreshUserStreakForDate(user: StoredUser, localDate: string): boolean {
  if (!user.lastScanDate || user.currentStreak === 0) return false;
  if (user.lastScanDate === localDate || isYesterday(user.lastScanDate, localDate)) {
    return false;
  }
  user.currentStreak = 0;
  return true;
}

function buildLeaderboard(store: StoreData) {
  const list = Object.values(store.users)
    .sort((a, b) => {
      if (b.currentStreak !== a.currentStreak) {
        return b.currentStreak - a.currentStreak;
      }
      if (b.totalRecycledItems !== a.totalRecycledItems) {
        return b.totalRecycledItems - a.totalRecycledItems;
      }
      return b.highestStreak - a.highestStreak;
    })
    .map((u, idx) => ({
      id: u.id,
      name: u.name,
      handle: u.handle,
      currentStreak: u.currentStreak,
      highestStreak: u.highestStreak,
      totalRecycledItems: u.totalRecycledItems,
      plasticCount: u.plasticCount,
      rank: idx + 1,
    }));
  return list;
}

function normalizeCategory(raw: string | undefined): ScanCategory {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'plastic') return 'Plastic';
  if (v === 'paper') return 'Paper';
  return 'Other';
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/state', (req: Request, res: Response) => {
    try {
      const userId = typeof req.query.userId === 'string' ? req.query.userId : 'local-recycler';
      const localDate =
        typeof req.query.localDate === 'string' && getUtcDayMs(req.query.localDate) !== null
          ? req.query.localDate
          : getTodayDateKey();

      const store = readStore();
      const user = ensureUser(store, userId);
      const changed = refreshUserStreakForDate(user, localDate);
      if (changed) {
        writeStore(store);
      }

      res.json({
        user,
        leaderboard: buildLeaderboard(store),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load state';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/profile', (req: Request, res: Response) => {
    try {
      const body = req.body as { userId?: string; name?: string };
      const userId = typeof body.userId === 'string' ? body.userId : 'local-recycler';
      const rawName = typeof body.name === 'string' ? body.name.trim() : '';

      if (!rawName || rawName.length < 2 || rawName.length > 32) {
        res.status(400).json({ error: 'Display name must be between 2 and 32 characters.' });
        return;
      }

      const store = readStore();
      const user = ensureUser(store, userId);
      user.name = rawName;
      user.handle = sanitizeHandle(rawName);
      writeStore(store);

      res.json({
        user,
        leaderboard: buildLeaderboard(store),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/scan', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        userId?: string;
        imageBase64?: string;
        mimeType?: string;
        localDate?: string;
      };

      const userId = typeof body.userId === 'string' ? body.userId : 'local-recycler';
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
      const mimeType = typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')
        ? body.mimeType
        : 'image/jpeg';
      const localDate =
        typeof body.localDate === 'string' && getUtcDayMs(body.localDate) !== null
          ? body.localDate
          : getTodayDateKey();

      if (!imageBase64) {
        res.status(400).json({ error: 'An image capture is required to scan an item.' });
        return;
      }

      const ai = getGeminiClient();
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text:
                'Classify the primary object or packaging in this image into exactly one category: "Plastic", "Paper", or "Other". ' +
                'Identify the item concisely, determine if it is generally curbside recyclable, and provide one short practical recycling tip.',
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a precision recycling material classifier. Output strict JSON matching the schema. ' +
            'Category MUST be strictly one of "Plastic", "Paper", or "Other". ' +
            'Plastic includes bottles, jugs, containers, film, cups, and plastic packaging. ' +
            'Paper includes cardboard, paperboard, envelopes, newspapers, and paper bags. ' +
            'Other includes metal cans, glass jars, electronics, food waste, textiles, or non-item scenes.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description: 'Must be exactly Plastic, Paper, or Other.',
              },
              itemName: {
                type: Type.STRING,
                description: 'Short 2 to 4 word item label.',
              },
              recyclable: {
                type: Type.BOOLEAN,
                description: 'Whether the item is generally recyclable.',
              },
              guidance: {
                type: Type.STRING,
                description: 'One concise practical recycling or disposal tip.',
              },
            },
            required: ['category', 'itemName', 'recyclable', 'guidance'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        category?: string;
        itemName?: string;
        recyclable?: boolean;
        guidance?: string;
      };

      const category = normalizeCategory(parsed.category);
      const itemName = (parsed.itemName ?? 'Scanned Item').trim().slice(0, 60) || 'Scanned Item';
      const recyclable = typeof parsed.recyclable === 'boolean' ? parsed.recyclable : category !== 'Other';
      const guidance =
        (parsed.guidance ?? 'Place in the appropriate sorting bin according to local rules.')
          .trim()
          .slice(0, 180);

      const store = readStore();
      const user = ensureUser(store, userId);

      user.totalRecycledItems += 1;
      if (category === 'Plastic') user.plasticCount += 1;
      else if (category === 'Paper') user.paperCount += 1;
      else user.otherCount += 1;

      let streakIncremented = false;
      if (user.lastScanDate !== localDate) {
        if (user.lastScanDate && isYesterday(user.lastScanDate, localDate)) {
          user.currentStreak += 1;
        } else {
          user.currentStreak = 1;
        }
        user.lastScanDate = localDate;
        streakIncremented = true;
      }

      if (user.currentStreak > user.highestStreak) {
        user.highestStreak = user.currentStreak;
      }

      const scan: ScanRecord = {
        id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        category,
        itemName,
        recyclable,
        guidance,
        scannedAt: new Date().toISOString(),
        dateKey: localDate,
      };

      user.recentScans = [scan, ...user.recentScans].slice(0, 20);
      writeStore(store);

      res.json({
        scan,
        user,
        leaderboard: buildLeaderboard(store),
        streakIncremented,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to analyze item right now.';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`LoopStreak server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

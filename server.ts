import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Server-side optional Owner Control Panel PIN Lock (scrypt hashed, in-memory session tokens)
interface PinHashRecord {
  salt: string;
  hash: string;
}

let customPinRecord: PinHashRecord | null = null;
const activeOwnerSessions = new Set<string>();

function hashPin(pin: string, salt?: string): PinHashRecord {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function verifyPinAgainstHash(pin: string, record: PinHashRecord): boolean {
  const candidate = crypto.scryptSync(pin, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function getEnvPin(): string | null {
  const val = process.env.OWNER_CONTROL_PIN?.trim();
  return val && val.length >= 4 ? val : null;
}

function isLockEnabled(): boolean {
  return Boolean(getEnvPin() || customPinRecord);
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function isSessionAuthenticated(req: express.Request): boolean {
  if (!isLockEnabled()) return true;
  const token = extractBearerToken(req);
  return Boolean(token && activeOwnerSessions.has(token));
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

const roomSchema = {
  type: Type.OBJECT,
  properties: {
    progress: { type: Type.INTEGER, description: 'Completion percentage from 0 to 100.' },
    activitySummary: { type: Type.STRING, description: 'Concise 1-sentence status of this room.' },
    completedTasks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Completed tasks or milestones for this room.',
    },
    remainingTasks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Remaining or active tasks for this room.',
    },
    notes: { type: Type.STRING, description: 'Additional context or notes for this room.' },
  },
  required: ['progress', 'activitySummary', 'completedTasks', 'remainingTasks', 'notes'],
};

const evaluationResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overallProgress: { type: Type.INTEGER, description: 'Weighted overall completion 0..100.' },
    stage: {
      type: Type.STRING,
      description: 'One of: idea, plan, build, growth, launch.',
    },
    status: {
      type: Type.STRING,
      description: 'Either in-build or built-live.',
    },
    activeDepartmentId: {
      type: Type.STRING,
      description: 'One of: executive, engineering, design, marketing, qa.',
    },
    liveActivitySummary: {
      type: Type.STRING,
      description: 'Concise 1-sentence headline of what is actively being built or shipped right now.',
    },
    blockers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Open blockers, risks, or waiting dependencies.',
    },
    reasoningSummary: {
      type: Type.STRING,
      description: 'Brief 1-sentence summary explaining how progress and active department were derived.',
    },
    rooms: {
      type: Type.OBJECT,
      properties: {
        executive: roomSchema,
        engineering: roomSchema,
        design: roomSchema,
        marketing: roomSchema,
        qa: roomSchema,
      },
      required: ['executive', 'engineering', 'design', 'marketing', 'qa'],
    },
  },
  required: [
    'overallProgress',
    'stage',
    'status',
    'activeDepartmentId',
    'liveActivitySummary',
    'blockers',
    'reasoningSummary',
    'rooms',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // 1. Optional Owner Control Panel PIN Lock Routes
  app.get('/api/owner-lock/status', (req, res) => {
    const enabled = isLockEnabled();
    const hasEnvPin = Boolean(getEnvPin());
    const unlocked = isSessionAuthenticated(req);
    res.json({ enabled, hasEnvPin, unlocked });
  });

  app.post('/api/owner-lock/verify', (req, res) => {
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!pin || pin.length > 32) {
      res.status(400).json({ error: 'Enter a valid PIN.' });
      return;
    }

    const envPin = getEnvPin();
    let valid = false;

    if (envPin) {
      const a = Buffer.from(pin, 'utf8');
      const b = Buffer.from(envPin, 'utf8');
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (customPinRecord) {
      valid = verifyPinAgainstHash(pin, customPinRecord);
    } else {
      valid = true;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect PIN. Please try again.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    activeOwnerSessions.add(token);
    res.json({ unlocked: true, token });
  });

  app.post('/api/owner-lock/configure', (req, res) => {
    if (isLockEnabled() && !isSessionAuthenticated(req)) {
      res.status(401).json({ error: 'Unlock the Owner Control Panel before changing lock settings.' });
      return;
    }

    const enable = Boolean(req.body?.enable);
    if (!enable) {
      if (getEnvPin()) {
        res.status(409).json({
          error: 'PIN lock is enforced by the OWNER_CONTROL_PIN environment secret.',
        });
        return;
      }
      customPinRecord = null;
      activeOwnerSessions.clear();
      res.json({ enabled: false, hasEnvPin: false, unlocked: true });
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (pin.length < 4 || pin.length > 12 || !/^[a-zA-Z0-9]+$/.test(pin)) {
      res.status(400).json({ error: 'PIN must be 4 to 12 letters or digits.' });
      return;
    }

    customPinRecord = hashPin(pin);
    activeOwnerSessions.clear();
    const token = crypto.randomBytes(32).toString('hex');
    activeOwnerSessions.add(token);
    res.json({ enabled: true, hasEnvPin: Boolean(getEnvPin()), unlocked: true, token });
  });

  app.post('/api/owner-lock/lock', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      activeOwnerSessions.delete(token);
    }
    res.json({ enabled: isLockEnabled(), unlocked: !isLockEnabled() });
  });

  // 2. Server-Side Gemini AI Progress & Status Evaluator Route
  app.post('/api/evaluate-progress', async (req, res) => {
    if (isLockEnabled() && !isSessionAuthenticated(req)) {
      res.status(401).json({ error: 'Unlock the Owner Control Panel to run AI evaluations.' });
      return;
    }

    const startupName =
      typeof req.body?.startupName === 'string' ? req.body.startupName.trim().slice(0, 120) : '';
    const sector =
      typeof req.body?.sector === 'string' ? req.body.sector.trim().slice(0, 120) : '';
    const rawUpdateText =
      typeof req.body?.rawUpdateText === 'string' ? req.body.rawUpdateText.trim().slice(0, 12000) : '';
    const currentSnapshot = req.body?.currentSnapshot ?? null;
    const roomNotes = req.body?.roomNotes && typeof req.body.roomNotes === 'object' ? req.body.roomNotes : {};

    if (!startupName || (!rawUpdateText && Object.keys(roomNotes).length === 0)) {
      res.status(400).json({ error: 'Provide a startup name and raw update text or room notes to evaluate.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'GEMINI_KEY_MISSING',
        error:
          'Gemini API key is not configured in Settings > Secrets. You can use the built-in Smart Rules Evaluator right away.',
      });
      return;
    }

    try {
      const prompt = [
        `Startup: ${startupName}${sector ? ` (${sector})` : ''}`,
        currentSnapshot ? `Current Snapshot JSON:\n${JSON.stringify(currentSnapshot)}` : '',
        rawUpdateText ? `Raw Startup Update / AI Report:\n${rawUpdateText}` : '',
        Object.keys(roomNotes).length > 0 ? `Additional Room Notes:\n${JSON.stringify(roomNotes)}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a startup operations analyst for a 5-room venture studio (executive=1. Planner, engineering=2. Dev, design=3. Design, marketing=4. Growth, qa=5. QA). ' +
            'Analyze raw startup updates, checklists, and notes to compute realistic 0-100 completion percentages per room and overall, determine lifecycle stage (idea, plan, build, growth, launch), status (in-build or built-live), activeDepartmentId, liveActivitySummary, completedTasks, remainingTasks, and blockers. ' +
            'Never invent fake revenue or financial metrics. Keep task items concise and factual based strictly on the provided notes and existing context.',
          responseMimeType: 'application/json',
          responseSchema: evaluationResponseSchema,
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini AI returned an empty evaluation response.' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({ evaluation: parsed, source: 'ai-gemini' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
      res.status(502).json({
        code: 'GEMINI_UPSTREAM_ERROR',
        error: `Gemini evaluation failed: ${message}`,
      });
    }
  });

  // 3. Vite Dev Middleware or Production Static Files
  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vantage Foundry server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

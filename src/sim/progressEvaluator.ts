import { DEPARTMENTS } from './presets';
import type {
  BuiltStartupRecord,
  DepartmentId,
  LifecycleStageId,
  ProgressEvaluationInput,
  ProgressEvaluationResult,
  RoomStatusSnapshot,
  RoomWorkflowStatus,
  StartupMilestone,
  StartupStatus,
} from './types';

export const DEPARTMENT_ORDER: DepartmentId[] = [
  'executive',
  'engineering',
  'design',
  'marketing',
  'qa',
];

const DEPARTMENT_WEIGHTS: Record<DepartmentId, number> = {
  executive: 0.16,
  design: 0.18,
  engineering: 0.30,
  marketing: 0.18,
  qa: 0.18,
};

const DEPARTMENT_KEYWORDS: Record<DepartmentId, RegExp> = {
  executive:
    /\b(planner|plan|planning|roadmap|strategy|scope|spec|prd|thesis|brief|milestone|budget|founder|exec|executive|concept|idea|vision)\b/i,
  engineering:
    /\b(dev|developer|engineering|backend|frontend|api|database|db|server|serverless|code|coding|auth|engine|runtime|pipeline|sdk|websocket|infra|infrastructure|architecture|build|module|streaming|edge|worker|deploy|endpoint|sync)\b/i,
  design:
    /\b(design|ui|ux|figma|layout|wireframe|prototype|visual|backdrop|glass|theme|responsive|mobile|typography|branding|icon|shader|3d|scene|player ui|lobby ui|aesthetic|css|style)\b/i,
  marketing:
    /\b(growth|marketing|seo|launch|campaign|audience|social|waitlist|onboarding|distribution|funnel|landing|copy|showcase|promo|community|acquisition|analytics|gtm|public)\b/i,
  qa:
    /\b(qa|test|testing|tests|bug|bugs|audit|security|performance|latency|load test|lint|verify|verification|release|sign-off|signoff|regression|reliability|uptime|monitoring|e2e|unit test|check|checks)\b/i,
};

const COMPLETED_CUE =
  /(^\s*[-*]?\s*\[[xX]\]|✅|✔|✓|\b(done|completed|complete|finished|shipped|live|launched|deployed|passed|passing|verified|ready|locked|approved|resolved|merged|built)\b)/i;

const REMAINING_CUE =
  /(^\s*[-*]?\s*\[\s\]|⏳|🔲|⬜|\b(todo|to-do|remaining|pending|next|planned|upcoming|wip|in progress|building|working on|implementing|need to|needs|left to|still|polish|finishing|queued|backlog)\b)/i;

const BLOCKER_CUE =
  /(🚫|⚠|❌|\b(blocker|blocked|blocking|issue|risk|waiting on|stuck|failing|failed|broken|bottleneck|critical bug|delay|delayed)\b)/i;

export const SAMPLE_RAW_UPDATES: Array<{
  id: string;
  label: string;
  startupHint: string;
  text: string;
}> = [
  {
    id: 'aigameria-sprint',
    label: 'AIGameria Dev Sprint Report',
    startupHint: 'AIGameria',
    text: `AIGameria Weekly Build Report:
- [x] Planner: Core gaming identity thesis, competitive coaching scope, and Q4 roadmap locked (100%).
- [x] Design: Spatial Hub glassmorphic UI tokens and responsive mobile HUD layouts finished (92%).
- [x] Dev: Player AI Identity Graph API and cross-session profile sync deployed.
- [ ] Dev: Working on real-time AI coaching voice latency reduction and spatial lobby matchmaking sync (currently Dev 72%).
- [ ] Growth: Landing page at aigameria.com is live, waitlist funnel & creator showcase campaigns queued next (45%).
- [ ] QA: 38/48 automated checks passing; still running WebGL stress tests and load burst verification (40%).
Blocker: Need final edge TURN relay tuning before opening 100-player spatial stress test.`,
  },
  {
    id: 'music-growth-audit',
    label: 'AI Petros Music Live Status',
    startupHint: 'AI Petros Music',
    text: `AI Petros Music Platform Audit:
- Planner: Completed full serverless audio architecture & virtual lounge spec (100%).
- Dev: Serverless edge audio streaming pipeline and synchronized room playback shipped and live (96%).
- Design: Nocturnal virtual lounge web player and adaptive mood channel cards completed (95%).
- QA: All 48/48 release checks passing, zero cold-start stutter verified across desktop & mobile (94%).
- Growth: Platform is live! Currently running creator lounge drops, SEO music discovery pages, and social sharing clips (82%).
Next: Expand curated late-night focus channels and host weekly community lounge sessions.`,
  },
  {
    id: 'prelaunch-qa-signoff',
    label: 'Pre-Launch QA & Release Gate',
    startupHint: 'Any Startup',
    text: `Release Readiness Summary:
[x] Planner: Product scope, pricing tiers, and launch checklist signed off.
[x] Design: Responsive desktop, tablet, and mobile layouts verified with zero overflow.
[x] Dev: Core APIs, persistent JSON sync, and live showcase routes deployed cleanly.
[x] Growth: Launch messaging, social preview cards, and onboarding flow ready.
[ ] QA: Currently finishing final E2E smoke suite, security header verification, and production build checks (QA 78%).
Blocker: Waiting on final DNS propagation check before flipping public launch switch.`,
  },
];

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function cleanLine(raw: string): string {
  return raw
    .replace(/^\s*[-*•]\s*/, '')
    .replace(/^\s*\[[xX\s]\]\s*/, '')
    .replace(/^[✅✔✓⏳🔲⬜🚫⚠❌]+\s*/, '')
    .replace(
      /^(planner|plan|exec|executive|dev|engineering|backend|frontend|design|ui\/ux|ui|ux|growth|marketing|gtm|qa|testing|quality)\s*[:\-–]\s*/i,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function isReportHeadingLine(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed.endsWith(':')) return false;
  if (/^\s*[-*•]|^\s*\[[xX\s]\]/.test(trimmed)) return false;
  if (/\d+\s*%/.test(trimmed)) return false;
  return trimmed.length <= 80;
}

function uniqueStrings(items: string[], limit = 6): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const cleaned = raw.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= limit) break;
  }
  return out;
}

export function deriveStageFromProgress(
  overallProgress: number,
  rooms?: Record<DepartmentId, RoomStatusSnapshot>
): LifecycleStageId {
  const pct = clampPct(overallProgress);
  if (pct >= 92) return 'launch';
  if (pct >= 74) {
    if (rooms && rooms.qa.progress >= 85 && rooms.engineering.progress >= 90) {
      return 'launch';
    }
    return 'growth';
  }
  if (pct >= 42) return 'build';
  if (pct >= 20) return 'plan';
  return 'idea';
}

export function deriveActiveDepartment(
  rooms: Record<DepartmentId, RoomStatusSnapshot>,
  preferredDept?: DepartmentId
): DepartmentId {
  // If explicitly hinted and not already 100% done (unless all rooms are done), honor it
  const allDone = DEPARTMENT_ORDER.every((id) => rooms[id].progress >= 96);
  if (allDone) {
    return preferredDept ?? 'marketing';
  }
  if (preferredDept && rooms[preferredDept].progress < 96 && rooms[preferredDept].progress > 0) {
    return preferredDept;
  }

  // Otherwise pick the highest-priority in-progress department in natural build order:
  // Planner -> Design -> Dev -> Growth -> QA
  const workflowOrder: DepartmentId[] = ['executive', 'design', 'engineering', 'marketing', 'qa'];
  let activeCandidate: DepartmentId | null = null;
  let bestScore = -1;

  for (const deptId of workflowOrder) {
    const room = rooms[deptId];
    if (room.progress >= 96) continue;
    // Prefer rooms that have active work (between 10% and 95%) or remaining tasks
    const hasActiveWork = room.progress >= 10 || room.remainingTasks.length > 0;
    const score =
      (hasActiveWork ? 50 : 0) +
      (room.remainingTasks.length > 0 ? 15 : 0) +
      (room.progress > 0 && room.progress < 95 ? 25 : 0) +
      room.progress * 0.2;
    if (score > bestScore) {
      bestScore = score;
      activeCandidate = deptId;
    }
  }

  return activeCandidate ?? 'engineering';
}

export function assignRoomStatuses(
  rooms: Record<DepartmentId, RoomStatusSnapshot>,
  activeDepartmentId: DepartmentId
): Record<DepartmentId, RoomStatusSnapshot> {
  const next = {} as Record<DepartmentId, RoomStatusSnapshot>;
  for (const deptId of DEPARTMENT_ORDER) {
    const room = rooms[deptId];
    const progress = clampPct(room.progress);
    let status: RoomWorkflowStatus;
    if (deptId === activeDepartmentId && progress < 100) {
      status = 'active';
    } else if (progress >= 95) {
      status = 'done';
    } else if (progress >= 15) {
      status = 'in-progress';
    } else {
      status = 'queued';
    }
    // If all rooms are 95%+ done, still mark the activeDepartmentId as 'active' if it's < 100, else 'done'
    if (deptId === activeDepartmentId && progress >= 95 && progress < 100) {
      status = 'active';
    }
    next[deptId] = {
      ...room,
      progress,
      status,
    };
  }
  return next;
}

export function calculateWeightedOverallProgress(
  rooms: Record<DepartmentId, RoomStatusSnapshot>
): number {
  let weighted = 0;
  for (const deptId of DEPARTMENT_ORDER) {
    weighted += clampPct(rooms[deptId].progress) * DEPARTMENT_WEIGHTS[deptId];
  }
  return clampPct(weighted);
}

export function buildDefaultRoomStates(
  startup: Pick<
    BuiltStartupRecord,
    'name' | 'progress' | 'stage' | 'status' | 'activeDepartmentId' | 'architectureStack' | 'wireframeTitle' | 'adHeadline'
  >
): Record<DepartmentId, RoomStatusSnapshot> {
  const clamped = clampPct(startup.progress);
  const isBuiltLive = startup.status === 'built-live';

  const rawProgress: Record<DepartmentId, number> = isBuiltLive
    ? {
        executive: 100,
        design: 96,
        engineering: 98,
        marketing: Math.max(76, clamped),
        qa: 96,
      }
    : {
        executive: clampPct(18 + clamped * 1.15),
        design: clampPct(10 + Math.max(0, clamped - 8) * 1.18),
        engineering: clampPct(8 + Math.max(0, clamped - 18) * 1.24),
        marketing: clampPct(4 + Math.max(0, clamped - 42) * 1.72),
        qa: clampPct(8 + Math.max(0, clamped - 52) * 1.95),
      };

  const stack0 = startup.architectureStack[0] ?? `${startup.name} Core API`;
  const stack1 = startup.architectureStack[1] ?? 'Realtime Data Pipeline';

  const baseRooms: Record<DepartmentId, RoomStatusSnapshot> = {
    executive: {
      progress: rawProgress.executive,
      status: 'queued',
      activitySummary:
        rawProgress.executive >= 95
          ? `Product thesis, scope, and milestone roadmap locked for ${startup.name}.`
          : `Structuring product scope, priorities, and release milestones for ${startup.name}.`,
      completedTasks:
        rawProgress.executive >= 60
          ? [`Locked product thesis for ${startup.name}`, 'Mapped 5-room milestone dependencies']
          : [`Drafted initial concept brief for ${startup.name}`],
      remainingTasks:
        rawProgress.executive >= 95 ? [] : ['Finalize launch readiness criteria & sequencing'],
      notes: `Strategic planning & roadmap alignment for ${startup.name}.`,
    },
    engineering: {
      progress: rawProgress.engineering,
      status: 'queued',
      activitySummary:
        rawProgress.engineering >= 95
          ? `${stack0} and ${stack1} deployed in production.`
          : `Building ${stack0} and integrating ${stack1}.`,
      completedTasks:
        rawProgress.engineering >= 50
          ? [`Core ${stack0} foundation implemented`, 'Configured deployment pipeline']
          : rawProgress.engineering >= 20
            ? [`Scaffolded ${stack0}`]
            : [],
      remainingTasks:
        rawProgress.engineering >= 95
          ? []
          : [`Complete ${stack1} integration`, 'Optimize runtime latency & edge caching'],
      notes: `Core architecture stack: ${startup.architectureStack.join(', ')}.`,
    },
    design: {
      progress: rawProgress.design,
      status: 'queued',
      activitySummary:
        rawProgress.design >= 95
          ? `${startup.wireframeTitle} shipped across desktop, tablet, and mobile.`
          : `Crafting ${startup.wireframeTitle} responsive layouts and component polish.`,
      completedTasks:
        rawProgress.design >= 50
          ? ['Established visual system & obsidian glass tokens', `Designed ${startup.wireframeTitle}`]
          : rawProgress.design >= 20
            ? ['Outlined primary user flows & visual direction']
            : [],
      remainingTasks:
        rawProgress.design >= 95
          ? []
          : ['Polish tablet & mobile responsive interactions'],
      notes: `Interface system: ${startup.wireframeTitle}.`,
    },
    marketing: {
      progress: rawProgress.marketing,
      status: 'queued',
      activitySummary: isBuiltLive
        ? `Scaling audience growth and live showcase distribution for ${startup.name}.`
        : rawProgress.marketing >= 50
          ? `Preparing launch positioning and onboarding funnel for ${startup.name}.`
          : `Queued for launch positioning and audience rollout.`,
      completedTasks:
        rawProgress.marketing >= 50
          ? [`Crafted launch headline ("${startup.adHeadline}")`, 'Set up direct web entry showcase']
          : [],
      remainingTasks:
        rawProgress.marketing >= 95
          ? []
          : ['Expand creator/community distribution channels', 'Track onboarding conversion funnel'],
      notes: `Positioning: ${startup.adHeadline}`,
    },
    qa: {
      progress: rawProgress.qa,
      status: 'queued',
      activitySummary:
        rawProgress.qa >= 95
          ? `Release gate checks passing across desktop and mobile.`
          : rawProgress.qa >= 30
            ? `Running automated regression, responsive layout, and stability checks.`
            : `Queued for pre-release verification & automated test suite.`,
      completedTasks:
        rawProgress.qa >= 50
          ? ['Verified core flows & TypeScript build checks', 'Passed mobile viewport layout check']
          : [],
      remainingTasks:
        rawProgress.qa >= 95
          ? []
          : ['Complete full end-to-end release audit & load check'],
      notes: 'Automated testing, security checks, and release verification.',
    },
  };

  return assignRoomStatuses(baseRooms, startup.activeDepartmentId);
}

function classifyDepartmentForLine(line: string, fallbackDept: DepartmentId | null): DepartmentId {
  // Check explicit prefix first (e.g., "Dev:", "QA -", "Growth:")
  const prefixMatch = line.match(
    /^\s*(planner|plan|exec|executive|dev|engineering|backend|frontend|design|ui\/ux|ui|ux|growth|marketing|gtm|qa|testing|quality)\s*[:\-–]/i
  );
  if (prefixMatch) {
    const token = prefixMatch[1].toLowerCase();
    if (/planner|plan|exec/.test(token)) return 'executive';
    if (/dev|engineering|backend|frontend/.test(token)) return 'engineering';
    if (/design|ui|ux/.test(token)) return 'design';
    if (/growth|marketing|gtm/.test(token)) return 'marketing';
    if (/qa|testing|quality/.test(token)) return 'qa';
  }

  let bestDept: DepartmentId | null = null;
  let bestMatches = 0;
  for (const deptId of DEPARTMENT_ORDER) {
    const regex = new RegExp(DEPARTMENT_KEYWORDS[deptId].source, 'gi');
    const matches = line.match(regex);
    const count = matches ? matches.length : 0;
    if (count > bestMatches) {
      bestMatches = count;
      bestDept = deptId;
    }
  }
  return bestDept ?? fallbackDept ?? 'engineering';
}

function extractExplicitPercent(line: string): number | null {
  const pctMatch = line.match(/(\d{1,3})\s*%/);
  if (pctMatch) {
    const num = Number(pctMatch[1]);
    if (Number.isFinite(num) && num >= 0 && num <= 100) return num;
  }
  const ratioMatch = line.match(/\b(\d{1,3})\s*\/\s*(\d{1,3})\b/);
  if (ratioMatch) {
    const a = Number(ratioMatch[1]);
    const b = Number(ratioMatch[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && b > 0 && a <= b) {
      return clampPct((a / b) * 100);
    }
  }
  return null;
}

/**
 * Deterministic Smart Progress Evaluator:
 * Parses unstructured notes, raw AI summaries, checklists, and room notes into
 * room-by-room progress, room workflow states, stage, active department,
 * completed vs. remaining tasks, blockers, and live activity summary.
 */
export function evaluateStartupProgress(
  input: ProgressEvaluationInput,
  currentStartup?: BuiltStartupRecord
): ProgressEvaluationResult {
  const nowIso = new Date().toISOString();
  const baseRooms: Record<DepartmentId, RoomStatusSnapshot> = currentStartup?.roomStates
    ? (JSON.parse(JSON.stringify(currentStartup.roomStates)) as Record<
        DepartmentId,
        RoomStatusSnapshot
      >)
    : currentStartup
      ? buildDefaultRoomStates(currentStartup)
      : buildDefaultRoomStates({
          name: input.startupName || 'Venture',
          progress: 12,
          stage: 'idea',
          status: 'in-build',
          activeDepartmentId: 'executive',
          architectureStack: ['Core API', 'Data Layer', 'Web App', 'Edge CDN'],
          wireframeTitle: `${input.startupName || 'Venture'} UI`,
          adHeadline: `${input.startupName || 'Venture'} platform`,
        });

  const combinedLines: Array<{ text: string; deptHint?: DepartmentId; forcedDone?: boolean }> = [];

  // 1. Ingest raw update text lines
  const rawLines = (input.rawUpdateText ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let currentSectionDept: DepartmentId | null = null;
  for (const rawLine of rawLines) {
    // Detect section headers like "Dev:" or "## QA"
    const headerMatch = rawLine.match(
      /^(?:#+\s*)?(planner|executive|dev|engineering|design|growth|marketing|qa|testing)\s*:?\s*$/i
    );
    if (headerMatch) {
      currentSectionDept = classifyDepartmentForLine(`${headerMatch[1]}:`, null);
      continue;
    }
    if (isReportHeadingLine(rawLine)) {
      continue;
    }
    combinedLines.push({ text: rawLine, deptHint: currentSectionDept ?? undefined });
  }

  // 2. Ingest per-room notes
  if (input.roomNotes) {
    for (const deptId of DEPARTMENT_ORDER) {
      const note = input.roomNotes[deptId]?.trim();
      if (!note) continue;
      baseRooms[deptId].notes = note;
      for (const line of note.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
        combinedLines.push({ text: line, deptHint: deptId });
      }
    }
  }

  // 3. Ingest structured checklist items
  if (input.checklistItems) {
    for (const item of input.checklistItems) {
      if (!item.title.trim()) continue;
      combinedLines.push({
        text: item.title.trim(),
        deptHint: item.departmentId,
        forcedDone: item.completed,
      });
    }
  }

  const parsedCompleted: Record<DepartmentId, string[]> = {
    executive: [],
    engineering: [],
    design: [],
    marketing: [],
    qa: [],
  };
  const parsedRemaining: Record<DepartmentId, string[]> = {
    executive: [],
    engineering: [],
    design: [],
    marketing: [],
    qa: [],
  };
  const explicitPercents: Partial<Record<DepartmentId, number[]>> = {};
  const blockers: string[] = [];
  const activeSignals: Partial<Record<DepartmentId, number>> = {};

  for (const entry of combinedLines) {
    const raw = entry.text;
    const cleaned = cleanLine(raw);
    if (!cleaned || cleaned.length < 3) continue;

    // Blocker detection
    if (BLOCKER_CUE.test(raw)) {
      const cleanedBlocker = cleaned.replace(/^blocker\s*[:\-–]\s*/i, '').trim();
      if (cleanedBlocker) blockers.push(cleanedBlocker);
    }

    const deptId = entry.deptHint ?? classifyDepartmentForLine(raw, null);
    const explicitPct = extractExplicitPercent(raw);
    if (explicitPct !== null) {
      explicitPercents[deptId] = [...(explicitPercents[deptId] ?? []), explicitPct];
    }

    const isExplicitlyDone =
      entry.forcedDone === true ||
      /^\s*[-*]?\s*\[[xX]\]/.test(raw) ||
      (/[✅✔✓]/.test(raw) && !BLOCKER_CUE.test(raw));
    const isExplicitlyOpen =
      entry.forcedDone === false ||
      /^\s*[-*]?\s*\[\s\]/.test(raw) ||
      /[⏳🔲⬜]/.test(raw);

    const hasCompletedWord = COMPLETED_CUE.test(raw);
    const hasRemainingWord = REMAINING_CUE.test(raw);

    // Track "currently working on / actively building" signals to pick active department
    if (/\b(currently|active|actively|working on|in progress|focus|focusing|now building|sprint)\b/i.test(raw)) {
      activeSignals[deptId] = (activeSignals[deptId] ?? 0) + 3;
    }

    if (isExplicitlyDone || (hasCompletedWord && !isExplicitlyOpen && !hasRemainingWord)) {
      parsedCompleted[deptId].push(cleaned);
    } else if (isExplicitlyOpen || hasRemainingWord || BLOCKER_CUE.test(raw)) {
      parsedRemaining[deptId].push(cleaned);
      activeSignals[deptId] = (activeSignals[deptId] ?? 0) + 1;
    } else if (explicitPct !== null) {
      if (explicitPct >= 95) {
        parsedCompleted[deptId].push(cleaned);
      } else {
        parsedRemaining[deptId].push(cleaned);
        activeSignals[deptId] = (activeSignals[deptId] ?? 0) + 1;
      }
    } else if (cleaned.length > 10) {
      // Neutral informative note -> treat as room context / active task if progress < 95
      parsedRemaining[deptId].push(cleaned);
    }
  }

  // Global launch / live signal detection
  const fullText = `${input.rawUpdateText ?? ''} ${Object.values(input.roomNotes ?? {}).join(' ')}`;
  const mentionsLiveLaunched =
    /\b(built\s*\/\s*live|is live|platform is live|launched publicly|in production|publicly live|shipped to production)\b/i.test(
      fullText
    );

  // Update each room's progress & tasks deterministically
  const evaluatedRooms = {} as Record<DepartmentId, RoomStatusSnapshot>;
  for (const deptId of DEPARTMENT_ORDER) {
    const existing = baseRooms[deptId];
    const newlyDone = uniqueStrings(parsedCompleted[deptId], 6);
    const newlyOpen = uniqueStrings(parsedRemaining[deptId], 6);
    const explicitList = explicitPercents[deptId] ?? [];

    let nextPct = existing.progress;
    if (explicitList.length > 0) {
      nextPct = clampPct(explicitList.reduce((a, b) => a + b, 0) / explicitList.length);
    } else if (newlyDone.length > 0 || newlyOpen.length > 0) {
      const total = newlyDone.length + newlyOpen.length;
      const ratioPct = clampPct((newlyDone.length / total) * 100);
      if (newlyDone.length > 0 && newlyOpen.length === 0) {
        nextPct = Math.max(existing.progress, Math.min(100, 88 + newlyDone.length * 4));
      } else if (newlyDone.length === 0 && newlyOpen.length > 0) {
        // Active open tasks mentioned without completed tasks -> place in meaningful in-progress band
        nextPct =
          existing.progress > 15 && existing.progress < 85
            ? existing.progress
            : Math.min(72, Math.max(25, Math.round(existing.progress * 0.5 + 30)));
      } else {
        nextPct = clampPct(ratioPct * 0.78 + existing.progress * 0.22);
      }
    }

    // If overall text signals platform is live & this is core build (planner/design/dev/qa) with no blockers/remaining
    if (
      mentionsLiveLaunched &&
      deptId !== 'marketing' &&
      newlyOpen.length === 0 &&
      explicitList.length === 0
    ) {
      nextPct = Math.max(nextPct, 94);
    }

    const completedTasks =
      newlyDone.length > 0 ? newlyDone : existing.completedTasks;
    const remainingTasks =
      newlyOpen.length > 0
        ? newlyOpen
        : nextPct >= 95
          ? []
          : existing.remainingTasks;

    const deptLabel = DEPARTMENTS.find((d) => d.id === deptId)?.shortName ?? deptId;
    const activitySummary =
      remainingTasks[0]
        ? remainingTasks[0]
        : completedTasks[0]
          ? `Completed: ${completedTasks[0]}`
          : `${deptLabel} tracking at ${nextPct}%.`;

    evaluatedRooms[deptId] = {
      progress: clampPct(nextPct),
      status: 'queued',
      activitySummary,
      completedTasks,
      remainingTasks,
      notes: input.roomNotes?.[deptId]?.trim() || existing.notes,
    };
  }

  // Pick preferred active department based on explicit "currently / working on" signals
  let signaledDept: DepartmentId | undefined;
  let maxSignal = 0;
  for (const deptId of DEPARTMENT_ORDER) {
    const score = activeSignals[deptId] ?? 0;
    if (score > maxSignal && evaluatedRooms[deptId].progress < 98) {
      maxSignal = score;
      signaledDept = deptId;
    }
  }

  const activeDepartmentId = deriveActiveDepartment(evaluatedRooms, signaledDept);
  const roomsWithStatus = assignRoomStatuses(evaluatedRooms, activeDepartmentId);
  const overallProgress = calculateWeightedOverallProgress(roomsWithStatus);
  const stage = deriveStageFromProgress(overallProgress, roomsWithStatus);

  const status: StartupStatus =
    overallProgress >= 92 || (mentionsLiveLaunched && overallProgress >= 75)
      ? 'built-live'
      : 'in-build';

  const activeDeptMeta = DEPARTMENTS.find((d) => d.id === activeDepartmentId) ?? DEPARTMENTS[0];
  const activeRoom = roomsWithStatus[activeDepartmentId];
  const liveActivitySummary =
    activeRoom.remainingTasks[0]
      ? `${activeDeptMeta.shortName}: ${activeRoom.remainingTasks[0]}`
      : activeRoom.activitySummary;

  const detectedCount = DEPARTMENT_ORDER.reduce(
    (sum, d) => sum + parsedCompleted[d].length + parsedRemaining[d].length,
    0
  );
  const uniqueBlockers = uniqueStrings(
    blockers.length > 0 ? blockers : currentStartup?.blockers ?? [],
    6
  );

  const reasoningSummary =
    detectedCount > 0
      ? `Parsed ${detectedCount} milestone/status signals across 5 rooms (${activeDeptMeta.shortName} active at ${activeRoom.progress}%, overall ${overallProgress}%).`
      : `Evaluated baseline room breakdown (${activeDeptMeta.shortName} active at ${activeRoom.progress}%, overall ${overallProgress}%).`;

  return {
    overallProgress,
    stage,
    status,
    activeDepartmentId,
    liveActivitySummary,
    rooms: roomsWithStatus,
    blockers: uniqueBlockers,
    reasoningSummary,
    source: 'smart-rules',
    evaluatedAt: nowIso,
  };
}

/**
 * Recalculates overall progress, stage, active department, and room status badges
 * automatically from room checklists or room progress edits.
 */
export function recalculateFromRoomStates(
  roomStates: Record<DepartmentId, RoomStatusSnapshot>,
  options?: {
    preserveBuiltLive?: boolean;
    preferredActiveDept?: DepartmentId;
  }
): {
  overallProgress: number;
  stage: LifecycleStageId;
  status: StartupStatus;
  activeDepartmentId: DepartmentId;
  roomStates: Record<DepartmentId, RoomStatusSnapshot>;
  liveActivitySummary: string;
} {
  const activeDepartmentId = deriveActiveDepartment(roomStates, options?.preferredActiveDept);
  const normalizedRooms = assignRoomStatuses(roomStates, activeDepartmentId);
  const overallProgress = calculateWeightedOverallProgress(normalizedRooms);
  const stage = deriveStageFromProgress(overallProgress, normalizedRooms);
  const status: StartupStatus =
    options?.preserveBuiltLive || overallProgress >= 95 ? 'built-live' : 'in-build';
  const activeDeptMeta = DEPARTMENTS.find((d) => d.id === activeDepartmentId) ?? DEPARTMENTS[0];
  const activeRoom = normalizedRooms[activeDepartmentId];
  const liveActivitySummary =
    activeRoom.remainingTasks[0]
      ? `${activeDeptMeta.shortName}: ${activeRoom.remainingTasks[0]}`
      : activeRoom.activitySummary;

  return {
    overallProgress,
    stage,
    status,
    activeDepartmentId,
    roomStates: normalizedRooms,
    liveActivitySummary,
  };
}

/**
 * Normalizes an AI/JSON evaluation response into a safe, strongly typed ProgressEvaluationResult.
 */
export function normalizeEvaluationPayload(
  payload: unknown,
  fallbackStartup: BuiltStartupRecord,
  source: 'ai-gemini' | 'smart-rules' = 'ai-gemini'
): ProgressEvaluationResult {
  const nowIso = new Date().toISOString();
  const baseRooms = fallbackStartup.roomStates ?? buildDefaultRoomStates(fallbackStartup);
  const obj = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const rawRooms = (obj.rooms && typeof obj.rooms === 'object' ? obj.rooms : {}) as Record<
    string,
    Record<string, unknown>
  >;

  const mergedRooms = {} as Record<DepartmentId, RoomStatusSnapshot>;
  for (const deptId of DEPARTMENT_ORDER) {
    const incoming = rawRooms[deptId] ?? {};
    const prev = baseRooms[deptId];
    const progress =
      typeof incoming.progress === 'number' ? clampPct(incoming.progress) : prev.progress;
    const completedTasks = Array.isArray(incoming.completedTasks)
      ? uniqueStrings(incoming.completedTasks.filter((x): x is string => typeof x === 'string'), 8)
      : prev.completedTasks;
    const remainingTasks = Array.isArray(incoming.remainingTasks)
      ? uniqueStrings(incoming.remainingTasks.filter((x): x is string => typeof x === 'string'), 8)
      : prev.remainingTasks;
    const activitySummary =
      typeof incoming.activitySummary === 'string' && incoming.activitySummary.trim()
        ? incoming.activitySummary.trim()
        : prev.activitySummary;
    const notes =
      typeof incoming.notes === 'string' && incoming.notes.trim()
        ? incoming.notes.trim()
        : prev.notes;

    mergedRooms[deptId] = {
      progress,
      status: 'queued',
      activitySummary,
      completedTasks,
      remainingTasks,
      notes,
    };
  }

  const incomingActive =
    typeof obj.activeDepartmentId === 'string' &&
    DEPARTMENT_ORDER.includes(obj.activeDepartmentId as DepartmentId)
      ? (obj.activeDepartmentId as DepartmentId)
      : undefined;

  const activeDepartmentId = deriveActiveDepartment(mergedRooms, incomingActive);
  const roomsWithStatus = assignRoomStatuses(mergedRooms, activeDepartmentId);

  const computedOverall = calculateWeightedOverallProgress(roomsWithStatus);
  const overallProgress =
    typeof obj.overallProgress === 'number' && Number.isFinite(obj.overallProgress)
      ? clampPct(obj.overallProgress)
      : computedOverall;

  const validStages: LifecycleStageId[] = ['idea', 'plan', 'build', 'growth', 'launch'];
  const stage: LifecycleStageId =
    typeof obj.stage === 'string' && validStages.includes(obj.stage as LifecycleStageId)
      ? (obj.stage as LifecycleStageId)
      : deriveStageFromProgress(overallProgress, roomsWithStatus);

  const status: StartupStatus =
    obj.status === 'built-live' || obj.status === 'in-build'
      ? obj.status
      : overallProgress >= 92
        ? 'built-live'
        : 'in-build';

  const activeDeptMeta = DEPARTMENTS.find((d) => d.id === activeDepartmentId) ?? DEPARTMENTS[0];
  const liveActivitySummary =
    typeof obj.liveActivitySummary === 'string' && obj.liveActivitySummary.trim()
      ? obj.liveActivitySummary.trim()
      : `${activeDeptMeta.shortName}: ${roomsWithStatus[activeDepartmentId].activitySummary}`;

  const blockers = Array.isArray(obj.blockers)
    ? uniqueStrings(obj.blockers.filter((x): x is string => typeof x === 'string'), 8)
    : fallbackStartup.blockers ?? [];

  const reasoningSummary =
    typeof obj.reasoningSummary === 'string' && obj.reasoningSummary.trim()
      ? obj.reasoningSummary.trim()
      : `Evaluated 5-room progress (${overallProgress}% overall, ${activeDeptMeta.shortName} active).`;

  return {
    overallProgress,
    stage,
    status,
    activeDepartmentId,
    liveActivitySummary,
    rooms: roomsWithStatus,
    blockers,
    reasoningSummary,
    source,
    evaluatedAt: nowIso,
  };
}

export function buildMilestonesFromRoomStates(
  rooms: Record<DepartmentId, RoomStatusSnapshot>
): StartupMilestone[] {
  const list: StartupMilestone[] = [];
  for (const deptId of DEPARTMENT_ORDER) {
    const room = rooms[deptId];
    room.completedTasks.forEach((title, idx) => {
      list.push({
        id: `${deptId}-done-${idx}`,
        title,
        departmentId: deptId,
        completed: true,
      });
    });
    room.remainingTasks.forEach((title, idx) => {
      list.push({
        id: `${deptId}-todo-${idx}`,
        title,
        departmentId: deptId,
        completed: false,
      });
    });
  }
  return list;
}

export function applyEvaluationToStartup(
  startup: BuiltStartupRecord,
  evaluation: ProgressEvaluationResult,
  rawUpdateText?: string
): BuiltStartupRecord {
  const nextStatus: StartupStatus =
    startup.status === 'built-live' && evaluation.overallProgress >= 75
      ? 'built-live'
      : evaluation.status;

  return {
    ...startup,
    progress: clampPct(evaluation.overallProgress),
    stage: evaluation.stage,
    status: nextStatus,
    completedAtLabel: nextStatus === 'built-live' ? 'Built / Live' : 'In Build',
    activeDepartmentId: evaluation.activeDepartmentId,
    liveActivitySummary: evaluation.liveActivitySummary,
    roomStates: evaluation.rooms,
    blockers: evaluation.blockers,
    milestones: buildMilestonesFromRoomStates(evaluation.rooms),
    lastUpdatedAt: evaluation.evaluatedAt,
    lastEvaluationSource: evaluation.source,
    rawUpdateLog: rawUpdateText?.trim() || startup.rawUpdateLog,
  };
}

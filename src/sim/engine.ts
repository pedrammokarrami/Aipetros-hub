import {
  COFFEE_STATION_POS,
  DEPARTMENTS,
  EMPLOYEES,
  LIFECYCLE_STAGES,
  STARTUP_PRESETS,
} from './presets';
import type {
  BuiltStartupRecord,
  DeliverablePreview,
  DepartmentId,
  EmployeeActivity,
  EmployeeRuntimeState,
  EmployeeSpec,
  LifecycleStageId,
  SimulationState,
  SimSpeed,
} from './types';

// Total simulated seconds to progress cleanly from 0% -> 100% at 1x speed (12s at 5x)
export const FULL_LIFECYCLE_SIM_SECONDS = 60;
export const TOTAL_STARTUP_TASKS = 25;

export function getStageSpec(stage: LifecycleStageId) {
  return LIFECYCLE_STAGES.find((s) => s.id === stage) ?? LIFECYCLE_STAGES[0];
}

export function getStageForProgress(progress: number): LifecycleStageId {
  const clamped = Math.max(0, Math.min(100, progress));
  for (let i = LIFECYCLE_STAGES.length - 1; i >= 0; i--) {
    if (clamped >= LIFECYCLE_STAGES[i].thresholdStart) {
      return LIFECYCLE_STAGES[i].id;
    }
  }
  return 'idea';
}

export function getActiveDepartmentForStage(stage: LifecycleStageId): DepartmentId {
  return getStageSpec(stage).activeDepartmentId;
}

export function formatCompactCurrency(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 1 : 2)}M`;
  if (amount >= 1_000) return `$${Math.round(amount / 1_000)}K`;
  return `$${Math.round(amount)}`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 100_000 ? 0 : 1)}K`;
  return `${Math.round(value)}`;
}

function deriveCustomStartupProfile(rawInput: string) {
  const cleaned = rawInput.trim();
  const matchedPreset = STARTUP_PRESETS.find(
    (p) =>
      p.id === cleaned.toLowerCase() ||
      p.name.toLowerCase() === cleaned.toLowerCase() ||
      cleaned.toLowerCase().includes(p.name.toLowerCase())
  );
  if (matchedPreset) {
    return {
      ventureName: matchedPreset.name,
      venturePitch: matchedPreset.pitch,
      ventureSector: matchedPreset.sector,
      architectureStack: matchedPreset.architectureStack,
      wireframeTitle: matchedPreset.wireframeTitle,
      adHeadline: matchedPreset.adHeadline,
      palette: matchedPreset.palette,
    };
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  const titleWords = words
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const ventureName = titleWords || 'AI Space Logistics';
  return {
    ventureName,
    venturePitch:
      cleaned.length > 18
        ? cleaned
        : `Autonomous next-generation platform transforming ${ventureName.toLowerCase()} with real-time AI execution.`,
    ventureSector: 'Autonomous AI',
    architectureStack: [
      `${ventureName.split(' ')[0]} Core API`,
      'Event Graph DB',
      'AI Inference Mesh',
      'Global Edge Gateway',
    ],
    wireframeTitle: `${ventureName} Command UI`,
    adHeadline: `Experience ${ventureName}: autonomous precision built for modern scale.`,
    palette: ['#38bdf8', '#d97706', '#1e293b', '#f1f5f9'],
  };
}

export function buildEmployeeDeliverable(
  emp: EmployeeSpec,
  stage: LifecycleStageId,
  progress: number,
  state: Pick<
    SimulationState,
    'ventureName' | 'ventureSector' | 'architectureStack' | 'wireframeTitle' | 'adHeadline' | 'palette'
  >,
  metrics: { activeUsers: number; campaignCtr: number; testsPassing: number; testsTotal: number }
): DeliverablePreview {
  const pct = Math.round(progress);
  const stageIdx = LIFECYCLE_STAGES.findIndex((s) => s.id === stage);

  if (emp.previewKind === 'roadmap') {
    return {
      kind: 'roadmap',
      title: `${state.ventureName} — Storyboard Plan`,
      subtitle: `${state.ventureSector} · Step ${stageIdx + 1}/5`,
      accentHex: '#d97706',
      lines: [
        `Thesis locked for ${state.ventureName} across all 5 studio teams.`,
        `Milestone velocity tracking at ${Math.max(12, pct)}% completion.`,
      ],
      metrics: LIFECYCLE_STAGES.map((st, idx) => ({
        label: st.shortLabel,
        value: idx < stageIdx ? 'Done' : idx === stageIdx ? 'Active' : 'Next',
        pct: idx < stageIdx ? 100 : idx === stageIdx ? pct : 0,
        status: idx <= stageIdx ? 'pass' : 'warn',
      })),
    };
  }

  if (emp.previewKind === 'architecture') {
    const slug = state.ventureName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      kind: 'architecture',
      title: `${state.architectureStack[0]} — Live Build`,
      subtitle: `POST /v1/${slug}/dispatch · 11.4ms p99`,
      accentHex: '#38bdf8',
      lines: [
        `export async function dispatch(ctx) {`,
        `  const res = await solver.run(ctx);`,
        `  return mesh.commit({ id: "${slug}",`,
        `    confidence: ${(0.88 + progress * 0.0011).toFixed(3)} });`,
        `}`,
      ],
      metrics: state.architectureStack.map((layer, idx) => ({
        label: layer,
        value: pct > idx * 24 ? 'Compiled' : 'Building',
        pct: Math.min(100, Math.max(14, pct + (3 - idx) * 12)),
        status: pct > idx * 24 ? 'pass' : 'warn',
      })),
    };
  }

  if (emp.previewKind === 'wireframe') {
    return {
      kind: 'wireframe',
      title: state.wireframeTitle,
      subtitle: 'Responsive Product UI · 4px Grid',
      accentHex: '#a78bfa',
      palette: state.palette,
      lines: [
        `Desktop & mobile interactive UI screens for ${state.ventureName}.`,
        `Component tokens and contrast verified across viewports.`,
      ],
      metrics: [
        { label: 'Design System', value: `${Math.min(100, pct + 15)}%`, pct: Math.min(100, pct + 15) },
        { label: 'UI Screens', value: `${pct}%`, pct },
      ],
    };
  }

  if (emp.previewKind === 'campaign') {
    return {
      kind: 'campaign',
      title: `${state.ventureName} Launch Creative`,
      subtitle: `Paid + Organic Funnel · ${metrics.campaignCtr.toFixed(1)}% CTR`,
      accentHex: '#34d399',
      lines: [
        `"${state.adHeadline}"`,
        `Live acquisition funnel routing ${formatCompactNumber(metrics.activeUsers)} active users.`,
      ],
      metrics: [
        { label: 'Impressions', value: formatCompactNumber(Math.max(12_000, metrics.activeUsers * 14)), pct: Math.min(100, 25 + pct * 0.75) },
        { label: 'Signups', value: formatCompactNumber(Math.max(420, metrics.activeUsers)), pct: Math.min(100, 18 + pct * 0.65) },
        { label: 'Conversion', value: `${metrics.campaignCtr.toFixed(1)}%`, pct: Math.min(100, metrics.campaignCtr * 14) },
      ],
    };
  }

  return {
    kind: 'diagnostics',
    title: `${state.ventureName} Release Checks`,
    subtitle: `${metrics.testsPassing}/${metrics.testsTotal} Automated Checks Passing`,
    accentHex: '#10b981',
    lines: [
      `Zero critical regressions across API, UI, and global failover shards.`,
      `Continuous health probes verified at 99.98% availability.`,
    ],
    metrics: [
      { label: 'Core API Contracts', value: 'PASS', status: 'pass', pct: 100 },
      { label: 'Load Burst (50k req/s)', value: pct > 35 ? 'PASS' : 'RUN', status: pct > 35 ? 'pass' : 'warn', pct: Math.min(100, pct + 20) },
      { label: 'Edge Failover Drill', value: pct > 62 ? 'PASS' : 'RUN', status: pct > 62 ? 'pass' : 'warn', pct: Math.min(100, pct + 5) },
      { label: 'Release Security Gate', value: pct > 80 ? 'PASS' : 'QUEUE', status: pct > 80 ? 'pass' : 'warn', pct },
    ],
  };
}

function resolveShortStatus(emp: EmployeeSpec, stage: LifecycleStageId, activity: EmployeeActivity): string {
  if (activity === 'coffee') return 'Coffee break';
  if (activity === 'whiteboard') return 'Board review';
  return emp.shortStatusByStage[stage];
}

export function createSimulationState(
  ideaInput = 'AI Space Logistics',
  initialized = false
): SimulationState {
  const profile = deriveCustomStartupProfile(ideaInput);
  const employees: Record<string, EmployeeRuntimeState> = {};

  EMPLOYEES.forEach((emp, idx) => {
    const initialProgress = 12 + (idx % 3) * 6;
    const activity: EmployeeActivity = idx % 5 === 1 ? 'gesturing' : 'typing';
    const deliverable = buildEmployeeDeliverable(emp, 'idea', initialProgress, profile, {
      activeUsers: 120,
      campaignCtr: 2.8,
      testsPassing: 18,
      testsTotal: 48,
    });
    employees[emp.id] = {
      id: emp.id,
      taskLabel: emp.tasksByStage.idea,
      shortStatus: resolveShortStatus(emp, 'idea', activity),
      nextStep: emp.nextStepByStage.idea,
      progress: initialProgress,
      activity,
      activityTimer: (idx * 3.1) % 9,
      activityDuration: 8 + (idx % 4) * 2.5,
      walkTarget: 'desk',
      worldPos: [...emp.chairPos] as [number, number, number],
      facingY: emp.deskRotY + Math.PI,
      deliverable,
    };
  });

  const slug = profile.ventureName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return {
    runId: `${slug}-${Date.now().toString(36)}`,
    initialized,
    ...profile,
    elapsedSimSeconds: 0,
    paused: !initialized,
    speed: 1,
    currentStage: 'idea',
    activeDepartmentId: getActiveDepartmentForStage('idea'),
    departmentProgress: {
      executive: 16,
      engineering: 8,
      design: 10,
      marketing: 4,
      qa: 6,
    },
    employees,
    metrics: {
      overallProgress: 0,
      prototypePieces: 3,
      activeUsers: 120,
      monthlyRevenue: 0,
      valuation: 450_000,
      testsPassing: 18,
      testsTotal: 48,
      completedTasks: 1,
      totalTasks: TOTAL_STARTUP_TASKS,
      campaignCtr: 2.8,
      marketingActive: false,
    },
  };
}

export function createSimulationStateForStartup(startup: BuiltStartupRecord): SimulationState {
  const clampedProgress = Math.max(0, Math.min(100, startup.progress));
  const stage = startup.stage ?? getStageForProgress(clampedProgress);
  const activeDepartmentId = startup.activeDepartmentId ?? getActiveDepartmentForStage(stage);
  const elapsedSimSeconds = (clampedProgress / 100) * FULL_LIFECYCLE_SIM_SECONDS;

  const departmentProgress: Record<DepartmentId, number> = {
    executive:
      startup.roomStates?.executive?.progress ??
      Math.min(100, Math.round(18 + clampedProgress * 1.15)),
    design:
      startup.roomStates?.design?.progress ??
      Math.min(100, Math.round(10 + Math.max(0, clampedProgress - 8) * 1.18)),
    engineering:
      startup.roomStates?.engineering?.progress ??
      Math.min(100, Math.round(8 + Math.max(0, clampedProgress - 18) * 1.24)),
    marketing:
      startup.roomStates?.marketing?.progress ??
      Math.min(100, Math.round(4 + Math.max(0, clampedProgress - 42) * 1.72)),
    qa:
      startup.roomStates?.qa?.progress ??
      Math.min(100, Math.round(8 + Math.max(0, clampedProgress - 52) * 1.95)),
  };

  const pNorm = clampedProgress / 100;
  const prototypePieces = Math.min(
    12,
    Math.max(3, Math.floor(3 + (departmentProgress.engineering / 100) * 9.5))
  );
  const testsTotal = startup.metrics.testsTotal || 48;
  const testsPassing =
    startup.metrics.testsPassing > 0
      ? Math.min(testsTotal, startup.metrics.testsPassing)
      : Math.min(testsTotal, Math.max(16, Math.round(16 + (departmentProgress.qa / 100) * 32)));
  const activeUsers =
    startup.metrics.activeUsers > 0
      ? startup.metrics.activeUsers
      : Math.round(120 + Math.pow(pNorm, 2.35) * 185_000);
  const monthlyRevenue =
    startup.metrics.monthlyRevenue > 0
      ? startup.metrics.monthlyRevenue
      : clampedProgress < 20
        ? 0
        : Math.round(Math.pow((clampedProgress - 18) / 82, 2.05) * 240_000);
  const valuation =
    startup.metrics.valuation > 0
      ? startup.metrics.valuation
      : Math.round((450_000 + activeUsers * 64 + monthlyRevenue * 12 * 11.5) / 10_000) * 10_000;
  const campaignCtr =
    startup.metrics.campaignCtr > 0
      ? startup.metrics.campaignCtr
      : Number((2.8 + Math.min(4.6, (departmentProgress.marketing / 100) * 4.4)).toFixed(1));
  const completedTasks = Math.min(
    TOTAL_STARTUP_TASKS,
    Math.max(1, Math.round(1 + pNorm * (TOTAL_STARTUP_TASKS - 1)))
  );

  const profile = {
    ventureName: startup.name,
    venturePitch: startup.pitch,
    ventureSector: startup.sector,
    architectureStack: startup.architectureStack,
    wireframeTitle: startup.wireframeTitle,
    adHeadline: startup.adHeadline,
    palette: startup.palette,
  };

  const employees: Record<string, EmployeeRuntimeState> = {};
  EMPLOYEES.forEach((emp, idx) => {
    const deptPct = departmentProgress[emp.departmentId];
    const taskProgress = Math.min(100, Math.max(10, deptPct));
    const activity: EmployeeActivity = idx % 5 === 1 ? 'gesturing' : 'typing';
    const deliverable = buildEmployeeDeliverable(emp, stage, taskProgress, profile, {
      activeUsers,
      campaignCtr,
      testsPassing,
      testsTotal,
    });
    employees[emp.id] = {
      id: emp.id,
      taskLabel: emp.tasksByStage[stage],
      shortStatus: resolveShortStatus(emp, stage, activity),
      nextStep: emp.nextStepByStage[stage],
      progress: taskProgress,
      activity,
      activityTimer: (idx * 3.1) % 9,
      activityDuration: 8 + (idx % 4) * 2.5,
      walkTarget: 'desk',
      worldPos: [...emp.chairPos] as [number, number, number],
      facingY: emp.deskRotY + Math.PI,
      deliverable,
    };
  });

  return {
    runId: startup.id,
    initialized: true,
    ...profile,
    elapsedSimSeconds,
    paused: false,
    speed: 1,
    currentStage: stage,
    activeDepartmentId,
    departmentProgress,
    employees,
    metrics: {
      overallProgress: clampedProgress,
      prototypePieces,
      activeUsers,
      monthlyRevenue,
      valuation,
      testsPassing,
      testsTotal,
      completedTasks,
      totalTasks: TOTAL_STARTUP_TASKS,
      campaignCtr,
      marketingActive: clampedProgress >= 55,
    },
  };
}

function moveTowards(
  current: [number, number, number],
  target: [number, number, number],
  maxStep: number
): { pos: [number, number, number]; arrived: boolean; headingY: number } {
  const dx = target[0] - current[0];
  const dz = target[2] - current[2];
  const dist = Math.hypot(dx, dz);
  const headingY = dist > 0.001 ? Math.atan2(dx, dz) : 0;
  if (dist <= maxStep || dist < 0.04) {
    return { pos: [target[0], 0, target[2]], arrived: true, headingY };
  }
  const ratio = maxStep / dist;
  return {
    pos: [current[0] + dx * ratio, 0, current[2] + dz * ratio],
    arrived: false,
    headingY,
  };
}

export function stepSimulation(state: SimulationState, rawDtSeconds: number): SimulationState {
  if (!state.initialized || state.paused) return state;
  const dt = Math.max(0, Math.min(0.25, Number.isFinite(rawDtSeconds) ? rawDtSeconds : 0));
  if (dt === 0) return state;

  const simDt = dt * state.speed;
  const elapsedSimSeconds = state.elapsedSimSeconds + simDt;

  const overallProgress = Math.min(100, (elapsedSimSeconds / FULL_LIFECYCLE_SIM_SECONDS) * 100);
  const currentStage = getStageForProgress(overallProgress);
  const activeDepartmentId = getActiveDepartmentForStage(currentStage);

  const departmentProgress: Record<DepartmentId, number> = {
    executive: Math.min(100, Math.round(18 + overallProgress * 1.15)),
    design: Math.min(100, Math.round(10 + Math.max(0, overallProgress - 8) * 1.18)),
    engineering: Math.min(100, Math.round(8 + Math.max(0, overallProgress - 18) * 1.24)),
    marketing: Math.min(100, Math.round(4 + Math.max(0, overallProgress - 42) * 1.72)),
    qa: Math.min(100, Math.round(8 + Math.max(0, overallProgress - 52) * 1.95)),
  };

  const pNorm = overallProgress / 100;
  const prototypePieces = Math.min(
    12,
    Math.max(3, Math.floor(3 + (departmentProgress.engineering / 100) * 9.5))
  );
  const marketingActive = overallProgress >= 55;
  const activeUsers = Math.round(
    120 +
      Math.pow(pNorm, 2.35) * 185_000 +
      (elapsedSimSeconds > FULL_LIFECYCLE_SIM_SECONDS
        ? (elapsedSimSeconds - FULL_LIFECYCLE_SIM_SECONDS) * 420
        : 0)
  );
  const monthlyRevenue =
    overallProgress < 20
      ? 0
      : Math.round(Math.pow((overallProgress - 18) / 82, 2.05) * 240_000);
  const valuation =
    Math.round((450_000 + activeUsers * 64 + monthlyRevenue * 12 * 11.5) / 10_000) * 10_000;
  const testsTotal = 48;
  const testsPassing = Math.min(
    testsTotal,
    Math.max(16, Math.round(16 + (departmentProgress.qa / 100) * 32))
  );
  const completedTasks = Math.min(
    TOTAL_STARTUP_TASKS,
    Math.max(1, Math.round(1 + pNorm * (TOTAL_STARTUP_TASKS - 1)))
  );
  const campaignCtr = Number((2.8 + Math.min(4.6, (departmentProgress.marketing / 100) * 4.4)).toFixed(1));

  const nextEmployees: Record<string, EmployeeRuntimeState> = {};
  const walkSpeed = 2.4;

  EMPLOYEES.forEach((emp, idx) => {
    const prev = state.employees[emp.id];
    const deptPct = departmentProgress[emp.departmentId];
    const taskProgress = Math.min(100, Math.max(8, (deptPct + ((idx % 2) * 7 - 3)) % 101));
    const taskLabel = emp.tasksByStage[currentStage];
    const nextStep = emp.nextStepByStage[currentStage];

    let activity: EmployeeActivity = prev.activity;
    let activityTimer = prev.activityTimer + simDt;
    let activityDuration = prev.activityDuration;
    let walkTarget = prev.walkTarget;
    let worldPos: [number, number, number] = [...prev.worldPos] as [number, number, number];
    let facingY = prev.facingY;

    if (activity === 'walking') {
      const dest: [number, number, number] =
        walkTarget === 'whiteboard'
          ? emp.whiteboardPos
          : walkTarget === 'coffee'
            ? [
                COFFEE_STATION_POS[0] + ((idx % 3) - 1) * 0.75,
                0,
                COFFEE_STATION_POS[2] + (idx % 2 === 0 ? 0.95 : -0.95),
              ]
            : emp.chairPos;
      const step = moveTowards(worldPos, dest, walkSpeed * simDt);
      worldPos = step.pos;
      facingY = step.headingY;

      if (step.arrived) {
        activityTimer = 0;
        if (walkTarget === 'whiteboard') {
          activity = 'whiteboard';
          activityDuration = 5.5 + (idx % 3) * 1.5;
          facingY = Math.atan2(
            emp.whiteboardLookAt[0] - worldPos[0],
            emp.whiteboardLookAt[2] - worldPos[2]
          );
        } else if (walkTarget === 'coffee') {
          activity = 'coffee';
          activityDuration = 4.0 + (idx % 2) * 1.5;
          facingY = Math.atan2(
            COFFEE_STATION_POS[0] - worldPos[0],
            COFFEE_STATION_POS[2] - worldPos[2]
          );
        } else {
          activity = 'typing';
          activityDuration = 10 + (idx % 4) * 2.5;
          facingY = emp.deskRotY + Math.PI;
        }
      }
    } else if (activityTimer >= activityDuration) {
      activityTimer = 0;
      if (activity === 'typing') {
        const cycle = Math.floor(elapsedSimSeconds / 9 + idx) % 4;
        if (cycle === 0) {
          activity = 'gesturing';
          activityDuration = 4.5;
        } else if (cycle === 1 || cycle === 2) {
          activity = 'walking';
          walkTarget = 'whiteboard';
        } else {
          activity = 'walking';
          walkTarget = 'coffee';
        }
      } else if (activity === 'gesturing') {
        activity = 'typing';
        activityDuration = 9 + (idx % 3) * 2;
      } else {
        activity = 'walking';
        walkTarget = 'desk';
      }
    }

    const deliverable = buildEmployeeDeliverable(emp, currentStage, taskProgress, state, {
      activeUsers,
      campaignCtr,
      testsPassing,
      testsTotal,
    });

    nextEmployees[emp.id] = {
      id: emp.id,
      taskLabel,
      shortStatus: resolveShortStatus(emp, currentStage, activity),
      nextStep,
      progress: taskProgress,
      activity,
      activityTimer,
      activityDuration,
      walkTarget,
      worldPos,
      facingY,
      deliverable,
    };
  });

  return {
    ...state,
    elapsedSimSeconds,
    currentStage,
    activeDepartmentId,
    departmentProgress,
    employees: nextEmployees,
    metrics: {
      overallProgress,
      prototypePieces,
      activeUsers,
      monthlyRevenue,
      valuation,
      testsPassing,
      testsTotal,
      completedTasks,
      totalTasks: TOTAL_STARTUP_TASKS,
      campaignCtr,
      marketingActive,
    },
  };
}

export function setSimulationSpeed(state: SimulationState, speed: SimSpeed): SimulationState {
  return { ...state, speed };
}

export function toggleSimulationPaused(state: SimulationState): SimulationState {
  return { ...state, paused: !state.paused };
}

export function getDepartmentById(id: DepartmentId) {
  return DEPARTMENTS.find((d) => d.id === id) ?? DEPARTMENTS[0];
}

export function getEmployeeSpecById(id: string) {
  return EMPLOYEES.find((e) => e.id === id) ?? null;
}

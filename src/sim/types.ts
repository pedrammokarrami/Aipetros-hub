export type LifecycleStageId = 'idea' | 'plan' | 'build' | 'growth' | 'launch';

export type DepartmentId = 'executive' | 'engineering' | 'design' | 'marketing' | 'qa';

export type SimSpeed = 1 | 2 | 5;

export type EmployeeActivity = 'typing' | 'gesturing' | 'walking' | 'whiteboard' | 'coffee';

export interface LifecycleStageSpec {
  id: LifecycleStageId;
  index: number;
  stepNumber: number;
  label: string;
  shortLabel: string;
  accentHex: string;
  activeDepartmentId: DepartmentId;
  nextStepSummary: string;
  thresholdStart: number; // 0..100
  thresholdEnd: number;
}

export interface DepartmentSpec {
  id: DepartmentId;
  stepNumber: number;
  code: string;
  name: string;
  roomLabel: string; // e.g., "1. Planner", "2. Dev Room"
  shortName: string; // e.g., "Planner", "Dev", "Design", "Growth", "QA"
  mobileName: string;
  subtitle: string;
  nextHandoff: string;
  accentHex: string;
  floorCenter: [number, number, number];
  bounds: { x: number; z: number; w: number; d: number };
  focusTarget: [number, number, number];
  focusZoom: number;
}

export interface DeliverablePreview {
  kind: 'roadmap' | 'architecture' | 'wireframe' | 'campaign' | 'diagnostics';
  title: string;
  subtitle: string;
  lines: string[];
  accentHex: string;
  palette?: string[];
  metrics?: Array<{ label: string; value: string; pct?: number; status?: 'pass' | 'warn' }>;
}

export interface EmployeeSpec {
  id: string;
  name: string;
  role: string;
  departmentId: DepartmentId;
  deskPos: [number, number, number];
  deskRotY: number;
  chairPos: [number, number, number];
  whiteboardPos: [number, number, number];
  whiteboardLookAt: [number, number, number];
  suitColor: number;
  skinColor: number;
  hairColor: number;
  tasksByStage: Record<LifecycleStageId, string>;
  shortStatusByStage: Record<LifecycleStageId, string>;
  nextStepByStage: Record<LifecycleStageId, string>;
  previewKind: DeliverablePreview['kind'];
}

export interface EmployeeRuntimeState {
  id: string;
  taskLabel: string;
  shortStatus: string;
  nextStep: string;
  progress: number; // 0..100
  activity: EmployeeActivity;
  activityTimer: number;
  activityDuration: number;
  walkTarget: 'desk' | 'whiteboard' | 'coffee';
  worldPos: [number, number, number];
  facingY: number;
  deliverable: DeliverablePreview;
}

export interface StartupPreset {
  id: string;
  name: string;
  sector: string;
  pitch: string;
  tagline: string;
  architectureStack: string[];
  wireframeTitle: string;
  adHeadline: string;
  palette: string[];
}

export interface SimulationMetrics {
  overallProgress: number; // 0..100
  prototypePieces: number; // 0..12
  activeUsers: number;
  monthlyRevenue: number;
  valuation: number;
  testsPassing: number;
  testsTotal: number;
  completedTasks: number;
  totalTasks: number;
  campaignCtr: number;
  marketingActive: boolean;
}

export interface SimulationState {
  runId: string;
  initialized: boolean;
  ventureName: string;
  venturePitch: string;
  ventureSector: string;
  architectureStack: string[];
  wireframeTitle: string;
  adHeadline: string;
  palette: string[];
  elapsedSimSeconds: number;
  paused: boolean;
  speed: SimSpeed;
  currentStage: LifecycleStageId;
  activeDepartmentId: DepartmentId;
  departmentProgress: Record<DepartmentId, number>;
  employees: Record<string, EmployeeRuntimeState>;
  metrics: SimulationMetrics;
}

export interface DepartmentBuildEntry {
  departmentId: DepartmentId;
  departmentName: string;
  leadName: string;
  durationLabel: string;
  deliverableSummary: string;
  keyArtifact: string;
  accentHex: string;
}

export type VentureKind = 'live-product' | 'studio-concept';

export type StartupStatus = 'in-build' | 'built-live';

export type StartupTheme = 'gaming' | 'music' | 'video' | 'ai-tech' | 'custom';

export type RoomWorkflowStatus = 'active' | 'done' | 'in-progress' | 'queued';

export type EvaluationSource = 'ai-gemini' | 'smart-rules' | 'manual';

export interface RoomStatusSnapshot {
  progress: number; // 0..100
  status: RoomWorkflowStatus;
  activitySummary: string;
  completedTasks: string[];
  remainingTasks: string[];
  notes: string;
}

export interface StartupMilestone {
  id: string;
  title: string;
  departmentId: DepartmentId;
  completed: boolean;
  updatedAt?: string;
}

export interface ProgressEvaluationInput {
  startupName: string;
  sector?: string;
  rawUpdateText: string;
  roomNotes?: Partial<Record<DepartmentId, string>>;
  checklistItems?: Array<{
    title: string;
    completed: boolean;
    departmentId?: DepartmentId;
  }>;
}

export interface ProgressEvaluationResult {
  overallProgress: number; // 0..100
  stage: LifecycleStageId;
  status: StartupStatus;
  activeDepartmentId: DepartmentId;
  liveActivitySummary: string;
  rooms: Record<DepartmentId, RoomStatusSnapshot>;
  blockers: string[];
  reasoningSummary: string;
  source: Exclude<EvaluationSource, 'manual'>;
  evaluatedAt: string;
}

export interface ProductModuleSpec {
  title: string;
  tag: string;
  summary: string;
}

export interface BuiltStartupRecord {
  id: string;
  kind: VentureKind;
  status: StartupStatus;
  theme: StartupTheme;
  name: string;
  sector: string;
  tagline: string;
  pitch: string;
  completedAtLabel: string;
  stage: LifecycleStageId;
  progress: number; // 0..100
  activeDepartmentId: DepartmentId;
  liveActivitySummary?: string;
  roomStates?: Record<DepartmentId, RoomStatusSnapshot>;
  blockers?: string[];
  milestones?: StartupMilestone[];
  lastUpdatedAt?: string;
  lastEvaluationSource?: EvaluationSource;
  rawUpdateLog?: string;
  websiteUrl?: string;
  displayDomain?: string;
  ctaLabel?: string;
  coreModules?: ProductModuleSpec[];
  entrySteps?: string[];
  editorialHighlights?: Array<{ label: string; value: string }>;
  palette: string[];
  architectureStack: string[];
  wireframeTitle: string;
  adHeadline: string;
  metrics: {
    activeUsers: number;
    monthlyRevenue: number;
    valuation: number;
    campaignCtr: number;
    testsPassing: number;
    testsTotal: number;
    npsScore: number;
  };
  businessModel: {
    revenueStream: string;
    pricingTiers: Array<{ name: string; price: string; detail: string }>;
    ltvCacRatio: string;
    grossMargin: string;
  };
  targetMarket: {
    tam: string;
    primaryBuyer: string;
    gtmMotion: string;
  };
  pitchDeck: {
    problem: string;
    solution: string;
    traction: string;
    moat: string;
  };
  departmentTimeline: DepartmentBuildEntry[];
  interactiveActions: Array<{
    id: string;
    label: string;
    resultText: string;
    metricDeltaUsers: number;
    metricDeltaMrr: number;
  }>;
}

export interface VantageStoreExport {
  schemaVersion: number;
  exportedAt: string;
  startups: BuiltStartupRecord[];
}

export type InspectionSelection =
  | { kind: 'department'; id: DepartmentId }
  | { kind: 'employee'; id: string };

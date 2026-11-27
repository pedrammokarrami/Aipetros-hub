import { DEPARTMENTS, EMPLOYEES } from './presets';
import {
  assignRoomStatuses,
  buildDefaultRoomStates,
  buildMilestonesFromRoomStates,
  DEPARTMENT_ORDER,
} from './progressEvaluator';
import type {
  BuiltStartupRecord,
  DepartmentBuildEntry,
  DepartmentId,
  LifecycleStageId,
  RoomStatusSnapshot,
  SimulationState,
  StartupStatus,
  StartupTheme,
  VantageStoreExport,
} from './types';

const STORAGE_KEY = 'vantage_foundry_store_v6';
const LEGACY_STORAGE_KEY = 'vantage_foundry_hub_v5';
const STORE_SCHEMA_VERSION = 6;

export function inferStartupTheme(input: {
  name?: string;
  sector?: string;
  tagline?: string;
}): StartupTheme {
  const haystack = `${input.name ?? ''} ${input.sector ?? ''} ${input.tagline ?? ''}`.toLowerCase();
  if (/\b(game|gaming|esport|arena|player|quest|arcade|vr|spatial world)\b/.test(haystack)) {
    return 'gaming';
  }
  if (/\b(music|audio|sound|lounge|beat|podcast|radio|synth|dj|track|song)\b/.test(haystack)) {
    return 'music';
  }
  if (/\b(video|cinema|film|movie|stream|theater|tv|broadcast|reel|studio)\b/.test(haystack)) {
    return 'video';
  }
  if (/\b(ai|cloud|robot|space|orbital|quantum|bio|fintech|data|neural|os|agent|tech)\b/.test(haystack)) {
    return 'ai-tech';
  }
  return 'custom';
}

export function buildDepartmentTimeline(
  ventureName: string,
  architectureStack: string[],
  wireframeTitle: string,
  adHeadline: string
): DepartmentBuildEntry[] {
  const artifacts: Record<string, { duration: string; summary: string; artifact: string }> = {
    executive: {
      duration: 'Phase 01 · Strategy',
      summary: `Locked product scope, positioning, and 5-stage roadmap for ${ventureName}.`,
      artifact: 'Product Thesis & Operating Plan',
    },
    engineering: {
      duration: 'Phase 02 · Core Build',
      summary: `Built ${architectureStack[0]} and ${architectureStack[1]} with integrated system validation.`,
      artifact: `${architectureStack[0]} + ${architectureStack[2]}`,
    },
    design: {
      duration: 'Phase 03 · Product UI',
      summary: `Crafted ${wireframeTitle}, responsive interface components, and user entry flows.`,
      artifact: `${wireframeTitle} Design System`,
    },
    marketing: {
      duration: 'Phase 04 · Go-To-Market',
      summary: `Prepared launch positioning ("${adHeadline}") and audience onboarding channels.`,
      artifact: 'Launch Messaging & Onboarding Funnel',
    },
    qa: {
      duration: 'Phase 05 · Release Gate',
      summary: `Verified automated reliability, cross-device responsiveness, and deployment checks.`,
      artifact: 'Release Readiness Verification',
    },
  };

  return DEPARTMENTS.map((dept) => {
    const lead = EMPLOYEES.find((e) => e.departmentId === dept.id);
    const meta = artifacts[dept.id];
    return {
      departmentId: dept.id,
      departmentName: dept.name,
      leadName: lead ? lead.name : 'Department Lead',
      durationLabel: meta.duration,
      deliverableSummary: meta.summary,
      keyArtifact: meta.artifact,
      accentHex: dept.accentHex,
    };
  });
}

export const AIGAMERIA_VENTURE: BuiltStartupRecord = {
  id: 'venture-aigameria',
  kind: 'live-product',
  status: 'in-build',
  theme: 'gaming',
  name: 'AIGameria',
  sector: 'AI Gaming Ecosystem',
  tagline: 'AI gaming identity, coaching, and spatial gaming ecosystem.',
  pitch:
    'AIGameria unifies player AI gaming identity, adaptive real-time coaching, and spatial interactive gaming worlds directly in the browser.',
  completedAtLabel: 'In Build',
  stage: 'build',
  progress: 58,
  activeDepartmentId: 'engineering',
  liveActivitySummary: 'Dev: Building real-time AI coaching loop and spatial lobby matchmaking sync.',
  roomStates: {
    executive: {
      progress: 100,
      status: 'done',
      activitySummary: 'Core gaming identity thesis, coaching scope, and Q4 roadmap locked.',
      completedTasks: [
        'Locked AI gaming identity & coaching product thesis',
        'Defined 5-stage rollout roadmap for aigameria.com',
      ],
      remainingTasks: [],
      notes: 'All strategic milestones aligned with direct web-first entry.',
    },
    engineering: {
      progress: 64,
      status: 'active',
      activitySummary: 'Building real-time AI coaching loop and spatial lobby matchmaking sync.',
      completedTasks: [
        'Shipped cross-session AI gaming identity graph API',
        'Deployed live web entry shell at aigameria.com',
      ],
      remainingTasks: [
        'Reduce real-time AI coaching feedback latency under 180ms',
        'Finalize multiplayer spatial world lobby sync',
      ],
      notes: 'Primary engineering sprint active in Dev Room.',
    },
    design: {
      progress: 82,
      status: 'in-progress',
      activitySummary: 'Polishing Spatial Hub UI, HUD overlays, and responsive mobile controls.',
      completedTasks: [
        'Created cyber-tactical obsidian design tokens',
        'Designed player profile and coaching telemetry cards',
      ],
      remainingTasks: ['Finalize mobile touch layout for live coaching drills'],
      notes: 'Consistent VisionOS glass readability across dark spatial views.',
    },
    marketing: {
      progress: 34,
      status: 'in-progress',
      activitySummary: 'Preparing creator spotlight previews and waitlist onboarding flow.',
      completedTasks: ['Published direct entry portal at aigameria.com'],
      remainingTasks: [
        'Launch competitive player showcase clips',
        'Open early-access creator community waitlist',
      ],
      notes: 'Full growth push begins once Dev coaching loop hits beta.',
    },
    qa: {
      progress: 38,
      status: 'in-progress',
      activitySummary: '34/48 automated checks passing across identity API and responsive HUD.',
      completedTasks: ['Verified identity graph auth & cross-browser load'],
      remainingTasks: [
        'Run WebGL spatial lobby stress test',
        'Complete pre-release latency & failover audit',
      ],
      notes: 'Automated check suite tracking alongside Dev sprint.',
    },
  },
  blockers: ['Finalizing low-latency edge relay routing for 100-player spatial lobby testing.'],
  lastUpdatedAt: '2026-11-27T04:00:00.000Z',
  lastEvaluationSource: 'manual',
  websiteUrl: 'https://aigameria.com',
  displayDomain: 'aigameria.com',
  ctaLabel: 'Visit Live Site',
  coreModules: [
    {
      title: 'AI Gaming Identity',
      tag: 'Player Profile',
      summary:
        'Cross-game player identity, skill graph, and persistent competitive reputation synced across sessions.',
    },
    {
      title: 'Real-Time AI Coaching',
      tag: 'Performance Loop',
      summary:
        'Contextual tactical feedback, replay breakdowns, and personalized drills tailored to live gameplay.',
    },
    {
      title: 'Spatial Gaming Ecosystem',
      tag: 'Interactive Worlds',
      summary:
        'Browser-accessible spatial lobbies and AI-native worlds engineered for instant entry and multiplayer presence.',
    },
    {
      title: 'Web-First Runtime',
      tag: 'Direct Web Entry',
      summary:
        'Zero-install browser runtime built for smooth cross-device sessions at aigameria.com.',
    },
  ],
  entrySteps: [
    'Open aigameria.com directly in your browser',
    'Claim your AI gaming identity and connect gameplay goals',
    'Enter spatial worlds and live coaching sessions with zero installs',
  ],
  editorialHighlights: [
    { label: 'Website', value: 'aigameria.com' },
    { label: 'Status', value: 'In Build' },
    { label: 'Active Department', value: 'Dev (Engineering)' },
    { label: 'Category', value: 'AI Gaming Identity, Coaching & Spatial Worlds' },
  ],
  palette: ['#d97706', '#38bdf8', '#1c212b', '#f8fafc'],
  architectureStack: [
    'Gaming Identity Graph',
    'AI Coaching Engine',
    'Spatial World Runtime',
    'Low-Latency Web Edge',
  ],
  wireframeTitle: 'AIGameria Spatial Hub UI',
  adHeadline: 'AIGameria — AI gaming identity, coaching, and spatial worlds on the web.',
  metrics: {
    activeUsers: 0,
    monthlyRevenue: 0,
    valuation: 0,
    campaignCtr: 0,
    testsPassing: 34,
    testsTotal: 48,
    npsScore: 0,
  },
  businessModel: {
    revenueStream: 'AI gaming ecosystem platform',
    pricingTiers: [],
    ltvCacRatio: '',
    grossMargin: '',
  },
  targetMarket: {
    tam: 'Global web & competitive AI-native gaming audience',
    primaryBuyer: 'Gamers, competitive players & spatial world communities',
    gtmMotion: 'Direct web access at aigameria.com',
  },
  pitchDeck: {
    problem:
      'Players juggle fragmented profiles, static guides, and heavy downloads across disconnected gaming platforms.',
    solution:
      'AIGameria brings AI gaming identity, adaptive coaching, and spatial worlds together in one web ecosystem.',
    traction: 'Active in Dev Room while publicly accessible at https://aigameria.com.',
    moat: 'Unified player identity graph paired with real-time spatial AI coaching.',
  },
  departmentTimeline: buildDepartmentTimeline(
    'AIGameria',
    ['Gaming Identity Graph', 'AI Coaching Engine', 'Spatial World Runtime', 'Low-Latency Web Edge'],
    'AIGameria Spatial Hub UI',
    'AIGameria — AI gaming identity, coaching, and spatial worlds on the web.'
  ),
  interactiveActions: [
    {
      id: 'identity',
      label: 'Preview Identity Graph',
      resultText: 'Synced AI gaming identity profile and skill telemetry across active arenas.',
      metricDeltaUsers: 0,
      metricDeltaMrr: 0,
    },
    {
      id: 'coaching',
      label: 'Run Coaching Check',
      resultText: 'Generated real-time positioning & timing review inside Dev Room sandbox.',
      metricDeltaUsers: 0,
      metricDeltaMrr: 0,
    },
  ],
};

export const AI_PETROS_MUSIC_VENTURE: BuiltStartupRecord = {
  id: 'venture-ai-petros-music',
  kind: 'live-product',
  status: 'built-live',
  theme: 'music',
  name: 'AI Petros Music',
  sector: 'AI Music & Virtual Lounge',
  tagline: 'Serverless AI music streaming and virtual lounge platform.',
  pitch:
    'AI Petros Music delivers continuous serverless AI music streaming paired with shared virtual listening lounges—built for effortless discovery, ambient sessions, and live audience hangouts.',
  completedAtLabel: 'Built / Live',
  stage: 'growth',
  progress: 76,
  activeDepartmentId: 'marketing',
  liveActivitySummary: 'Growth: Expanding curated AI lounge drops and listener community distribution.',
  roomStates: {
    executive: {
      progress: 100,
      status: 'done',
      activitySummary: 'Serverless AI music streaming and virtual lounge architecture locked.',
      completedTasks: [
        'Defined serverless audio & social lounge product strategy',
        'Approved zero-install browser playback roadmap',
      ],
      remainingTasks: [],
      notes: 'Core product thesis shipped live.',
    },
    engineering: {
      progress: 96,
      status: 'done',
      activitySummary: 'Serverless edge audio streaming and real-time lounge sync running live.',
      completedTasks: [
        'Built zero-cold-start serverless edge audio delivery',
        'Shipped synchronized virtual listening lounge engine',
      ],
      remainingTasks: ['Add adaptive spatial EQ preset sharing'],
      notes: 'Running reliably on serverless global CDN.',
    },
    design: {
      progress: 95,
      status: 'done',
      activitySummary: 'Nocturnal club/lounge web player and visualizer cards shipped.',
      completedTasks: [
        'Designed dark obsidian lounge player & frequency visualizer',
        'Verified mobile & desktop continuous playback layout',
      ],
      remainingTasks: [],
      notes: 'Clean low-glare interface tailored for extended listening sessions.',
    },
    marketing: {
      progress: 76,
      status: 'active',
      activitySummary: 'Scaling curated AI lounge drops and direct shareable room links.',
      completedTasks: [
        'Published live showcase & adaptive mood channels',
        'Launched shareable virtual lounge invite links',
      ],
      remainingTasks: [
        'Host weekly nocturnal creator lounge sessions',
        'Expand SEO discovery pages by mood & genre',
      ],
      notes: 'Primary active focus while platform operates live.',
    },
    qa: {
      progress: 96,
      status: 'done',
      activitySummary: '48/48 release checks passing across desktop and mobile browsers.',
      completedTasks: [
        'Verified uninterrupted cross-device audio handoff',
        'Passed global edge streaming latency checks',
      ],
      remainingTasks: [],
      notes: 'Zero critical issues open.',
    },
  },
  blockers: [],
  lastUpdatedAt: '2026-11-27T04:00:00.000Z',
  lastEvaluationSource: 'manual',
  displayDomain: 'Built / Live Showcase',
  ctaLabel: 'Visit Live Site',
  coreModules: [
    {
      title: 'Serverless Audio Streaming',
      tag: 'Edge Delivery',
      summary:
        'Instant-start adaptive audio streams served from global serverless edge infrastructure with zero cold-start stutter.',
    },
    {
      title: 'Virtual Listening Lounges',
      tag: 'Social Presence',
      summary:
        'Synchronized ambient rooms where listeners tune into curated AI-generated soundscapes together in real time.',
    },
    {
      title: 'Adaptive Mood Channels',
      tag: 'AI Curation',
      summary:
        'Dynamic genre and focus stations that evolve smoothly across deep work, late-night lounge, and live sets.',
    },
    {
      title: 'Zero-Friction Web Player',
      tag: 'Cross-Device',
      summary:
        'Lightweight browser player designed for continuous playback across desktop and mobile without app installs.',
    },
  ],
  entrySteps: [
    'Open the AI Petros Music live streaming lounge in any modern browser',
    'Choose a curated AI music channel or enter a synchronized virtual lounge',
    'Stream seamlessly with adaptive serverless audio delivery',
  ],
  editorialHighlights: [
    { label: 'Status', value: 'Built / Live' },
    { label: 'Active Department', value: 'Growth (Marketing & Distribution)' },
    { label: 'Architecture', value: 'Serverless Edge Audio + Virtual Lounges' },
    { label: 'Category', value: 'AI Music Streaming & Social Listening' },
  ],
  palette: ['#10b981', '#38bdf8', '#141923', '#f8fafc'],
  architectureStack: [
    'Serverless Audio Edge',
    'AI Soundscape Engine',
    'Virtual Lounge Sync',
    'Global CDN Stream',
  ],
  wireframeTitle: 'AI Petros Music Virtual Lounge',
  adHeadline: 'Stream serverless AI music in shared virtual lounges—built and live.',
  metrics: {
    activeUsers: 0,
    monthlyRevenue: 0,
    valuation: 0,
    campaignCtr: 0,
    testsPassing: 48,
    testsTotal: 48,
    npsScore: 0,
  },
  businessModel: {
    revenueStream: 'Serverless AI music streaming & lounge platform',
    pricingTiers: [],
    ltvCacRatio: '',
    grossMargin: '',
  },
  targetMarket: {
    tam: 'Listeners, creators & focus communities',
    primaryBuyer: 'Music listeners & virtual lounge hosts',
    gtmMotion: 'Direct shareable lounge links & Growth Lab audience campaigns',
  },
  pitchDeck: {
    problem:
      'Traditional streaming apps isolate listeners inside static playlists with heavy infrastructure overhead.',
    solution:
      'AI Petros Music pairs serverless AI audio streaming with live virtual lounges built for shared discovery.',
    traction: 'Built and live—currently scaling audience distribution in Growth Lab.',
    moat: 'Zero-maintenance serverless streaming paired with real-time synchronized lounge rooms.',
  },
  departmentTimeline: buildDepartmentTimeline(
    'AI Petros Music',
    ['Serverless Audio Edge', 'AI Soundscape Engine', 'Virtual Lounge Sync', 'Global CDN Stream'],
    'AI Petros Music Virtual Lounge',
    'Stream serverless AI music in shared virtual lounges—built and live.'
  ),
  interactiveActions: [
    {
      id: 'lounge',
      label: 'Preview Virtual Lounge',
      resultText: 'Connected to Midnight Ambient serverless lounge stream (24ms edge handoff).',
      metricDeltaUsers: 0,
      metricDeltaMrr: 0,
    },
    {
      id: 'channel',
      label: 'Switch AI Channel',
      resultText: 'Tuned adaptive AI soundscape stream with synchronized room playback.',
      metricDeltaUsers: 0,
      metricDeltaMrr: 0,
    },
  ],
};

export const AI_PETROS_VIDEO_VENTURE: BuiltStartupRecord = {
  id: 'venture-ai-petros-video',
  kind: 'live-product',
  status: 'built-live',
  theme: 'video',
  name: 'AI Petros Video',
  sector: 'AI Cinema & Streaming',
  tagline: 'Serverless AI cinema and video streaming platform.',
  pitch:
    'AI Petros Video is a serverless AI cinema and video streaming platform engineered for instant browser playback, curated AI film catalogs, and scalable edge video delivery.',
  completedAtLabel: 'Built / Live',
  stage: 'growth',
  progress: 78,
  activeDepartmentId: 'marketing',
  liveActivitySummary: 'Growth: Running featured AI cinema premieres and viewer channel expansion.',
  roomStates: {
    executive: {
      progress: 100,
      status: 'done',
      activitySummary: 'Serverless AI cinema and widescreen catalog roadmap complete.',
      completedTasks: [
        'Finalized AI cinema distribution and catalog taxonomy',
        'Locked serverless HLS streaming requirements',
      ],
      remainingTasks: [],
      notes: 'Platform live and focused on audience scale.',
    },
    engineering: {
      progress: 98,
      status: 'done',
      activitySummary: 'Serverless adaptive video edge pipeline and film manifest API live.',
      completedTasks: [
        'Deployed serverless adaptive HLS video streaming',
        'Built zero-ops encoding and chapter manifest pipeline',
      ],
      remainingTasks: [],
      notes: 'Sub-second stream startup verified globally.',
    },
    design: {
      progress: 95,
      status: 'done',
      activitySummary: 'Noir theater-grade widescreen web player shipped across viewports.',
      completedTasks: [
        'Designed 2.39:1 theater player & dark-room catalog UI',
        'Verified mobile & tablet responsive screening controls',
      ],
      remainingTasks: [],
      notes: 'High-contrast cinema presentation.',
    },
    marketing: {
      progress: 78,
      status: 'active',
      activitySummary: 'Promoting featured AI film reels and independent filmmaker onboarding.',
      completedTasks: [
        'Launched AI cinema showcase and premiere reels',
        'Created shareable film chapter cards',
      ],
      remainingTasks: [
        'Onboard next wave of AI short-film creators',
        'Run weekly premiere highlight campaigns',
      ],
      notes: 'Primary active department driving viewer discovery.',
    },
    qa: {
      progress: 96,
      status: 'done',
      activitySummary: '48/48 streaming playback, chapter seek, and edge CDN checks passing.',
      completedTasks: [
        'Validated 4K adaptive bitrate fallback under throttling',
        'Verified cross-device fullscreen & keyboard controls',
      ],
      remainingTasks: [],
      notes: 'Production release verified.',
    },
  },
  blockers: [],
  lastUpdatedAt: '2026-11-27T04:00:00.000Z',
  lastEvaluationSource: 'manual',
  displayDomain: 'Built / Live Showcase',
  ctaLabel: 'Visit Live Site',
  coreModules: [
    {
      title: 'Serverless Cinema Delivery',
      tag: 'Adaptive HLS/Edge',
      summary:
        'High-bitrate adaptive video delivery running on serverless edge distribution with fast start times.',
    },
    {
      title: 'AI Film & Shorts Catalog',
      tag: 'Curated Cinema',
      summary:
        'Organized showcase of AI-generated cinema, episodic shorts, and visual stories built for widescreen viewing.',
    },
    {
      title: 'Theater-Grade Web Player',
      tag: 'Cinema Experience',
      summary:
        'Clean dark-room viewing interface with chapter navigation and seamless desktop-to-mobile responsiveness.',
    },
    {
      title: 'Zero-Ops Media Pipeline',
      tag: 'Serverless Scale',
      summary:
        'Automated encoding, thumbnail manifests, and global caching that scale cleanly with viewer demand.',
    },
  ],
  entrySteps: [
    'Launch AI Petros Video directly from the browser showcase',
    'Browse featured AI cinema releases and curated visual collections',
    'Stream instantly with adaptive serverless theater playback',
  ],
  editorialHighlights: [
    { label: 'Status', value: 'Built / Live' },
    { label: 'Active Department', value: 'Growth (Audience & Distribution)' },
    { label: 'Architecture', value: 'Serverless Adaptive Video Edge' },
    { label: 'Category', value: 'AI Cinema & On-Demand Video Streaming' },
  ],
  palette: ['#8b5cf6', '#f59e0b', '#111520', '#f8fafc'],
  architectureStack: [
    'Serverless Video Edge',
    'Adaptive Cinema Player',
    'AI Film Manifest API',
    'Global Media CDN',
  ],
  wireframeTitle: 'AI Petros Video Cinema Stage',
  adHeadline: 'Watch AI cinema on demand—serverless video streaming, built and live.',
  metrics: {
    activeUsers: 0,
    monthlyRevenue: 0,
    valuation: 0,
    campaignCtr: 0,
    testsPassing: 48,
    testsTotal: 48,
    npsScore: 0,
  },
  businessModel: {
    revenueStream: 'Serverless AI cinema & video streaming platform',
    pricingTiers: [],
    ltvCacRatio: '',
    grossMargin: '',
  },
  targetMarket: {
    tam: 'AI filmmakers, digital cinema fans & streaming viewers',
    primaryBuyer: 'Viewers & independent AI cinema creators',
    gtmMotion: 'Featured cinema premieres & Growth Lab viewer acquisition',
  },
  pitchDeck: {
    problem:
      'AI video creators lack a dedicated, theater-grade streaming destination built for effortless serverless playback.',
    solution:
      'AI Petros Video delivers a clean cinema-first streaming experience powered by serverless edge video delivery.',
    traction: 'Built and live—actively expanding viewer reach in Growth Lab.',
    moat: 'Purpose-built AI cinema curation combined with lightweight serverless video infrastructure.',
  },
  departmentTimeline: buildDepartmentTimeline(
    'AI Petros Video',
    ['Serverless Video Edge', 'Adaptive Cinema Player', 'AI Film Manifest API', 'Global Media CDN'],
    'AI Petros Video Cinema Stage',
    'Watch AI cinema on demand—serverless video streaming, built and live.'
  ),
  interactiveActions: [
    {
      id: 'premiere',
      label: 'Preview Cinema Stream',
      resultText: 'Loaded adaptive 4K HLS manifest via serverless edge media pipeline.',
      metricDeltaUsers: 0,
      metricDeltaMrr: 0,
    },
    {
      id: 'catalog',
      label: 'Inspect AI Film Reel',
      resultText: 'Validated curated AI cinema collections and instant chapter seek.',
      metricDeltaUsers: 0,
      metricDeltaMrr: 0,
    },
  ],
};

export const INITIAL_BUILT_STARTUPS: BuiltStartupRecord[] = [
  AIGAMERIA_VENTURE,
  AI_PETROS_MUSIC_VENTURE,
  AI_PETROS_VIDEO_VENTURE,
];

export interface NewStartupInput {
  name: string;
  tagline: string;
  sector?: string;
  websiteUrl?: string;
  theme?: StartupTheme;
}

export function normalizeWebsiteUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  // Block unsafe schemes explicitly (javascript:, data:, vbscript:, file:, etc.)
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return undefined;
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }
    return parsed.toString().replace(/\/$/, '') === parsed.origin
      ? parsed.origin
      : parsed.toString();
  } catch {
    return undefined;
  }
}

export function extractDomainLabel(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return url.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  }
}

export function normalizeStartupRecord(record: BuiltStartupRecord): BuiltStartupRecord {
  const safeWebsiteUrl = normalizeWebsiteUrl(record.websiteUrl);
  const displayDomain = safeWebsiteUrl
    ? extractDomainLabel(safeWebsiteUrl)
    : record.displayDomain;
  const theme: StartupTheme = record.theme ?? inferStartupTheme(record);
  const progress = Math.max(0, Math.min(100, Math.round(Number(record.progress) || 0)));
  const status: StartupStatus =
    record.status === 'built-live' || record.status === 'in-build'
      ? record.status
      : progress >= 95
        ? 'built-live'
        : 'in-build';
  const validDepts: DepartmentId[] = DEPARTMENT_ORDER;
  const activeDepartmentId: DepartmentId = validDepts.includes(record.activeDepartmentId)
    ? record.activeDepartmentId
    : 'executive';
  const validStages: LifecycleStageId[] = ['idea', 'plan', 'build', 'growth', 'launch'];
  const stage: LifecycleStageId = validStages.includes(record.stage) ? record.stage : 'idea';

  const hydratedRooms: Record<DepartmentId, RoomStatusSnapshot> = record.roomStates
    ? assignRoomStatuses(
        DEPARTMENT_ORDER.reduce((acc, deptId) => {
          const fallback = buildDefaultRoomStates({
            name: record.name,
            progress,
            stage,
            status,
            activeDepartmentId,
            architectureStack: record.architectureStack ?? ['Core API', 'Web Edge'],
            wireframeTitle: record.wireframeTitle ?? `${record.name} UI`,
            adHeadline: record.adHeadline ?? record.tagline,
          })[deptId];
          const incoming = record.roomStates?.[deptId];
          acc[deptId] = incoming
            ? {
                progress: Math.max(0, Math.min(100, Math.round(Number(incoming.progress) || 0))),
                status: incoming.status ?? fallback.status,
                activitySummary: incoming.activitySummary?.trim() || fallback.activitySummary,
                completedTasks: Array.isArray(incoming.completedTasks)
                  ? incoming.completedTasks.filter((t): t is string => typeof t === 'string')
                  : fallback.completedTasks,
                remainingTasks: Array.isArray(incoming.remainingTasks)
                  ? incoming.remainingTasks.filter((t): t is string => typeof t === 'string')
                  : fallback.remainingTasks,
                notes: typeof incoming.notes === 'string' ? incoming.notes : fallback.notes,
              }
            : fallback;
          return acc;
        }, {} as Record<DepartmentId, RoomStatusSnapshot>),
        activeDepartmentId
      )
    : buildDefaultRoomStates({
        name: record.name,
        progress,
        stage,
        status,
        activeDepartmentId,
        architectureStack: record.architectureStack ?? ['Core API', 'Web Edge'],
        wireframeTitle: record.wireframeTitle ?? `${record.name} UI`,
        adHeadline: record.adHeadline ?? record.tagline,
      });

  const milestones =
    Array.isArray(record.milestones) && record.milestones.length > 0
      ? record.milestones
      : buildMilestonesFromRoomStates(hydratedRooms);

  const activeRoom = hydratedRooms[activeDepartmentId];
  const activeDeptMeta = DEPARTMENTS.find((d) => d.id === activeDepartmentId) ?? DEPARTMENTS[0];
  const liveActivitySummary =
    record.liveActivitySummary?.trim() ||
    `${activeDeptMeta.shortName}: ${activeRoom.activitySummary}`;

  return {
    ...record,
    status,
    theme,
    stage,
    progress,
    activeDepartmentId,
    completedAtLabel: status === 'built-live' ? 'Built / Live' : 'In Build',
    websiteUrl: safeWebsiteUrl,
    displayDomain,
    roomStates: hydratedRooms,
    milestones,
    blockers: Array.isArray(record.blockers)
      ? record.blockers.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
      : [],
    liveActivitySummary,
    lastUpdatedAt: record.lastUpdatedAt ?? new Date().toISOString(),
    lastEvaluationSource: record.lastEvaluationSource ?? 'manual',
  };
}

export function createCustomStartupRecord(input: NewStartupInput): BuiltStartupRecord {
  const name = input.name.trim() || 'Untitled Venture';
  const tagline =
    input.tagline.trim() || `Autonomous platform building ${name.toLowerCase()} for modern teams.`;
  const sector = input.sector?.trim() || 'AI Software';
  const websiteUrl = normalizeWebsiteUrl(input.websiteUrl);
  const displayDomain = extractDomainLabel(websiteUrl);
  const resolvedTheme: StartupTheme = input.theme ?? inferStartupTheme({ name, sector, tagline });
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const firstWord = name.split(/\s+/)[0] || 'Core';
  const stack = [
    `${firstWord} Core API`,
    'Realtime Data Graph',
    'AI Workflow Engine',
    'Global Edge Delivery',
  ];
  const wireframeTitle = `${name} Workspace UI`;
  const adHeadline = tagline;

  const draft: BuiltStartupRecord = {
    id: `venture-${slug}-${Date.now().toString(36)}`,
    kind: websiteUrl ? 'live-product' : 'studio-concept',
    status: 'in-build',
    theme: resolvedTheme,
    name,
    sector,
    tagline,
    pitch: tagline,
    completedAtLabel: 'In Build',
    stage: 'idea',
    progress: 8,
    activeDepartmentId: 'executive',
    lastUpdatedAt: new Date().toISOString(),
    lastEvaluationSource: 'manual',
    blockers: [],
    websiteUrl,
    displayDomain,
    ctaLabel: 'Visit Live Site',
    palette: ['#d97706', '#38bdf8', '#1c212b', '#f8fafc'],
    architectureStack: stack,
    wireframeTitle,
    adHeadline,
    metrics: {
      activeUsers: websiteUrl ? 0 : 240,
      monthlyRevenue: 0,
      valuation: websiteUrl ? 0 : 480_000,
      campaignCtr: 2.8,
      testsPassing: 18,
      testsTotal: 48,
      npsScore: 72,
    },
    businessModel: {
      revenueStream: 'Self-serve product workspace + enterprise platform licensing',
      pricingTiers: [
        { name: 'Starter', price: '$99/mo', detail: 'Core product workflows & team access' },
        { name: 'Growth', price: '$490/mo', detail: 'Automated pipelines, analytics & SLA' },
        { name: 'Enterprise', price: 'Custom', detail: 'Dedicated deployment & security controls' },
      ],
      ltvCacRatio: '5.2x',
      grossMargin: '84%',
    },
    targetMarket: {
      tam: `Modern ${sector} Teams`,
      primaryBuyer: `Product & Operations Leaders in ${sector}`,
      gtmMotion: 'Product-led onboarding paired with direct web access',
    },
    pitchDeck: {
      problem: `Teams in ${sector.toLowerCase()} lose velocity across disconnected tools and manual workflows.`,
      solution: `${name} brings ${stack[0]} and ${stack[2]} together in a unified experience.`,
      traction: websiteUrl ? `Live web access at ${websiteUrl}.` : 'Active inside the 5-room studio build pipeline.',
      moat: `Tight product execution paired with rapid cross-functional iteration.`,
    },
    departmentTimeline: buildDepartmentTimeline(name, stack, wireframeTitle, adHeadline),
    interactiveActions: [
      {
        id: 'dispatch',
        label: 'Run Workflow Preview',
        resultText: `${stack[0]} executed sample workflow cleanly.`,
        metricDeltaUsers: 220,
        metricDeltaMrr: 1400,
      },
      {
        id: 'campaign',
        label: 'Preview Onboarding Flow',
        resultText: `Guided onboarding validated for ${name}.`,
        metricDeltaUsers: 480,
        metricDeltaMrr: 2600,
      },
    ],
  };

  return normalizeStartupRecord(draft);
}

export function createBuiltStartupFromSim(sim: SimulationState): BuiltStartupRecord {
  const mrr = Math.max(48_000, sim.metrics.monthlyRevenue);
  const users = Math.max(18_500, sim.metrics.activeUsers);
  const valuation = Math.max(6_800_000, sim.metrics.valuation);

  return {
    id: sim.runId,
    kind: 'studio-concept',
    status: sim.metrics.overallProgress >= 100 ? 'built-live' : 'in-build',
    theme: inferStartupTheme({
      name: sim.ventureName,
      sector: sim.ventureSector,
      tagline: sim.venturePitch,
    }),
    name: sim.ventureName,
    sector: sim.ventureSector,
    tagline: sim.adHeadline,
    pitch: sim.venturePitch,
    completedAtLabel: sim.metrics.overallProgress >= 100 ? 'Built / Live' : 'In Build',
    stage: sim.currentStage,
    progress: Math.round(sim.metrics.overallProgress),
    activeDepartmentId: sim.activeDepartmentId,
    palette: sim.palette,
    architectureStack: sim.architectureStack,
    wireframeTitle: sim.wireframeTitle,
    adHeadline: sim.adHeadline,
    metrics: {
      activeUsers: users,
      monthlyRevenue: mrr,
      valuation,
      campaignCtr: Math.max(4.2, sim.metrics.campaignCtr),
      testsPassing: sim.metrics.testsTotal,
      testsTotal: sim.metrics.testsTotal,
      npsScore: 74,
    },
    businessModel: {
      revenueStream: 'Usage-metered platform API + Enterprise seat subscriptions',
      pricingTiers: [
        { name: 'Starter', price: '$149/mo', detail: 'Self-serve workspace, core telemetry & API access' },
        { name: 'Growth', price: '$690/mo', detail: 'Autonomous workflows, team seats & priority SLA' },
        { name: 'Enterprise', price: 'Custom', detail: 'Dedicated clusters, SOC2 compliance & custom integrations' },
      ],
      ltvCacRatio: '5.4x',
      grossMargin: '84%',
    },
    targetMarket: {
      tam: '$42B Global Market',
      primaryBuyer: `VP Engineering & Operations Leaders in ${sim.ventureSector}`,
      gtmMotion: 'Product-led onboarding paired with technical enterprise outbound',
    },
    pitchDeck: {
      problem: `Legacy ${sim.ventureSector.toLowerCase()} teams rely on fragmented manual tooling that slows execution and introduces costly operational blind spots.`,
      solution: `${sim.ventureName} unifies ${sim.architectureStack[0]} and ${sim.architectureStack[1]} into one autonomous real-time control plane.`,
      traction: `Studio simulation concept validated across all 5 foundry departments.`,
      moat: `Closed-loop architecture, low-latency inference pipeline, and resilient edge deployment.`,
    },
    departmentTimeline: buildDepartmentTimeline(
      sim.ventureName,
      sim.architectureStack,
      sim.wireframeTitle,
      sim.adHeadline
    ),
    interactiveActions: [
      {
        id: 'dispatch',
        label: 'Run Workflow Preview',
        resultText: `${sim.architectureStack[0]} executed sample batch cleanly across verification checks.`,
        metricDeltaUsers: 420,
        metricDeltaMrr: 2800,
      },
      {
        id: 'campaign',
        label: 'Preview Onboarding Flow',
        resultText: `Landing flow validated with clear product positioning and guided workspace setup.`,
        metricDeltaUsers: 1150,
        metricDeltaMrr: 6400,
      },
      {
        id: 'scale',
        label: 'Inspect Deployment Topology',
        resultText: `Multi-region architecture mapped via ${sim.architectureStack[3] ?? 'Edge Gateway'}.`,
        metricDeltaUsers: 680,
        metricDeltaMrr: 4900,
      },
    ],
  };
}

export function ensureFeaturedLiveVentures(gallery: BuiltStartupRecord[]): BuiltStartupRecord[] {
  const coreIds = new Set(INITIAL_BUILT_STARTUPS.map((v) => v.id));
  const coreNames = new Set(INITIAL_BUILT_STARTUPS.map((v) => v.name.toLowerCase()));

  const restoredCore = INITIAL_BUILT_STARTUPS.map((base) => {
    const existing = gallery.find(
      (item) => item.id === base.id || item.name.toLowerCase() === base.name.toLowerCase()
    );
    if (!existing) return normalizeStartupRecord(base);
    return normalizeStartupRecord({
      ...base,
      ...existing,
      theme: existing.theme ?? base.theme,
      roomStates: existing.roomStates ?? base.roomStates,
      blockers: existing.blockers ?? base.blockers,
      liveActivitySummary: existing.liveActivitySummary ?? base.liveActivitySummary,
    });
  });

  const customAdded = gallery
    .filter((item) => !coreIds.has(item.id) && !coreNames.has(item.name.toLowerCase()))
    .map((item) => normalizeStartupRecord(item));

  return [...restoredCore, ...customAdded];
}

export function syncStartupFromSim(
  gallery: BuiltStartupRecord[],
  startupId: string,
  sim: SimulationState
): BuiltStartupRecord[] {
  const nowIso = new Date().toISOString();
  return gallery.map((item) => {
    if (item.id !== startupId) return item;

    const existingRooms = item.roomStates ?? buildDefaultRoomStates(item);
    const updatedRooms = assignRoomStatuses(
      DEPARTMENT_ORDER.reduce((acc, deptId) => {
        const prevRoom = existingRooms[deptId];
        const simPct = Math.round(sim.departmentProgress[deptId]);
        acc[deptId] = {
          ...prevRoom,
          progress:
            item.status === 'built-live'
              ? prevRoom.progress
              : Math.max(prevRoom.progress, simPct),
        };
        return acc;
      }, {} as Record<DepartmentId, RoomStatusSnapshot>),
      sim.activeDepartmentId
    );

    if (item.kind === 'live-product') {
      // Preserve authentic real-product presentation (zero fake revenue/valuation overrides)
      const isStillBuilding = item.status === 'in-build';
      const nextProgress = isStillBuilding ? Math.round(sim.metrics.overallProgress) : item.progress;
      return {
        ...item,
        stage: isStillBuilding ? sim.currentStage : item.stage,
        progress: nextProgress,
        activeDepartmentId: sim.activeDepartmentId,
        roomStates: updatedRooms,
        lastUpdatedAt: nowIso,
      };
    }
    const nextPct = Math.round(sim.metrics.overallProgress);
    const isNowLive = nextPct >= 100;
    return {
      ...item,
      status: isNowLive ? 'built-live' : 'in-build',
      completedAtLabel: isNowLive ? 'Built / Live' : 'In Build',
      stage: sim.currentStage,
      progress: nextPct,
      activeDepartmentId: sim.activeDepartmentId,
      roomStates: updatedRooms,
      lastUpdatedAt: nowIso,
      metrics: {
        ...item.metrics,
        activeUsers: sim.metrics.activeUsers,
        monthlyRevenue: sim.metrics.monthlyRevenue,
        valuation: sim.metrics.valuation,
        campaignCtr: sim.metrics.campaignCtr,
        testsPassing: sim.metrics.testsPassing,
        testsTotal: sim.metrics.testsTotal,
      },
    };
  });
}

export function archiveCompletedStartup(
  gallery: BuiltStartupRecord[],
  record: BuiltStartupRecord
): BuiltStartupRecord[] {
  const normalized = normalizeStartupRecord(record);
  const withoutDup = gallery.filter(
    (item) => item.id !== normalized.id && item.name.toLowerCase() !== normalized.name.toLowerCase()
  );
  const coreIds = new Set(INITIAL_BUILT_STARTUPS.map((v) => v.id));
  const coreProjects = withoutDup.filter((item) => coreIds.has(item.id));
  const customProjects = withoutDup.filter((item) => !coreIds.has(item.id));
  return [...coreProjects, normalized, ...customProjects];
}

export function updateStartupRecord(
  gallery: BuiltStartupRecord[],
  startupId: string,
  updater: (current: BuiltStartupRecord) => BuiltStartupRecord
): BuiltStartupRecord[] {
  return gallery.map((item) =>
    item.id === startupId
      ? normalizeStartupRecord({
          ...updater(item),
          lastUpdatedAt: new Date().toISOString(),
        })
      : item
  );
}

export function deleteStartupRecord(
  gallery: BuiltStartupRecord[],
  startupId: string
): BuiltStartupRecord[] {
  return gallery.filter((item) => item.id !== startupId);
}

export function resetDefaultStartups(): BuiltStartupRecord[] {
  return INITIAL_BUILT_STARTUPS.map((item) => normalizeStartupRecord(item));
}

export function exportStartupsJson(startups: BuiltStartupRecord[]): string {
  const payload: VantageStoreExport = {
    schemaVersion: STORE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    startups: startups.map((item) => normalizeStartupRecord(item)),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedStartupsJson(rawJson: string): {
  ok: true;
  startups: BuiltStartupRecord[];
} | {
  ok: false;
  error: string;
} {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste or upload a valid JSON payload first.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please verify brackets and quotes.' };
  }

  const rawArray = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { startups?: unknown }).startups)
      ? (parsed as { startups: unknown[] }).startups
      : null;

  if (!rawArray || rawArray.length === 0) {
    return {
      ok: false,
      error: 'JSON must be a non-empty startup array or an object with a "startups" array.',
    };
  }

  const normalized: BuiltStartupRecord[] = [];
  for (let i = 0; i < rawArray.length; i++) {
    const entry = rawArray[i];
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: `Entry #${i + 1} is not a valid startup object.` };
    }
    const obj = entry as Partial<BuiltStartupRecord>;
    if (typeof obj.name !== 'string' || !obj.name.trim()) {
      return { ok: false, error: `Entry #${i + 1} is missing a required "name" string.` };
    }
    const base = createCustomStartupRecord({
      name: obj.name,
      tagline: typeof obj.tagline === 'string' ? obj.tagline : '',
      sector: typeof obj.sector === 'string' ? obj.sector : undefined,
      websiteUrl: typeof obj.websiteUrl === 'string' ? obj.websiteUrl : undefined,
      theme: obj.theme,
    });
    normalized.push(
      normalizeStartupRecord({
        ...base,
        ...obj,
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : base.id,
        name: obj.name.trim(),
        tagline:
          typeof obj.tagline === 'string' && obj.tagline.trim() ? obj.tagline.trim() : base.tagline,
        pitch:
          typeof obj.pitch === 'string' && obj.pitch.trim() ? obj.pitch.trim() : base.pitch,
        sector:
          typeof obj.sector === 'string' && obj.sector.trim() ? obj.sector.trim() : base.sector,
        metrics: {
          ...base.metrics,
          ...(obj.metrics && typeof obj.metrics === 'object' ? obj.metrics : {}),
        },
        businessModel: {
          ...base.businessModel,
          ...(obj.businessModel && typeof obj.businessModel === 'object' ? obj.businessModel : {}),
        },
        targetMarket: {
          ...base.targetMarket,
          ...(obj.targetMarket && typeof obj.targetMarket === 'object' ? obj.targetMarket : {}),
        },
        pitchDeck: {
          ...base.pitchDeck,
          ...(obj.pitchDeck && typeof obj.pitchDeck === 'object' ? obj.pitchDeck : {}),
        },
      })
    );
  }

  return { ok: true, startups: normalized.slice(0, 32) };
}

export function mergeImportedStartups(
  existing: BuiltStartupRecord[],
  imported: BuiltStartupRecord[]
): BuiltStartupRecord[] {
  const byId = new Map<string, BuiltStartupRecord>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const incoming of imported) {
    const matchByName = Array.from(byId.values()).find(
      (x) => x.name.toLowerCase() === incoming.name.toLowerCase()
    );
    if (matchByName && matchByName.id !== incoming.id) {
      byId.delete(matchByName.id);
    }
    byId.set(incoming.id, normalizeStartupRecord(incoming));
  }
  return Array.from(byId.values()).slice(0, 32);
}

export function loadBuiltStartups(): BuiltStartupRecord[] {
  try {
    if (typeof window === 'undefined') {
      return resetDefaultStartups();
    }
    const rawV6 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV6) {
      const parsed = JSON.parse(rawV6) as { startups?: BuiltStartupRecord[] } | BuiltStartupRecord[];
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.startups)
          ? parsed.startups
          : null;
      if (list) {
        return list.map((item) => normalizeStartupRecord(item));
      }
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw) as BuiltStartupRecord[];
      if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
        return ensureFeaturedLiveVentures(parsedLegacy);
      }
    }

    return resetDefaultStartups();
  } catch {
    return resetDefaultStartups();
  }
}

export function saveBuiltStartups(items: BuiltStartupRecord[]): void {
  try {
    if (typeof window === 'undefined') return;
    const payload: VantageStoreExport = {
      schemaVersion: STORE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      startups: items.slice(0, 32),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

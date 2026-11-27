import * as THREE from 'three';
import { LIFECYCLE_STAGES } from '../sim/presets';
import type { LifecycleStageId } from '../sim/types';

export interface AnimatedScreenHandle {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
}

export interface OfficeTextureSet {
  floorSlateAlbedo: THREE.CanvasTexture;
  floorSlateBump: THREE.CanvasTexture;
  floorWoodAlbedo: THREE.CanvasTexture;
  floorWoodBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  codeScreen: AnimatedScreenHandle;
  designScreen: AnimatedScreenHandle;
  marketingScreen: AnimatedScreenHandle;
  qaScreen: AnimatedScreenHandle;
  kanbanScreen: AnimatedScreenHandle;
  roomPlates: Record<string, THREE.CanvasTexture>;
  updateAnimatedScreens: (
    timeSec: number,
    stage: LifecycleStageId,
    ventureName: string,
    marketingActive: boolean,
    testsRatio: number
  ) => void;
  dispose: () => void;
}

function makeCanvasTexture(
  w: number,
  h: number,
  anisotropy: number,
  repeat?: [number, number]
): AnimatedScreenHandle {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, anisotropy);
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  return { canvas, ctx, texture };
}

/**
 * Natural honed matte dark slate architectural floor tiles (zero neon dots or sci-fi grids).
 */
function createSlateFloorTextures(anisotropy: number) {
  const size = 512;
  const { ctx, texture: floorSlateAlbedo } = makeCanvasTexture(size, size, anisotropy, [10, 7]);

  ctx.fillStyle = '#252930';
  ctx.fillRect(0, 0, size, size);

  const step = size / 4;
  const tileTones = ['#2a2f37', '#262b33', '#2d323b', '#242930'];
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const base = tileTones[(gx * 3 + gy * 5) % tileTones.length];
      const grad = ctx.createLinearGradient(gx * step, gy * step, (gx + 1) * step, (gy + 1) * step);
      grad.addColorStop(0, base);
      grad.addColorStop(1, '#23272e');
      ctx.fillStyle = grad;
      ctx.fillRect(gx * step + 1.5, gy * step + 1.5, step - 3, step - 3);

      // Subtle mineral stone variation flecks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
      for (let k = 0; k < 6; k++) {
        const fx = gx * step + ((gx * 31 + k * 23) % (step - 16)) + 6;
        const fy = gy * step + ((gy * 43 + k * 19) % (step - 16)) + 6;
        ctx.fillRect(fx, fy, 12, 5);
      }
    }
  }

  // Soft matte architectural mortar seams
  ctx.strokeStyle = '#1b1f25';
  ctx.lineWidth = 2.2;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  floorSlateAlbedo.needsUpdate = true;

  // Matching linear bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#404040';
  bCtx.lineWidth = 2.5;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    bCtx.beginPath();
    bCtx.moveTo(p, 0);
    bCtx.lineTo(p, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, p);
    bCtx.lineTo(size, p);
    bCtx.stroke();
  }
  const floorSlateBump = new THREE.CanvasTexture(bumpCanvas);
  floorSlateBump.wrapS = THREE.RepeatWrapping;
  floorSlateBump.wrapT = THREE.RepeatWrapping;
  floorSlateBump.repeat.set(10, 7);
  floorSlateBump.needsUpdate = true;

  return { floorSlateAlbedo, floorSlateBump };
}

/**
 * Warm architectural smoked-walnut / oak wide-plank hardwood flooring.
 */
function createWoodFloorTextures(anisotropy: number) {
  const size = 512;
  const { ctx, texture: floorWoodAlbedo } = makeCanvasTexture(size, size, anisotropy, [4, 4]);

  ctx.fillStyle = '#4f3a2a';
  ctx.fillRect(0, 0, size, size);

  const plankH = size / 8;
  const plankColors = ['#5c4331', '#533c2b', '#634936', '#4d3728', '#594130'];

  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 3) * 140;
    for (let seg = -1; seg < 3; seg++) {
      const x = seg * 256 + offset;
      const col = plankColors[(row * 2 + seg + 6) % plankColors.length];
      ctx.fillStyle = col;
      ctx.fillRect(x, y + 1, 254, plankH - 2);

      // Subtle wood grain fibers
      ctx.strokeStyle = 'rgba(30, 18, 10, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 5; g++) {
        const gy = y + 8 + g * 11;
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(x + 80, gy + (g % 2 ? 3 : -3), x + 170, gy - 2, x + 252, gy + 1);
        ctx.stroke();
      }
    }

    // Horizontal plank seam
    ctx.fillStyle = '#332419';
    ctx.fillRect(0, y, size, 1.5);
  }
  floorWoodAlbedo.needsUpdate = true;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#4a4a4a';
  for (let row = 0; row < 8; row++) {
    bCtx.fillRect(0, row * plankH, size, 2);
  }
  const floorWoodBump = new THREE.CanvasTexture(bumpCanvas);
  floorWoodBump.wrapS = THREE.RepeatWrapping;
  floorWoodBump.wrapT = THREE.RepeatWrapping;
  floorWoodBump.repeat.set(4, 4);
  floorWoodBump.needsUpdate = true;

  return { floorWoodAlbedo, floorWoodBump };
}

function createContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const { ctx, texture } = makeCanvasTexture(128, 128, anisotropy);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 12, 16, 0.56)');
  grad.addColorStop(0.55, 'rgba(10, 12, 16, 0.24)');
  grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Subtle brushed-aluminum architectural signage plaque flush on floor threshold (zero neon).
 */
function createRoomPlate(
  code: string,
  title: string,
  anisotropy: number
): THREE.CanvasTexture {
  const { ctx, texture } = makeCanvasTexture(512, 88, anisotropy);
  ctx.clearRect(0, 0, 512, 88);
  ctx.fillStyle = 'rgba(26, 30, 36, 0.88)';
  ctx.fillRect(4, 8, 504, 72);

  ctx.strokeStyle = 'rgba(214, 206, 194, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 8, 504, 72);

  ctx.fillStyle = '#d4a36a';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 22, 46);

  ctx.fillStyle = '#e7e5e4';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, 76, 46);

  texture.needsUpdate = true;
  return texture;
}

const CODE_SNIPPETS = [
  'export async function dispatch(job) {',
  '  const route = await solver.plan(job);',
  '  const health = cluster.checkHealth();',
  '  if (!health.ok) return retry(job);',
  '  await telemetry.record(route.cost);',
  '  return gateway.commit(route.id);',
  '} // p99: 11.2ms | 48/48 tests pass',
  'const state = syncStore.snapshot();',
];

function drawCodeScreen(handle: AnimatedScreenHandle, timeSec: number) {
  const { ctx, canvas, texture } = handle;
  const w = canvas.width;
  const h = canvas.height;
  // Crisp realistic IDE dark theme (VS Code slate)
  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, w, h);

  // Left file explorer sidebar
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(0, 0, 52, h);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i === 1 ? '#3b82f6' : 'rgba(148, 163, 184, 0.32)';
    ctx.fillRect(8, 28 + i * 14, 34 - (i % 2) * 8, 5);
  }

  // Editor top tab bar
  ctx.fillStyle = '#1e2636';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(58, 6, 48, 5);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(114, 6, 36, 5);

  const scroll = (timeSec * 14) % 15;
  ctx.font = '500 10px "JetBrains Mono", monospace';
  for (let i = 0; i < 8; i++) {
    const y = 32 + i * 15 - scroll;
    const lineIdx = (i + Math.floor((timeSec * 14) / 15)) % CODE_SNIPPETS.length;
    ctx.fillStyle = '#64748b';
    ctx.fillText(String((lineIdx + 1) * 10).padStart(2, '0'), 58, y);

    ctx.fillStyle =
      lineIdx % 3 === 0 ? '#93c5fd' : lineIdx % 3 === 1 ? '#fcd34d' : '#d1d5db';
    ctx.fillText(CODE_SNIPPETS[lineIdx], 76, y);
  }

  texture.needsUpdate = true;
}

/**
 * Clean Design Studio 4K Wall Display showing crisp mobile & desktop app screens.
 */
function drawDesignScreen(handle: AnimatedScreenHandle, timeSec: number) {
  const { ctx, canvas, texture } = handle;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#1c212b';
  ctx.fillRect(0, 0, w, h);

  // Subtle artboard header
  ctx.fillStyle = '#252c38';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PRODUCT UI KIT · DESKTOP + MOBILE ARTBOARDS', 14, 16);

  // Desktop App Frame (left)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(16, 36, 250, 174);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 36, 250, 22);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(26, 44, 62, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(228, 42, 28, 10);

  // Hero chart card inside desktop artboard
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(26, 68, 148, 72);
  const barVals = [24, 38, 32, 48, 42, 54];
  barVals.forEach((v, i) => {
    const anim = Math.sin(timeSec * 1.4 + i) * 3;
    ctx.fillStyle = i === 5 ? '#0284c7' : '#64748b';
    ctx.fillRect(36 + i * 22, 132 - (v + anim), 14, v + anim);
  });

  // Right metric stack inside desktop artboard
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(182, 68, 74, 32);
  ctx.fillRect(182, 108, 74, 32);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(190, 78, 44, 6);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(190, 88, 30, 5);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(190, 118, 48, 6);
  ctx.fillStyle = '#059669';
  ctx.fillRect(190, 128, 36, 5);

  // Lower table rows
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(26, 152, 230, 16);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(26, 174, 230, 16);

  // Mobile App Screen Frame (center-right)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(284, 36, 98, 174);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(290, 46, 86, 154);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(296, 56, 74, 44);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(296, 108, 74, 28);
  ctx.fillRect(296, 144, 74, 28);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(296, 178, 74, 14);

  // Typography & Palette Column (far right)
  const swatches = ['#0284c7', '#d97706', '#059669', '#1e293b', '#f8fafc'];
  swatches.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(400, 38 + i * 34, 92, 24);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.strokeRect(400, 38 + i * 34, 92, 24);
  });

  texture.needsUpdate = true;
}

/**
 * Clean Wall-Mounted Marketing Analytics TV Dashboard.
 */
function drawMarketingScreen(
  handle: AnimatedScreenHandle,
  timeSec: number,
  marketingActive: boolean
) {
  const { ctx, canvas, texture } = handle;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#141922';
  ctx.fillRect(0, 0, w, h);

  // Top Header
  ctx.fillStyle = '#1e2634';
  ctx.fillRect(0, 0, w, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MARKETING & GROWTH ANALYTICS', 16, 20);
  ctx.fillStyle = marketingActive ? '#34d399' : '#94a3b8';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText(marketingActive ? 'CAMPAIGNS LIVE' : 'PRE-LAUNCH PREP', w - 128, 20);

  // 3 KPI Cards
  const kpis = [
    { label: 'CONVERSION CTR', val: marketingActive ? '5.4%' : '2.8%', col: '#38bdf8' },
    { label: 'WEEKLY SIGNUPS', val: marketingActive ? '14.8K' : '640', col: '#34d399' },
    { label: 'CAC PAYBACK', val: '2.4 MO', col: '#f59e0b' },
  ];
  kpis.forEach((k, idx) => {
    const x = 16 + idx * 162;
    ctx.fillStyle = '#1d2431';
    ctx.fillRect(x, 42, 152, 54);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(k.label, x + 10, 58);
    ctx.fillStyle = k.col;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(k.val, x + 10, 84);
  });

  // Left: Horizontal Conversion Funnel
  ctx.fillStyle = '#1d2431';
  ctx.fillRect(16, 108, 238, 120);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ACQUISITION FUNNEL', 26, 126);
  const bars = marketingActive ? [190, 142, 98, 66] : [118, 78, 48, 28];
  const barCols = ['#38bdf8', '#0ea5e9', '#10b981', '#f59e0b'];
  bars.forEach((bw, i) => {
    const jitter = marketingActive ? Math.sin(timeSec * 1.8 + i) * 4 : 0;
    ctx.fillStyle = barCols[i];
    ctx.fillRect(26, 138 + i * 21, bw + jitter, 13);
  });

  // Right: Growth Velocity Chart
  ctx.fillStyle = '#1d2431';
  ctx.fillRect(266, 108, 230, 120);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('LIVE TRAFFIC VELOCITY', 276, 126);
  ctx.strokeStyle = marketingActive ? '#10b981' : '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(278, 214);
  for (let i = 1; i <= 7; i++) {
    const px = 278 + i * 29;
    const py = 214 - (marketingActive ? i * 11 + Math.sin(timeSec * 2 + i) * 3 : i * 4);
    ctx.lineTo(px, py);
  }
  ctx.stroke();

  texture.needsUpdate = true;
}

/**
 * Clean Wall-Mounted QA & Operations Status TV Dashboard.
 */
function drawQaScreen(handle: AnimatedScreenHandle, timeSec: number, testsRatio: number) {
  const { ctx, canvas, texture } = handle;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#141922';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1e2634';
  ctx.fillRect(0, 0, w, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('QA AUTOMATION & OPS TELEMETRY', 16, 20);
  ctx.fillStyle = '#34d399';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText(`UPTIME 99.98%`, w - 106, 20);

  const suites = [
    'API Contract Suite',
    'Auth & RBAC Audit',
    '50K RPS Load Burst',
    'UI Responsive Check',
    'Edge Failover Drill',
    'Payment Webhook E2E',
  ];
  const passingCount = Math.round(suites.length * testsRatio);
  suites.forEach((label, idx) => {
    const y = 44 + idx * 31;
    const passed = idx < passingCount;
    ctx.fillStyle = '#1d2431';
    ctx.fillRect(16, y, w - 32, 24);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 28, y + 16);

    // Status pill
    const activePulse = passed ? 1 : 0.72 + Math.sin(timeSec * 3 + idx) * 0.18;
    ctx.fillStyle = passed
      ? 'rgba(16, 185, 129, 0.22)'
      : `rgba(245, 158, 11, ${(activePulse * 0.28).toFixed(2)})`;
    ctx.fillRect(w - 102, y + 4, 74, 16);

    ctx.fillStyle = passed ? '#34d399' : '#fbbf24';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText(passed ? 'PASS' : 'RUNNING', w - 90, y + 15);
  });

  texture.needsUpdate = true;
}

/**
 * Executive Room Wall-Mounted Physical Kanban / Storyboard Screen showing crisp stage cards.
 */
function drawKanbanScreen(
  handle: AnimatedScreenHandle,
  stage: LifecycleStageId,
  ventureName: string
) {
  const { ctx, canvas, texture } = handle;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = '#222a38';
  ctx.fillRect(0, 0, w, 40);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${ventureName.toUpperCase()} — KANBAN STORYBOARD`, 18, 25);

  const activeIdx = LIFECYCLE_STAGES.findIndex((s) => s.id === stage);
  const colW = 92;
  const gap = 8;

  LIFECYCLE_STAGES.forEach((st, idx) => {
    const x = 10 + idx * (colW + gap);
    const y = 50;
    const isDone = idx < activeIdx;
    const isCurrent = idx === activeIdx;

    // Column container
    ctx.fillStyle = isCurrent ? '#263143' : '#1d2431';
    ctx.fillRect(x, y, colW, 180);

    // Subtle top accent bar
    ctx.fillStyle = isDone ? '#10b981' : isCurrent ? '#d97706' : '#475569';
    ctx.fillRect(x, y, colW, 4);

    // Column heading
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(st.shortLabel.toUpperCase(), x + 8, y + 22);

    ctx.fillStyle = isDone ? '#34d399' : isCurrent ? '#fbbf24' : '#64748b';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(isDone ? 'DONE' : isCurrent ? 'IN PROG' : 'BACKLOG', x + 8, y + 36);

    // Physical Kanban task cards inside column
    for (let c = 0; c < 3; c++) {
      const cy = y + 48 + c * 42;
      ctx.fillStyle = isCurrent && c === 0 ? '#f8fafc' : '#2d3748';
      ctx.fillRect(x + 7, cy, colW - 14, 34);

      // Card tag stripe
      ctx.fillStyle =
        c === 0 ? '#38bdf8' : c === 1 ? '#d97706' : '#10b981';
      ctx.fillRect(x + 12, cy + 7, 26, 4);

      // Card text lines
      ctx.fillStyle = isCurrent && c === 0 ? '#334155' : '#cbd5e1';
      ctx.fillRect(x + 12, cy + 16, colW - 28, 4);
      ctx.fillStyle = isCurrent && c === 0 ? '#64748b' : '#94a3b8';
      ctx.fillRect(x + 12, cy + 24, colW - 38, 3);
    }
  });

  texture.needsUpdate = true;
}

export function createOfficeTextures(anisotropy: number): OfficeTextureSet {
  const { floorSlateAlbedo, floorSlateBump } = createSlateFloorTextures(anisotropy);
  const { floorWoodAlbedo, floorWoodBump } = createWoodFloorTextures(anisotropy);
  const contactShadow = createContactShadowTexture(anisotropy);

  const codeScreen = makeCanvasTexture(256, 144, anisotropy);
  const designScreen = makeCanvasTexture(512, 240, anisotropy);
  const marketingScreen = makeCanvasTexture(512, 240, anisotropy);
  const qaScreen = makeCanvasTexture(512, 240, anisotropy);
  const kanbanScreen = makeCanvasTexture(512, 240, anisotropy);

  const roomPlates: Record<string, THREE.CanvasTexture> = {
    executive: createRoomPlate('01', 'Planner', anisotropy),
    engineering: createRoomPlate('02', 'Dev Room', anisotropy),
    design: createRoomPlate('03', 'Design Studio', anisotropy),
    marketing: createRoomPlate('04', 'Growth Lab', anisotropy),
    qa: createRoomPlate('05', 'QA & Launch', anisotropy),
  };

  drawCodeScreen(codeScreen, 0);
  drawDesignScreen(designScreen, 0);
  drawMarketingScreen(marketingScreen, 0, false);
  drawQaScreen(qaScreen, 0, 0.35);
  drawKanbanScreen(kanbanScreen, 'idea', 'AI Space Logistics');

  let lastKanbanKey = '';

  return {
    floorSlateAlbedo,
    floorSlateBump,
    floorWoodAlbedo,
    floorWoodBump,
    contactShadow,
    codeScreen,
    designScreen,
    marketingScreen,
    qaScreen,
    kanbanScreen,
    roomPlates,
    updateAnimatedScreens(timeSec, stage, ventureName, marketingActive, testsRatio) {
      drawCodeScreen(codeScreen, timeSec);
      drawDesignScreen(designScreen, timeSec);
      drawMarketingScreen(marketingScreen, timeSec, marketingActive);
      drawQaScreen(qaScreen, timeSec, testsRatio);

      const kanbanKey = `${stage}|${ventureName}`;
      if (kanbanKey !== lastKanbanKey) {
        lastKanbanKey = kanbanKey;
        drawKanbanScreen(kanbanScreen, stage, ventureName);
      }
    },
    dispose() {
      floorSlateAlbedo.dispose();
      floorSlateBump.dispose();
      floorWoodAlbedo.dispose();
      floorWoodBump.dispose();
      contactShadow.dispose();
      codeScreen.texture.dispose();
      designScreen.texture.dispose();
      marketingScreen.texture.dispose();
      qaScreen.texture.dispose();
      kanbanScreen.texture.dispose();
      Object.values(roomPlates).forEach((t) => t.dispose());
    },
  };
}

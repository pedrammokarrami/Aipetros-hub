import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSimulationState,
  createSimulationStateForStartup,
  formatCompactCurrency,
  FULL_LIFECYCLE_SIM_SECONDS,
  getActiveDepartmentForStage,
  setSimulationSpeed,
  stepSimulation,
  toggleSimulationPaused,
  TOTAL_STARTUP_TASKS,
} from './engine';
import {
  AI_PETROS_MUSIC_VENTURE,
  AI_PETROS_VIDEO_VENTURE,
  AIGAMERIA_VENTURE,
  archiveCompletedStartup,
  createBuiltStartupFromSim,
  createCustomStartupRecord,
  ensureFeaturedLiveVentures,
  inferStartupTheme,
  INITIAL_BUILT_STARTUPS,
  syncStartupFromSim,
} from './ventures';

test('createSimulationState tailors deliverables, short statuses, and next steps to startup ideas', () => {
  const preset = createSimulationState('AI Space Logistics', true);
  assert.equal(preset.ventureName, 'AI Space Logistics');
  assert.equal(preset.initialized, true);
  assert.equal(preset.currentStage, 'idea');
  assert.equal(preset.activeDepartmentId, 'executive');
  assert.equal(preset.employees['elena-vance'].shortStatus, 'Writing spec');
  assert.ok(preset.employees['elena-vance'].nextStep.length > 10);
  assert.ok(preset.employees['marcus-chen'].deliverable.title.includes('Rust Trajectory Engine'));

  const custom = createSimulationState('Autonomous Underwater Drone Delivery', true);
  assert.equal(custom.ventureName, 'Autonomous Underwater Drone Delivery');
  assert.ok(custom.employees['elena-vance'].deliverable.title.includes('Autonomous Underwater Drone Delivery'));
});

test('stepSimulation advances monotonically across all 5 storyboard stages (Idea -> Plan -> Build -> Growth -> Launch)', () => {
  let sim = createSimulationState('AI Space Logistics', true);
  sim = setSimulationSpeed(sim, 5);

  const stagesSeen = new Set<string>([sim.currentStage]);
  const activeDeptsSeen = new Set<string>([sim.activeDepartmentId]);
  let prevProgress = sim.metrics.overallProgress;

  for (let i = 0; i < 65; i++) {
    sim = stepSimulation(sim, 0.2);
    assert.ok(sim.metrics.overallProgress >= prevProgress);
    prevProgress = sim.metrics.overallProgress;
    stagesSeen.add(sim.currentStage);
    activeDeptsSeen.add(sim.activeDepartmentId);
  }

  assert.equal(sim.currentStage, 'launch');
  assert.equal(sim.activeDepartmentId, 'qa');
  assert.equal(sim.metrics.overallProgress, 100);
  assert.equal(sim.metrics.completedTasks, TOTAL_STARTUP_TASKS);
  assert.equal(sim.metrics.prototypePieces, 12);
  assert.ok(sim.metrics.valuation > 1_000_000);

  for (const stage of ['idea', 'plan', 'build', 'growth', 'launch'] as const) {
    assert.ok(stagesSeen.has(stage), `missing stage ${stage}`);
    assert.ok(activeDeptsSeen.has(getActiveDepartmentForStage(stage)));
  }

  // Paused simulation must not advance
  const pausedSim = toggleSimulationPaused(sim);
  const afterPausedStep = stepSimulation(pausedSim, 0.2);
  assert.equal(afterPausedStep.elapsedSimSeconds, pausedSim.elapsedSimSeconds);
});

test('autonomous employees transition cleanly between typing, walking, whiteboard, and coffee without NaN', () => {
  let sim = createSimulationState('Quantum FinTech Grid', true);
  sim = setSimulationSpeed(sim, 2);

  const activitiesObserved = new Set<string>();
  for (let i = 0; i < 240; i++) {
    sim = stepSimulation(sim, 0.15);
    for (const emp of Object.values(sim.employees)) {
      activitiesObserved.add(emp.activity);
      assert.ok(Number.isFinite(emp.worldPos[0]));
      assert.ok(Number.isFinite(emp.worldPos[2]));
      assert.ok(Number.isFinite(emp.facingY));
    }
  }

  assert.ok(activitiesObserved.has('typing'));
  assert.ok(activitiesObserved.has('walking'));
  assert.ok(activitiesObserved.has('whiteboard') || activitiesObserved.has('coffee'));
});

test('Startups Hub is pre-populated with the 3 real projects with authentic status and active departments', () => {
  assert.equal(INITIAL_BUILT_STARTUPS.length, 3);

  // 1. AIGameria — In Build / Dev / gaming theme
  assert.equal(AIGAMERIA_VENTURE.name, 'AIGameria');
  assert.equal(AIGAMERIA_VENTURE.status, 'in-build');
  assert.equal(AIGAMERIA_VENTURE.theme, 'gaming');
  assert.equal(AIGAMERIA_VENTURE.activeDepartmentId, 'engineering');
  assert.equal(AIGAMERIA_VENTURE.websiteUrl, 'https://aigameria.com');
  assert.equal(AIGAMERIA_VENTURE.metrics.monthlyRevenue, 0);
  assert.equal(AIGAMERIA_VENTURE.metrics.valuation, 0);

  // 2. AI Petros Music — Built / Live / Growth / music theme
  assert.equal(AI_PETROS_MUSIC_VENTURE.name, 'AI Petros Music');
  assert.equal(AI_PETROS_MUSIC_VENTURE.status, 'built-live');
  assert.equal(AI_PETROS_MUSIC_VENTURE.theme, 'music');
  assert.equal(AI_PETROS_MUSIC_VENTURE.activeDepartmentId, 'marketing');
  assert.equal(AI_PETROS_MUSIC_VENTURE.metrics.monthlyRevenue, 0);

  // 3. AI Petros Video — Built / Live / Growth / video theme
  assert.equal(AI_PETROS_VIDEO_VENTURE.name, 'AI Petros Video');
  assert.equal(AI_PETROS_VIDEO_VENTURE.status, 'built-live');
  assert.equal(AI_PETROS_VIDEO_VENTURE.theme, 'video');
  assert.equal(AI_PETROS_VIDEO_VENTURE.activeDepartmentId, 'marketing');
  assert.equal(AI_PETROS_VIDEO_VENTURE.metrics.monthlyRevenue, 0);

  const restored = ensureFeaturedLiveVentures([AI_PETROS_MUSIC_VENTURE]);
  assert.equal(restored.length, 3);
  assert.equal(restored[0].id, AIGAMERIA_VENTURE.id);
  assert.equal(restored[1].id, AI_PETROS_MUSIC_VENTURE.id);
  assert.equal(restored[2].id, AI_PETROS_VIDEO_VENTURE.id);
});

test('completed studio concept archives cleanly below core projects without duplicates', () => {
  let sim = createSimulationState('Solar Aviation Mesh', true);
  sim = setSimulationSpeed(sim, 5);
  const steps = Math.ceil((FULL_LIFECYCLE_SIM_SECONDS / 5) / 0.2) + 4;
  for (let i = 0; i < steps; i++) {
    sim = stepSimulation(sim, 0.2);
  }
  assert.equal(sim.metrics.overallProgress, 100);

  const record = createBuiltStartupFromSim(sim);
  assert.equal(record.kind, 'studio-concept');
  assert.equal(record.name, 'Solar Aviation Mesh');
  assert.equal(record.departmentTimeline.length, 5);
  assert.ok(record.interactiveActions.length >= 3);

  const firstArchive = archiveCompletedStartup(INITIAL_BUILT_STARTUPS, record);
  assert.equal(firstArchive.length, INITIAL_BUILT_STARTUPS.length + 1);
  assert.equal(firstArchive[0].id, AIGAMERIA_VENTURE.id);
  assert.equal(firstArchive[3].name, 'Solar Aviation Mesh');

  const secondArchive = archiveCompletedStartup(firstArchive, record);
  assert.equal(secondArchive.length, firstArchive.length);
});

test('formatCompactCurrency formats startup valuations cleanly', () => {
  assert.equal(formatCompactCurrency(450_000), '$450K');
  assert.equal(formatCompactCurrency(1_250_000), '$1.25M');
  assert.equal(formatCompactCurrency(24_500_000), '$24.5M');
});

test('createCustomStartupRecord, createSimulationStateForStartup, and syncStartupFromSim keep Hub & Build Room aligned', () => {
  const custom = createCustomStartupRecord({
    name: 'Nova Robotics Cloud',
    tagline: 'Fleet orchestration for warehouse robotics.',
    sector: 'Robotics',
    websiteUrl: 'novarobotics.example',
  });
  assert.equal(custom.name, 'Nova Robotics Cloud');
  assert.equal(custom.status, 'in-build');
  assert.equal(custom.websiteUrl, 'https://novarobotics.example');
  assert.equal(custom.displayDomain, 'novarobotics.example');
  assert.equal(custom.stage, 'idea');
  assert.equal(custom.activeDepartmentId, 'executive');

  // AIGameria initializes in Dev Room (engineering) at Build stage
  const aigSim = createSimulationStateForStartup(AIGAMERIA_VENTURE);
  assert.equal(aigSim.ventureName, 'AIGameria');
  assert.equal(aigSim.currentStage, 'build');
  assert.equal(aigSim.activeDepartmentId, 'engineering');
  assert.equal(Math.round(aigSim.metrics.overallProgress), 58);

  const advancedAig = stepSimulation(setSimulationSpeed(aigSim, 5), 0.25);
  const syncedAig = syncStartupFromSim(INITIAL_BUILT_STARTUPS, AIGAMERIA_VENTURE.id, advancedAig);
  const aigEntry = syncedAig.find((s) => s.id === AIGAMERIA_VENTURE.id)!;
  assert.ok(aigEntry.progress >= 58);
  assert.equal(aigEntry.metrics.monthlyRevenue, 0);
  assert.equal(aigEntry.metrics.valuation, 0);

  // AI Petros Music initializes in Growth Lab (marketing) at Growth stage
  const musicSim = createSimulationStateForStartup(AI_PETROS_MUSIC_VENTURE);
  assert.equal(musicSim.ventureName, 'AI Petros Music');
  assert.equal(musicSim.currentStage, 'growth');
  assert.equal(musicSim.activeDepartmentId, 'marketing');

  // Auto-theme inference & explicit theme override
  assert.equal(inferStartupTheme({ name: 'Cyber Arena Quest' }), 'gaming');
  assert.equal(inferStartupTheme({ name: 'Midnight Synth Lounge' }), 'music');
  assert.equal(inferStartupTheme({ name: 'Noir Film Stream' }), 'video');
  assert.equal(inferStartupTheme({ name: 'Orbital Cloud AI' }), 'ai-tech');
  const themedCustom = createCustomStartupRecord({
    name: 'Studio Atelier',
    tagline: 'Bespoke workspace',
    theme: 'video',
  });
  assert.equal(themedCustom.theme, 'video');
});

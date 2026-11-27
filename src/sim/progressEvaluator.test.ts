import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulationStateForStartup } from './engine';
import {
  applyEvaluationToStartup,
  evaluateStartupProgress,
  recalculateFromRoomStates,
  SAMPLE_RAW_UPDATES,
} from './progressEvaluator';
import {
  AIGAMERIA_VENTURE,
  AI_PETROS_MUSIC_VENTURE,
  createCustomStartupRecord,
  deleteStartupRecord,
  exportStartupsJson,
  mergeImportedStartups,
  normalizeWebsiteUrl,
  parseImportedStartupsJson,
  resetDefaultStartups,
  updateStartupRecord,
} from './ventures';

test('evaluateStartupProgress parses raw AIGameria sprint notes into accurate room percentages, statuses, and blockers', () => {
  const sample = SAMPLE_RAW_UPDATES[0];
  const result = evaluateStartupProgress(
    {
      startupName: AIGAMERIA_VENTURE.name,
      sector: AIGAMERIA_VENTURE.sector,
      rawUpdateText: sample.text,
    },
    AIGAMERIA_VENTURE
  );

  assert.equal(result.source, 'smart-rules');
  assert.equal(result.rooms.executive.progress, 100);
  assert.equal(result.rooms.executive.status, 'done');
  assert.equal(result.rooms.design.progress, 92);
  assert.equal(result.rooms.engineering.progress, 72);
  assert.equal(result.rooms.marketing.progress, 45);
  assert.equal(result.rooms.qa.progress, 40);
  assert.equal(result.activeDepartmentId, 'engineering');
  assert.equal(result.rooms.engineering.status, 'active');
  assert.ok(result.overallProgress >= 60 && result.overallProgress <= 75);
  assert.equal(result.stage, 'build');
  assert.equal(result.blockers.length >= 1, true);
  assert.match(result.blockers[0], /TURN relay/i);
  assert.doesNotMatch(result.liveActivitySummary, /Weekly Build Report/i);
  assert.match(result.liveActivitySummary, /coaching|matchmaking/i);
});

test('evaluateStartupProgress detects Built / Live platform audit cleanly', () => {
  const sample = SAMPLE_RAW_UPDATES[1];
  const result = evaluateStartupProgress(
    {
      startupName: AI_PETROS_MUSIC_VENTURE.name,
      sector: AI_PETROS_MUSIC_VENTURE.sector,
      rawUpdateText: sample.text,
    },
    AI_PETROS_MUSIC_VENTURE
  );

  assert.equal(result.status, 'built-live');
  assert.ok(result.overallProgress >= 90);
  assert.equal(result.rooms.executive.status, 'done');
  assert.equal(result.rooms.engineering.status, 'done');
  assert.equal(result.rooms.marketing.progress, 82);
  assert.equal(result.activeDepartmentId, 'marketing');
  assert.equal(result.rooms.marketing.status, 'active');
});

test('recalculateFromRoomStates automatically computes overall progress, stage, and active room without manual math', () => {
  const base = createCustomStartupRecord({
    name: 'Pulse Grid',
    tagline: 'Realtime cloud orchestration.',
  });
  const rooms = base.roomStates!;
  const updated = recalculateFromRoomStates({
    ...rooms,
    executive: { ...rooms.executive, progress: 100, remainingTasks: [] },
    design: { ...rooms.design, progress: 100, remainingTasks: [] },
    engineering: { ...rooms.engineering, progress: 80, remainingTasks: ['Ship edge sync'] },
    marketing: { ...rooms.marketing, progress: 20, remainingTasks: ['Launch landing page'] },
    qa: { ...rooms.qa, progress: 10, remainingTasks: ['Run E2E suite'] },
  });

  assert.equal(updated.overallProgress, 63);
  assert.equal(updated.stage, 'build');
  assert.equal(updated.activeDepartmentId, 'engineering');
  assert.equal(updated.roomStates.executive.status, 'done');
  assert.equal(updated.roomStates.design.status, 'done');
  assert.equal(updated.roomStates.engineering.status, 'active');
  assert.equal(updated.roomStates.qa.status, 'queued');
});

test('applyEvaluationToStartup syncs seamlessly with 3D Build Workspace createSimulationStateForStartup', () => {
  const evaluation = evaluateStartupProgress(
    {
      startupName: AIGAMERIA_VENTURE.name,
      rawUpdateText: SAMPLE_RAW_UPDATES[0].text,
    },
    AIGAMERIA_VENTURE
  );
  const updated = applyEvaluationToStartup(AIGAMERIA_VENTURE, evaluation, SAMPLE_RAW_UPDATES[0].text);
  const sim = createSimulationStateForStartup(updated);

  assert.equal(sim.metrics.overallProgress, updated.progress);
  assert.equal(sim.activeDepartmentId, updated.activeDepartmentId);
  assert.equal(sim.departmentProgress.executive, 100);
  assert.equal(sim.departmentProgress.engineering, 72);
  assert.equal(sim.departmentProgress.design, 92);
  assert.equal(sim.departmentProgress.qa, 40);
});

test('normalizeWebsiteUrl enforces safe http/https URLs and blocks unsafe schemes', () => {
  assert.equal(normalizeWebsiteUrl('https://aigameria.com'), 'https://aigameria.com');
  assert.equal(normalizeWebsiteUrl('aigameria.com'), 'https://aigameria.com');
  assert.equal(normalizeWebsiteUrl('javascript:alert(1)'), undefined);
  assert.equal(normalizeWebsiteUrl('data:text/html,<h1>x</h1>'), undefined);
  assert.equal(normalizeWebsiteUrl('vbscript:msgbox(1)'), undefined);
});

test('JSON export, import validation, merge, update, and delete store helpers work end-to-end', () => {
  const defaults = resetDefaultStartups();
  assert.equal(defaults.length, 3);

  const json = exportStartupsJson(defaults);
  const parsed = parseImportedStartupsJson(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.startups.length, 3);
    assert.equal(parsed.startups[0].name, 'AIGameria');
  }

  const badJson = parseImportedStartupsJson('{ broken json');
  assert.equal(badJson.ok, false);

  const extra = createCustomStartupRecord({
    name: 'Quantum Beat Lab',
    tagline: 'Spatial audio workstation.',
    websiteUrl: 'https://quantumbeat.example',
  });
  const merged = mergeImportedStartups(defaults, [extra]);
  assert.equal(merged.length, 4);

  const edited = updateStartupRecord(merged, extra.id, (cur) => ({
    ...cur,
    tagline: 'Updated spatial audio studio.',
  }));
  assert.equal(edited.find((s) => s.id === extra.id)?.tagline, 'Updated spatial audio studio.');

  const afterDelete = deleteStartupRecord(edited, extra.id);
  assert.equal(afterDelete.length, 3);
  assert.equal(afterDelete.some((s) => s.id === extra.id), false);
});

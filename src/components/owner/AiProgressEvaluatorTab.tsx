import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { getDepartmentById, getStageSpec } from '../../sim/engine';
import { DEPARTMENTS } from '../../sim/presets';
import {
  applyEvaluationToStartup,
  buildDefaultRoomStates,
  evaluateStartupProgress,
  normalizeEvaluationPayload,
  SAMPLE_RAW_UPDATES,
} from '../../sim/progressEvaluator';
import type {
  BuiltStartupRecord,
  DepartmentId,
  ProgressEvaluationResult,
  RoomWorkflowStatus,
} from '../../sim/types';

interface AiProgressEvaluatorTabProps {
  startup: BuiltStartupRecord;
  ownerToken: string | null;
  onApplyEvaluation: (updatedStartup: BuiltStartupRecord) => void;
}

const STATUS_BADGE: Record<RoomWorkflowStatus, { label: string; cls: string }> = {
  active: { label: 'ACTIVE', cls: 'bg-amber-400/20 text-amber-200 border-amber-300/45' },
  done: { label: 'Done', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  'in-progress': { label: 'In Progress', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  queued: { label: 'Queued', cls: 'bg-white/[0.06] text-slate-400 border-white/12' },
};

export function AiProgressEvaluatorTab({
  startup,
  ownerToken,
  onApplyEvaluation,
}: AiProgressEvaluatorTabProps) {
  const [rawText, setRawText] = useState(startup.rawUpdateLog ?? '');
  const [showRoomNotes, setShowRoomNotes] = useState(false);
  const [roomNotes, setRoomNotes] = useState<Partial<Record<DepartmentId, string>>>({});
  const [preview, setPreview] = useState<ProgressEvaluationResult | null>(null);
  const [loadingGemini, setLoadingGemini] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const currentRooms = startup.roomStates ?? buildDefaultRoomStates(startup);
  const currentStageSpec = getStageSpec(startup.stage);
  const currentActiveDept = getDepartmentById(startup.activeDepartmentId);

  const hasInput =
    rawText.trim().length > 0 ||
    Object.values(roomNotes).some((note) => typeof note === 'string' && note.trim().length > 0);

  const handleRunSmartRules = () => {
    setErrorMsg(null);
    setAppliedBanner(null);
    if (!hasInput) {
      setErrorMsg('Paste a raw startup update, checklist, or room note before running the evaluator.');
      return;
    }
    const result = evaluateStartupProgress(
      {
        startupName: startup.name,
        sector: startup.sector,
        rawUpdateText: rawText,
        roomNotes,
      },
      startup
    );
    setPreview(result);
  };

  const handleRunGeminiAi = async () => {
    setErrorMsg(null);
    setAppliedBanner(null);
    if (!hasInput) {
      setErrorMsg('Paste a raw startup update, checklist, or room note before running Gemini AI.');
      return;
    }

    setLoadingGemini(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (ownerToken) {
        headers.Authorization = `Bearer ${ownerToken}`;
      }

      const res = await fetch('/api/evaluate-progress', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          startupName: startup.name,
          sector: startup.sector,
          rawUpdateText: rawText,
          roomNotes,
          currentSnapshot: {
            progress: startup.progress,
            stage: startup.stage,
            status: startup.status,
            activeDepartmentId: startup.activeDepartmentId,
            rooms: currentRooms,
          },
        }),
      });

      const data = (await res.json()) as {
        evaluation?: unknown;
        error?: string;
        code?: string;
      };

      if (!res.ok || !data.evaluation) {
        setErrorMsg(
          data.error ??
            'Gemini AI evaluation could not complete. Try Smart Rules Evaluate for instant local parsing.'
        );
        return;
      }

      const normalized = normalizeEvaluationPayload(data.evaluation, startup, 'ai-gemini');
      setPreview(normalized);
    } catch {
      setErrorMsg(
        'Could not reach the server AI endpoint. Use Smart Rules Evaluate for instant local parsing.'
      );
    } finally {
      setLoadingGemini(false);
    }
  };

  const handleApplyPreview = () => {
    if (!preview) return;
    const updated = applyEvaluationToStartup(startup, preview, rawText);
    onApplyEvaluation(updated);
    setPreview(null);
    setAppliedBanner(
      `Saved ${updated.progress}% overall (${getStageSpec(updated.stage).label}) and synced all 5 rooms to Startups Hub & Build Workspace.`
    );
  };

  return (
    <div data-testid="owner-ai-evaluator-tab" className="space-y-5">
      {/* Input Card: Paste Raw AI / Project Update */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-white">
              Paste Raw AI / Project Update for {startup.name}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Drop in raw notes, sprint logs, feature checklists, or an AI analysis. Review the
              computed room breakdown before saving.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium bg-cyan-500/12 border border-cyan-400/25 text-cyan-200 shrink-0 w-fit">
            <FileText className="w-3 h-3" />
            Preview before save
          </span>
        </div>

        {/* One-Click Sample Updates */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 mr-1">Load sample:</span>
          {SAMPLE_RAW_UPDATES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              data-testid={`load-sample-${sample.id}`}
              onClick={() => {
                setRawText(sample.text);
                setErrorMsg(null);
                setAppliedBanner(null);
              }}
              className="rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1 text-[11px] text-slate-200 transition-colors cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {/* Main Textarea */}
        <div>
          <label htmlFor="raw-update-textarea" className="sr-only">
            Paste Raw AI or Project Update
          </label>
          <textarea
            id="raw-update-textarea"
            data-testid="raw-update-textarea"
            rows={7}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setErrorMsg(null);
            }}
            placeholder={`Paste unstructured notes, checklists ([x] / [ ]), room progress, or an AI summary for ${startup.name}...\n\nExample:\n- [x] Planner: Core roadmap locked (100%)\n- [ ] Dev: Shipping real-time AI coaching loop (Dev 72%)\n- Blocker: Waiting on TURN edge relay check`}
            className="w-full rounded-2xl bg-[#090c12] border border-white/14 px-3.5 py-3 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60 leading-relaxed studio-scroll"
          />
        </div>

        {/* Optional Room-Specific Notes Drawer */}
        <div className="rounded-xl bg-[#0b0f17] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setShowRoomNotes((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <span>Optional: Add per-room notes (Planner, Dev, Design, Growth, QA)</span>
            {showRoomNotes ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showRoomNotes && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 px-3.5 pb-3.5 pt-1 border-t border-white/[0.06]">
              {DEPARTMENTS.map((dept) => (
                <div key={dept.id}>
                  <label
                    htmlFor={`room-note-${dept.id}`}
                    className="block text-[11px] font-medium text-slate-400 mb-1"
                  >
                    {dept.roomLabel}
                  </label>
                  <input
                    id={`room-note-${dept.id}`}
                    type="text"
                    value={roomNotes[dept.id] ?? ''}
                    onChange={(e) =>
                      setRoomNotes((prev) => ({ ...prev, [dept.id]: e.target.value }))
                    }
                    placeholder={`Notes for ${dept.shortName}...`}
                    className="w-full rounded-lg bg-[#090c12] border border-white/12 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/50"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            data-testid="evaluate-gemini-btn"
            disabled={loadingGemini}
            onClick={handleRunGeminiAi}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loadingGemini ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{loadingGemini ? 'Evaluating with Gemini AI...' : 'Evaluate with Gemini AI'}</span>
          </button>

          <button
            type="button"
            data-testid="evaluate-rules-btn"
            disabled={loadingGemini}
            onClick={handleRunSmartRules}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-white/[0.09] hover:bg-white/[0.16] border border-white/15 transition-colors cursor-pointer"
          >
            <Cpu className="w-4 h-4 text-cyan-300" />
            <span>Smart Rules Evaluate</span>
          </button>

          {rawText && (
            <button
              type="button"
              onClick={() => {
                setRawText('');
                setPreview(null);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        {/* Error / Feedback Banner */}
        {errorMsg && (
          <div
            role="alert"
            data-testid="evaluator-error-banner"
            className="rounded-xl bg-rose-500/12 border border-rose-400/35 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-rose-100"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {hasInput && (
              <button
                type="button"
                onClick={handleRunSmartRules}
                className="rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
              >
                Use Smart Rules Now
              </button>
            )}
          </div>
        )}

        {appliedBanner && (
          <div
            data-testid="evaluator-applied-banner"
            className="rounded-xl bg-emerald-500/14 border border-emerald-400/35 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-100"
          >
            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{appliedBanner}</span>
          </div>
        )}
      </div>

      {/* PREVIEW BEFORE SAVING */}
      {preview && (
        <section
          data-testid="evaluation-preview-panel"
          aria-label="Evaluation preview before saving"
          className="rounded-2xl bg-[#101826] border border-cyan-400/40 p-4 sm:p-5 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <span>Preview Changes Before Saving</span>
                <span className="rounded-md bg-cyan-400/15 border border-cyan-300/30 px-2 py-0.5 text-[10px]">
                  {preview.source === 'ai-gemini' ? 'Gemini AI' : 'Smart Rules Engine'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">{preview.reasoningSummary}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="discard-evaluation-btn"
                onClick={() => setPreview(null)}
                className="rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                data-testid="apply-evaluation-btn"
                onClick={handleApplyPreview}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply &amp; Save</span>
              </button>
            </div>
          </div>

          {/* Headline Diff Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#0a0f19] border border-white/10 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Overall Progress</div>
              <div className="mt-1 flex items-center gap-2 font-mono text-sm">
                <span className="text-slate-400">{startup.progress}%</span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-300" />
                <span data-testid="preview-overall-pct" className="text-white font-semibold">
                  {preview.overallProgress}%
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#0a0f19] border border-white/10 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Lifecycle Stage</div>
              <div className="mt-1 flex items-center gap-2 text-xs sm:text-sm">
                <span className="text-slate-400">{currentStageSpec.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-300" />
                <span data-testid="preview-stage" className="text-amber-200 font-semibold">
                  {getStageSpec(preview.stage).label}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#0a0f19] border border-white/10 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Active Department</div>
              <div className="mt-1 flex items-center gap-2 text-xs sm:text-sm">
                <span className="text-slate-400">{currentActiveDept.shortName}</span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-300" />
                <span data-testid="preview-active-dept" className="text-emerald-200 font-semibold">
                  {getDepartmentById(preview.activeDepartmentId).shortName}
                </span>
              </div>
            </div>
          </div>

          {/* Live Activity Summary Preview */}
          <div className="rounded-xl bg-[#0a0f19] border border-white/10 p-3.5 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              Updated Live Activity Summary
            </div>
            <p className="text-xs sm:text-sm text-white">{preview.liveActivitySummary}</p>
          </div>

          {/* 5-Room Diff Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {DEPARTMENTS.map((dept) => {
              const prevRoom = currentRooms[dept.id];
              const nextRoom = preview.rooms[dept.id];
              const badge = STATUS_BADGE[nextRoom.status];
              return (
                <div
                  key={dept.id}
                  data-testid={`preview-room-${dept.id}`}
                  className="rounded-xl bg-[#0a0f19] border border-white/10 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{dept.roomLabel}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-slate-500">{prevRoom.progress}%</span>
                    <ArrowRight className="w-3 h-3 text-cyan-300" />
                    <span className="text-white font-semibold">{nextRoom.progress}%</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{nextRoom.activitySummary}</p>
                  <div className="text-[10px] text-slate-400">
                    {nextRoom.completedTasks.length} completed · {nextRoom.remainingTasks.length} remaining
                  </div>
                </div>
              );
            })}
          </div>

          {preview.blockers.length > 0 && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/25 p-3 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                Detected Blockers ({preview.blockers.length})
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-xs text-rose-100">
                {preview.blockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Globe,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getDepartmentById, getStageSpec } from '../../sim/engine';
import { DEPARTMENTS, LIFECYCLE_STAGES } from '../../sim/presets';
import {
  buildDefaultRoomStates,
  buildMilestonesFromRoomStates,
  DEPARTMENT_ORDER,
  recalculateFromRoomStates,
} from '../../sim/progressEvaluator';
import type {
  BuiltStartupRecord,
  DepartmentId,
  RoomStatusSnapshot,
  RoomWorkflowStatus,
} from '../../sim/types';

interface OwnerInspectorTabProps {
  startup: BuiltStartupRecord;
  onUpdateStartup: (updater: (current: BuiltStartupRecord) => BuiltStartupRecord) => void;
  onOpenAiEvaluator: () => void;
  onEnterBuildRoom: (startupId: string) => void;
  onOpenShowcase: (startupId: string) => void;
}

const STATUS_BADGE_STYLE: Record<RoomWorkflowStatus, { label: string; className: string }> = {
  active: {
    label: 'ACTIVE',
    className: 'bg-amber-400/20 text-amber-200 border-amber-300/45',
  },
  done: {
    label: 'Done',
    className: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  },
  queued: {
    label: 'Queued',
    className: 'bg-white/[0.06] text-slate-400 border-white/12',
  },
};

function formatTimestamp(iso?: string): string {
  if (!iso) return 'Just now';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Just now';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export function OwnerInspectorTab({
  startup,
  onUpdateStartup,
  onOpenAiEvaluator,
  onEnterBuildRoom,
  onOpenShowcase,
}: OwnerInspectorTabProps) {
  const [newTaskDrafts, setNewTaskDrafts] = useState<Partial<Record<DepartmentId, string>>>({});
  const [newBlocker, setNewBlocker] = useState('');

  const rooms = startup.roomStates ?? buildDefaultRoomStates(startup);
  const stageSpec = getStageSpec(startup.stage);
  const activeDept = getDepartmentById(startup.activeDepartmentId);
  const blockers = startup.blockers ?? [];

  const totalCompletedTasks = DEPARTMENT_ORDER.reduce(
    (sum, id) => sum + rooms[id].completedTasks.length,
    0
  );
  const totalRemainingTasks = DEPARTMENT_ORDER.reduce(
    (sum, id) => sum + rooms[id].remainingTasks.length,
    0
  );

  const applyRoomMutation = (
    deptId: DepartmentId,
    mutateRoom: (room: RoomStatusSnapshot) => RoomStatusSnapshot
  ) => {
    onUpdateStartup((current) => {
      const currentRooms = current.roomStates ?? buildDefaultRoomStates(current);
      const updatedRoom = mutateRoom(currentRooms[deptId]);

      // Automatically compute room % from its checklist when tasks exist
      const taskTotal = updatedRoom.completedTasks.length + updatedRoom.remainingTasks.length;
      const autoRoomPct =
        taskTotal > 0
          ? Math.round((updatedRoom.completedTasks.length / taskTotal) * 100)
          : updatedRoom.progress;

      const nextRooms: Record<DepartmentId, RoomStatusSnapshot> = {
        ...currentRooms,
        [deptId]: {
          ...updatedRoom,
          progress: autoRoomPct,
          activitySummary:
            updatedRoom.remainingTasks[0] ??
            (updatedRoom.completedTasks[0]
              ? `Completed: ${updatedRoom.completedTasks[0]}`
              : updatedRoom.activitySummary),
        },
      };

      const recalc = recalculateFromRoomStates(nextRooms, {
        preserveBuiltLive: current.status === 'built-live' && current.kind === 'live-product',
      });

      return {
        ...current,
        progress: recalc.overallProgress,
        stage: recalc.stage,
        status: recalc.status,
        completedAtLabel: recalc.status === 'built-live' ? 'Built / Live' : 'In Build',
        activeDepartmentId: recalc.activeDepartmentId,
        roomStates: recalc.roomStates,
        liveActivitySummary: recalc.liveActivitySummary,
        milestones: buildMilestonesFromRoomStates(recalc.roomStates),
        lastEvaluationSource: 'smart-rules',
      };
    });
  };

  const handleToggleTask = (deptId: DepartmentId, task: string, currentlyCompleted: boolean) => {
    applyRoomMutation(deptId, (room) => {
      if (currentlyCompleted) {
        return {
          ...room,
          completedTasks: room.completedTasks.filter((t) => t !== task),
          remainingTasks: [task, ...room.remainingTasks],
        };
      }
      return {
        ...room,
        remainingTasks: room.remainingTasks.filter((t) => t !== task),
        completedTasks: [...room.completedTasks, task],
      };
    });
  };

  const handleAddTask = (deptId: DepartmentId, e: FormEvent) => {
    e.preventDefault();
    const draft = (newTaskDrafts[deptId] ?? '').trim();
    if (!draft) return;
    applyRoomMutation(deptId, (room) => ({
      ...room,
      remainingTasks: [...room.remainingTasks, draft],
    }));
    setNewTaskDrafts((prev) => ({ ...prev, [deptId]: '' }));
  };

  const handleAddBlocker = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newBlocker.trim();
    if (!trimmed) return;
    onUpdateStartup((current) => ({
      ...current,
      blockers: [...(current.blockers ?? []), trimmed],
    }));
    setNewBlocker('');
  };

  const handleRemoveBlocker = (blockerText: string) => {
    onUpdateStartup((current) => ({
      ...current,
      blockers: (current.blockers ?? []).filter((b) => b !== blockerText),
    }));
  };

  const sourceLabel =
    startup.lastEvaluationSource === 'ai-gemini'
      ? 'Gemini AI Evaluated'
      : startup.lastEvaluationSource === 'smart-rules'
        ? 'Smart Rules Evaluated'
        : 'Manual / Baseline';

  return (
    <div data-testid="owner-inspector-tab" className="space-y-5">
      {/* Top Startup Summary Banner */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                  startup.status === 'built-live'
                    ? 'bg-emerald-500/18 border-emerald-400/40 text-emerald-200'
                    : 'bg-amber-400/18 border-amber-300/40 text-amber-100'
                }`}
              >
                {startup.status === 'built-live' ? 'Built / Live' : 'In Build'}
              </span>
              <span className="text-slate-400">{startup.sector}</span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="w-3 h-3" />
                Updated {formatTimestamp(startup.lastUpdatedAt)}
              </span>
              <span className="rounded-md bg-white/[0.06] border border-white/10 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                {sourceLabel}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
              {startup.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{startup.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="inspector-run-ai-btn"
              onClick={onOpenAiEvaluator}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Update Evaluator</span>
            </button>

            <button
              type="button"
              data-testid="inspector-enter-build-room-btn"
              onClick={() => onEnterBuildRoom(startup.id)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white bg-white/[0.08] hover:bg-white/[0.15] border border-white/14 transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>3D Build Room</span>
            </button>

            {startup.websiteUrl ? (
              <a
                href={startup.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-cyan-200 bg-cyan-500/12 hover:bg-cyan-500/20 border border-cyan-400/30 transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{startup.displayDomain ?? 'Live Site'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onOpenShowcase(startup.id)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Live Showcase</span>
              </button>
            )}
          </div>
        </div>

        {/* Key Operational Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/[0.08]">
          <div className="rounded-xl bg-[#0a0d14] border border-white/[0.08] p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Overall Completion</div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                data-testid="inspector-overall-pct"
                className="font-mono text-xl font-semibold text-white tabular-nums"
              >
                {startup.progress}%
              </span>
              <span className="text-[11px] font-medium text-amber-200">{stageSpec.label}</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${startup.progress}%`,
                  backgroundColor: stageSpec.accentHex,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0a0d14] border border-white/[0.08] p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Active Department</div>
            <div className="mt-1 flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeDept.accentHex }}
              />
              <span
                data-testid="inspector-active-dept"
                className="text-sm font-semibold text-white truncate"
              >
                {activeDept.shortName}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-slate-400 truncate">{activeDept.roomLabel}</div>
          </div>

          <div className="rounded-xl bg-[#0a0d14] border border-white/[0.08] p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Milestones & Tasks</div>
            <div className="mt-1 font-mono text-lg font-semibold text-emerald-300 tabular-nums">
              {totalCompletedTasks}
              <span className="text-xs font-normal text-slate-400">
                {' '}
                done · {totalRemainingTasks} left
              </span>
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Click tasks below to auto-recalc</div>
          </div>

          <div className="rounded-xl bg-[#0a0d14] border border-white/[0.08] p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Open Blockers</div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                blockers.length > 0 ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {blockers.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {blockers.length > 0 ? 'Attention needed' : 'Clear pipeline'}
            </div>
          </div>
        </div>

        {/* 5-Stage Lifecycle Track */}
        <div className="grid grid-cols-5 gap-1 sm:gap-1.5 pt-1">
          {LIFECYCLE_STAGES.map((st, idx) => {
            const currentIdx = LIFECYCLE_STAGES.findIndex((s) => s.id === startup.stage);
            const done = idx < currentIdx || startup.progress >= 95;
            const current = idx === currentIdx && !done;
            return (
              <div
                key={st.id}
                className={`rounded-lg px-1 sm:px-2 py-1.5 text-center text-[10px] sm:text-[11px] font-medium border truncate ${
                  current
                    ? 'bg-amber-300/18 border-amber-300/45 text-amber-100'
                    : done
                      ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200'
                      : 'bg-white/[0.03] border-white/[0.07] text-slate-500'
                }`}
              >
                <span className="hidden sm:inline">{st.stepNumber}. </span>
                {st.shortLabel}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Activity Headline + Open Blockers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#111520] border border-white/10 p-4 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            Live Activity Summary
          </div>
          <p
            data-testid="inspector-live-summary"
            className="text-xs sm:text-sm text-slate-100 leading-relaxed"
          >
            {startup.liveActivitySummary}
          </p>
          {startup.rawUpdateLog && (
            <details className="pt-2 border-t border-white/[0.07]">
              <summary className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer">
                View last evaluated raw report
              </summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-[#090c12] border border-white/[0.07] p-2.5 font-mono text-[11px] text-slate-300 max-h-36 overflow-y-auto studio-scroll">
                {startup.rawUpdateLog}
              </pre>
            </details>
          )}
        </div>

        <div className="rounded-2xl bg-[#111520] border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              Blockers & Notes
            </span>
            <span className="text-[11px] text-slate-400">{blockers.length} active</span>
          </div>

          {blockers.length === 0 ? (
            <p className="text-xs text-slate-400">No blockers logged for {startup.name}.</p>
          ) : (
            <ul className="space-y-1.5">
              {blockers.map((blocker) => (
                <li
                  key={blocker}
                  className="flex items-start justify-between gap-2 rounded-xl bg-rose-500/10 border border-rose-400/25 px-3 py-2 text-xs text-rose-100"
                >
                  <span className="leading-relaxed">{blocker}</span>
                  <button
                    type="button"
                    aria-label={`Remove blocker ${blocker}`}
                    onClick={() => handleRemoveBlocker(blocker)}
                    className="text-rose-300/80 hover:text-rose-200 cursor-pointer shrink-0 mt-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAddBlocker} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={newBlocker}
              onChange={(e) => setNewBlocker(e.target.value)}
              placeholder="Add blocker or risk note..."
              className="flex-1 min-w-0 rounded-xl bg-[#0a0d14] border border-white/12 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/50"
            />
            <button
              type="submit"
              disabled={!newBlocker.trim()}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/[0.08] hover:bg-white/[0.15] disabled:opacity-40 border border-white/12 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>
        </div>
      </div>

      {/* Full 5-Room Breakdown (No Details Hidden) */}
      <section aria-label="Room-by-room breakdown" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            5-Room Execution Breakdown
          </h3>
          <span className="text-[11px] text-slate-400">
            Toggle any task to recalculate room &amp; overall progress automatically
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEPARTMENTS.map((dept) => {
            const room = rooms[dept.id];
            const badge = STATUS_BADGE_STYLE[room.status];
            return (
              <div
                key={dept.id}
                data-testid={`inspector-room-${dept.id}`}
                className={`rounded-2xl bg-[#111520] border p-4 flex flex-col justify-between gap-3.5 ${
                  room.status === 'active' ? 'border-amber-300/40' : 'border-white/10'
                }`}
              >
                <div className="space-y-3">
                  {/* Room Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: dept.accentHex }}
                        />
                        <h4 className="text-sm font-semibold text-white truncate">
                          {dept.roomLabel}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{dept.subtitle}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        data-testid={`inspector-room-pct-${dept.id}`}
                        className="font-mono text-xs font-semibold text-white tabular-nums"
                      >
                        {room.progress}%
                      </span>
                      <span
                        data-testid={`inspector-room-status-${dept.id}`}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${room.progress}%`, backgroundColor: dept.accentHex }}
                    />
                  </div>

                  {/* Room Summary & Notes */}
                  <p className="text-xs text-slate-200 leading-relaxed">{room.activitySummary}</p>
                  {room.notes && (
                    <div className="rounded-xl bg-[#0a0d14] border border-white/[0.06] px-3 py-2 text-[11px] text-slate-400">
                      <span className="text-slate-500 font-medium">Notes: </span>
                      {room.notes}
                    </div>
                  )}

                  {/* Completed & Remaining Tasks */}
                  <div className="space-y-2 pt-1">
                    {room.completedTasks.map((task) => (
                      <button
                        key={`done-${task}`}
                        type="button"
                        onClick={() => handleToggleTask(dept.id, task, true)}
                        className="w-full text-left flex items-start gap-2 rounded-lg bg-emerald-500/[0.06] hover:bg-emerald-500/[0.12] border border-emerald-400/15 px-2.5 py-1.5 text-xs text-slate-300 transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="line-through text-slate-400 leading-snug">{task}</span>
                      </button>
                    ))}
                    {room.remainingTasks.map((task) => (
                      <button
                        key={`todo-${task}`}
                        type="button"
                        onClick={() => handleToggleTask(dept.id, task, false)}
                        className="w-full text-left flex items-start gap-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] px-2.5 py-1.5 text-xs text-slate-100 transition-colors cursor-pointer"
                      >
                        <Circle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                        <span className="leading-snug">{task}</span>
                      </button>
                    ))}
                    {room.completedTasks.length === 0 && room.remainingTasks.length === 0 && (
                      <div className="text-[11px] text-slate-500 italic">
                        No room tasks logged yet.
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Add Task */}
                <form
                  onSubmit={(e) => handleAddTask(dept.id, e)}
                  className="flex items-center gap-1.5 pt-2 border-t border-white/[0.07]"
                >
                  <input
                    type="text"
                    value={newTaskDrafts[dept.id] ?? ''}
                    onChange={(e) =>
                      setNewTaskDrafts((prev) => ({ ...prev, [dept.id]: e.target.value }))
                    }
                    placeholder={`Add ${dept.shortName} task...`}
                    className="flex-1 min-w-0 rounded-lg bg-[#0a0d14] border border-white/10 px-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/50"
                  />
                  <button
                    type="submit"
                    disabled={!(newTaskDrafts[dept.id] ?? '').trim()}
                    aria-label={`Add task to ${dept.shortName}`}
                    className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-200 bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-35 border border-white/10 cursor-pointer shrink-0"
                  >
                    + Add
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

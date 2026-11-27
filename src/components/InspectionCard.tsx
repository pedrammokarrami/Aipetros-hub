import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Coffee,
  Cpu,
  Footprints,
  Layout,
  Megaphone,
  Presentation,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { getDepartmentById, getEmployeeSpecById } from '../sim/engine';
import { EMPLOYEES } from '../sim/presets';
import type {
  BuiltStartupRecord,
  DeliverablePreview,
  EmployeeActivity,
  InspectionSelection,
  SimulationState,
} from '../sim/types';

interface InspectionCardProps {
  startup?: BuiltStartupRecord;
  sim: SimulationState;
  selection: InspectionSelection;
  onSelect: (sel: InspectionSelection | null) => void;
}

function getActivityBadge(activity: EmployeeActivity): { label: string; Icon: typeof Activity } {
  switch (activity) {
    case 'typing':
      return { label: 'At Workstation', Icon: Terminal };
    case 'walking':
      return { label: 'Walking Floor', Icon: Footprints };
    case 'whiteboard':
      return { label: 'At Storyboard Wall', Icon: Presentation };
    case 'coffee':
      return { label: 'Coffee Break', Icon: Coffee };
    case 'gesturing':
    default:
      return { label: 'Team Sync', Icon: Activity };
  }
}

function DeliverableVisualPreview({ deliverable }: { deliverable: DeliverablePreview }) {
  if (deliverable.kind === 'architecture') {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
            <Code2 className="w-3.5 h-3.5" />
            {deliverable.title}
          </span>
          <span className="font-mono text-[10px] text-slate-400 truncate">{deliverable.subtitle}</span>
        </div>
        <pre className="rounded-xl bg-[#050810] border border-sky-400/20 p-2.5 font-mono text-[11px] leading-relaxed text-sky-200/95 overflow-x-auto">
          {deliverable.lines.join('\n')}
        </pre>
        {deliverable.metrics && (
          <div className="grid grid-cols-2 gap-2">
            {deliverable.metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-lg bg-white/[0.03] border border-white/[0.08] px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="text-slate-300 truncate">{m.label}</span>
                  <span className={m.status === 'pass' ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                    {m.value}
                  </span>
                </div>
                <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${m.pct ?? 50}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (deliverable.kind === 'wireframe') {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-purple-300">
            <Layout className="w-3.5 h-3.5" />
            {deliverable.title}
          </span>
        </div>
        <div className="rounded-xl bg-[#060812] border border-purple-400/25 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-purple-400/80" />
              <span className="w-2 h-2 rounded-full bg-sky-400/70" />
              <span className="w-2 h-2 rounded-full bg-amber-400/70" />
            </div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-purple-300/80">
              UI Mockup v2.4
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 rounded-lg bg-gradient-to-br from-purple-500/20 via-sky-500/10 to-transparent border border-purple-400/20 h-14 p-2 flex flex-col justify-between">
              <div className="w-2/3 h-1.5 rounded bg-purple-300/50" />
              <div className="flex items-end gap-1 h-6">
                <span className="flex-1 h-3 rounded-sm bg-sky-400/45" />
                <span className="flex-1 h-5 rounded-sm bg-purple-400/60" />
                <span className="flex-1 h-4 rounded-sm bg-sky-400/55" />
                <span className="flex-1 h-6 rounded-sm bg-amber-400/60" />
              </div>
            </div>
            <div className="rounded-lg bg-white/[0.04] border border-white/10 h-14 p-2 flex flex-col justify-between">
              <div className="w-full h-1.5 rounded bg-white/25" />
              <div className="w-4/5 h-1.5 rounded bg-white/15" />
              <div className="w-full h-3 rounded bg-purple-400/35" />
            </div>
          </div>
          {deliverable.palette && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-slate-400">Token Palette</span>
              <div className="flex items-center gap-1.5">
                {deliverable.palette.map((hex) => (
                  <span
                    key={hex}
                    title={hex}
                    className="w-4 h-4 rounded-md border border-white/25"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-300">{deliverable.lines[0]}</p>
      </div>
    );
  }

  if (deliverable.kind === 'campaign') {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
            <Megaphone className="w-3.5 h-3.5" />
            {deliverable.title}
          </span>
          <span className="text-[10px] font-mono text-emerald-300/90">{deliverable.subtitle}</span>
        </div>
        <div className="rounded-xl bg-emerald-500/[0.07] border border-emerald-400/25 p-3">
          <div className="text-[10px] uppercase tracking-wider text-emerald-300/80 mb-1">
            Live Ad Creative Copy
          </div>
          <p className="text-xs font-medium text-white leading-snug">{deliverable.lines[0]}</p>
        </div>
        {deliverable.metrics && (
          <div className="space-y-1.5">
            {deliverable.metrics.map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{m.label}</span>
                  <span className="font-mono font-semibold text-emerald-300 tabular-nums">{m.value}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-300"
                    style={{ width: `${m.pct ?? 50}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (deliverable.kind === 'diagnostics') {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            {deliverable.title}
          </span>
          <span className="font-mono text-[10px] text-slate-400">{deliverable.subtitle}</span>
        </div>
        <div className="space-y-1.5">
          {deliverable.metrics?.map((m) => {
            const passed = m.status === 'pass';
            return (
              <div
                key={m.label}
                className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/[0.08] px-2.5 py-2 text-[11px]"
              >
                <span className="inline-flex items-center gap-2 text-slate-200 truncate">
                  {passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <span className="truncate">{m.label}</span>
                </span>
                <span
                  className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    passed
                      ? 'bg-emerald-400/15 text-emerald-300'
                      : 'bg-amber-400/15 text-amber-300'
                  }`}
                >
                  {m.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
          <Cpu className="w-3.5 h-3.5" />
          {deliverable.title}
        </span>
        <span className="font-mono text-[10px] text-slate-400">{deliverable.subtitle}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">{deliverable.lines[0]}</p>
      {deliverable.metrics && (
        <div className="space-y-1.5">
          {deliverable.metrics.map((m) => (
            <div key={m.label} className="flex items-center gap-2 text-[11px]">
              <span className="w-16 text-slate-300 shrink-0">{m.label}</span>
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${m.pct ?? 0}%`,
                    backgroundColor: m.value === 'Done' ? '#10b981' : '#f59e0b',
                  }}
                />
              </div>
              <span
                className={`w-12 text-right font-mono text-[10px] ${
                  m.value === 'Active'
                    ? 'text-amber-300 font-semibold'
                    : m.value === 'Done'
                      ? 'text-emerald-300'
                      : 'text-slate-500'
                }`}
              >
                {m.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function InspectionCard({ startup, sim, selection, onSelect }: InspectionCardProps) {
  if (selection.kind === 'employee') {
    const spec = getEmployeeSpecById(selection.id);
    const runtime = sim.employees[selection.id];
    if (!spec || !runtime) return null;
    const dept = getDepartmentById(spec.departmentId);
    const { label: activityLabel, Icon: ActivityIcon } = getActivityBadge(runtime.activity);

    return (
      <aside
        data-testid="inspection-card"
        className="fixed z-30 right-3 left-3 bottom-3 sm:left-auto sm:top-[116px] sm:bottom-auto sm:w-[364px] max-h-[calc(100vh-8.5rem)] overflow-y-auto studio-scroll glass-surface rounded-2xl p-4 sm:p-5 text-slate-100"
      >
        {/* Header: Employee Name & Role */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect({ kind: 'department', id: dept.id })}
              className="text-[10px] font-semibold uppercase tracking-wider mb-1 inline-flex items-center gap-1.5 hover:underline cursor-pointer"
              style={{ color: dept.accentHex }}
            >
              <span>{dept.roomLabel}</span>
            </button>
            <h2 data-testid="inspected-name" className="text-base font-semibold tracking-tight text-white truncate">
              {spec.name}
            </h2>
            <p className="text-xs text-slate-400 truncate">{spec.role}</p>
          </div>
          <button
            type="button"
            data-testid="close-inspection-btn"
            onClick={() => onSelect(null)}
            aria-label="Close inspection panel"
            className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Doing Right Now */}
        <section data-testid="section-doing-now" className="mt-4 rounded-xl bg-white/[0.04] border border-white/[0.08] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              1. Doing right now
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.08] text-slate-100">
              <ActivityIcon className="w-3 h-3" style={{ color: dept.accentHex }} />
              {runtime.shortStatus}
            </span>
          </div>

          <p data-testid="inspected-task" className="text-xs leading-relaxed text-slate-100">
            {runtime.taskLabel}
          </p>

          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{activityLabel}</span>
            <span className="font-mono font-semibold text-white tabular-nums">{runtime.progress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${runtime.progress}%`,
                backgroundColor: dept.accentHex,
              }}
            />
          </div>
        </section>

        {/* 2. Produced Artifact / Output */}
        <section data-testid="section-produced" className="mt-3.5 pt-3.5 border-t border-white/10">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            2. Artifact produced
          </div>
          <DeliverableVisualPreview deliverable={runtime.deliverable} />
        </section>

        {/* 3. What Happens Next */}
        <section
          data-testid="section-what-next"
          className="mt-3.5 rounded-xl bg-amber-300/[0.07] border border-amber-300/25 p-3 space-y-1"
        >
          <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            <ArrowRight className="w-3 h-3" />
            <span>3. What happens next</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-200">{runtime.nextStep}</p>
        </section>
      </aside>
    );
  }

  // Department Inspection View (same crisp 3-section storytelling structure)
  const dept = getDepartmentById(selection.id);
  const deptPct = sim.departmentProgress[dept.id];
  const deptEmployees = EMPLOYEES.filter((e) => e.departmentId === dept.id);
  const leadEmp = deptEmployees[0];
  const leadDeliverable = leadEmp ? sim.employees[leadEmp.id]?.deliverable : null;
  const isDrivingStage = sim.activeDepartmentId === dept.id;
  const persistedRoom = startup?.roomStates?.[dept.id];

  const roomHighlight =
    persistedRoom?.activitySummary ||
    (dept.id === 'engineering'
      ? `Prototype Workbench: ${sim.metrics.prototypePieces}/12 Hardware Parts Built`
      : dept.id === 'qa'
        ? `QA Device Lab: ${sim.metrics.testsPassing}/${sim.metrics.testsTotal} Checks Passing`
        : dept.id === 'marketing'
          ? `Analytics TV Dashboard: ${sim.metrics.campaignCtr.toFixed(1)}% Live Conversion CTR`
          : dept.id === 'design'
            ? `Drawing Tablets, Swatch Board & 4K App Display Active`
            : `Conference Table & Kanban Storyboard Leading Startup Plan`);

  return (
    <aside
      data-testid="inspection-card"
      className="fixed z-30 right-3 left-3 bottom-3 sm:left-auto sm:top-[116px] sm:bottom-auto sm:w-[372px] max-h-[calc(100vh-8.5rem)] overflow-y-auto studio-scroll glass-surface rounded-2xl p-4 sm:p-5 text-slate-100"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: dept.accentHex }}
            >
              Room {dept.stepNumber} of 5
            </span>
            {isDrivingStage && (
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-300/20 text-amber-200">
                Active Stage
              </span>
            )}
          </div>
          <h2 data-testid="inspected-name" className="text-base font-semibold tracking-tight text-white truncate">
            {dept.roomLabel}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{dept.subtitle}</p>
        </div>
        <button
          type="button"
          data-testid="close-inspection-btn"
          onClick={() => onSelect(null)}
          aria-label="Close inspection panel"
          className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 1. Doing Right Now */}
      <section data-testid="section-doing-now" className="mt-4 rounded-xl bg-white/[0.04] border border-white/[0.08] p-3 space-y-2.5">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <span>1. Doing right now</span>
          <span className="font-mono text-xs text-white tabular-nums">{deptPct}%</span>
        </div>
        <div className="text-xs text-slate-200">{roomHighlight}</div>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${deptPct}%`, backgroundColor: dept.accentHex }}
          />
        </div>

        {persistedRoom &&
          (persistedRoom.completedTasks.length > 0 || persistedRoom.remainingTasks.length > 0) && (
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
              <span>
                {persistedRoom.completedTasks.length} completed · {persistedRoom.remainingTasks.length} remaining
              </span>
              <span className="uppercase font-semibold text-amber-200">{persistedRoom.status}</span>
            </div>
          )}

        {/* Clickable Team Members Inside Room */}
        <div className="pt-1 space-y-1.5">
          {deptEmployees.map((emp) => {
            const runtime = sim.employees[emp.id];
            if (!runtime) return null;
            return (
              <button
                key={emp.id}
                type="button"
                data-testid={`inspect-emp-${emp.id}`}
                onClick={() => onSelect({ kind: 'employee', id: emp.id })}
                className="w-full text-left rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 px-2.5 py-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">{emp.name}</span>
                  <span
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/[0.07] shrink-0"
                    style={{ color: dept.accentHex }}
                  >
                    {runtime.shortStatus}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 truncate mt-1">{runtime.taskLabel}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Artifact Produced */}
      {leadDeliverable && (
        <section data-testid="section-produced" className="mt-3.5 pt-3.5 border-t border-white/10">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            2. Artifact produced
          </div>
          <DeliverableVisualPreview deliverable={leadDeliverable} />
        </section>
      )}

      {/* 3. What Happens Next */}
      <section
        data-testid="section-what-next"
        className="mt-3.5 rounded-xl bg-amber-300/[0.07] border border-amber-300/25 p-3 space-y-1"
      >
        <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
          <ArrowRight className="w-3 h-3" />
          <span>3. What happens next</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-200">{dept.nextHandoff}</p>
      </section>
    </aside>
  );
}

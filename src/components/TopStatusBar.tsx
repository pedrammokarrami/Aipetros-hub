import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  Globe,
  ListChecks,
  Navigation,
  SlidersHorizontal,
  Users,
  Wallet,
} from 'lucide-react';
import { formatCompactCurrency, formatCompactNumber, getDepartmentById } from '../sim/engine';
import { LIFECYCLE_STAGES } from '../sim/presets';
import type { BuiltStartupRecord, DepartmentId, SimulationState } from '../sim/types';

interface TopStatusBarProps {
  startup: BuiltStartupRecord;
  sim: SimulationState;
  activeDept: DepartmentId;
  hoverLabel: string | null;
  justCompleted: boolean;
  autoFollow: boolean;
  onBackToHub: () => void;
  onToggleAutoFollow: () => void;
  onSelectStageDepartment: (deptId: DepartmentId) => void;
  onOpenLiveShowcase: () => void;
  onOpenOwnerPanel: () => void;
}

export function TopStatusBar({
  startup,
  sim,
  activeDept,
  hoverLabel,
  justCompleted,
  autoFollow,
  onBackToHub,
  onToggleAutoFollow,
  onSelectStageDepartment,
  onOpenLiveShowcase,
  onOpenOwnerPanel,
}: TopStatusBarProps) {
  const isLiveProduct = startup.kind === 'live-product';
  const isBuiltLive = startup.status === 'built-live';
  const stageIdx = LIFECYCLE_STAGES.findIndex((s) => s.id === sim.currentStage);
  const currentStageSpec = LIFECYCLE_STAGES[Math.max(0, stageIdx)];
  const activeDeptSpec = getDepartmentById(activeDept);
  const overallPct = Math.round(sim.metrics.overallProgress);
  const isCompleted = overallPct >= 100 || isBuiltLive;

  return (
    <header className="fixed top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 z-20 pointer-events-none flex flex-col items-center gap-2">
      <div className="glass-surface pointer-events-auto w-full max-w-6xl rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 space-y-2">
        {/* Top Row: Back to Hub + Selected Startup Name + Live Metrics + Actions */}
        <div className="flex items-center justify-between gap-2">
          {/* Left: Back to Startups Hub + Startup Name */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="back-to-hub-btn"
              onClick={onBackToHub}
              title="Back to Startups Hub"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Back to Startups Hub</span>
              <span className="sm:hidden">Hub</span>
            </button>

            <div className="hidden sm:block w-px h-5 bg-white/12 shrink-0" />

            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: isBuiltLive ? '#10b981' : currentStageSpec.accentHex,
                }}
              />
              <span
                data-testid="active-venture-name"
                className="text-xs sm:text-sm font-semibold tracking-tight text-white truncate"
              >
                {startup.name}
              </span>
              {isBuiltLive ? (
                <span
                  data-testid="workspace-status-badge"
                  className="hidden md:inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 shrink-0"
                >
                  Built / Live
                </span>
              ) : (
                <span
                  data-testid="overall-completion-pct"
                  className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-400/15 border border-amber-300/30 text-amber-200 tabular-nums shrink-0"
                >
                  In Build · {overallPct}%
                </span>
              )}
            </div>
          </div>

          {/* Center-Right: Live Counters (Desktop lg+) */}
          {isLiveProduct ? (
            <div className="hidden lg:flex items-center gap-3.5 text-xs shrink-0">
              <div className="flex items-center gap-1.5 text-emerald-300">
                <Globe className="w-3.5 h-3.5" />
                <span className="font-mono text-xs font-medium">
                  {startup.websiteUrl && startup.displayDomain
                    ? startup.displayDomain
                    : startup.sector}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3 border-l border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Active</span>
                <span
                  data-testid="active-room-indicator"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: activeDeptSpec.accentHex }}
                  />
                  {activeDeptSpec.shortName}
                </span>
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-3.5 text-xs shrink-0">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-300" />
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 leading-none">
                    Users
                  </div>
                  <div
                    data-testid="live-users"
                    className="font-mono text-xs font-semibold text-sky-300 tabular-nums leading-tight"
                  >
                    {formatCompactNumber(sim.metrics.activeUsers)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pl-3 border-l border-white/10">
                <Wallet className="w-3.5 h-3.5 text-emerald-300" />
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 leading-none">
                    MRR
                  </div>
                  <div
                    data-testid="live-mrr"
                    className="font-mono text-xs font-semibold text-emerald-300 tabular-nums leading-tight"
                  >
                    {formatCompactCurrency(sim.metrics.monthlyRevenue)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pl-3 border-l border-white/10">
                <ListChecks className="w-3.5 h-3.5 text-slate-300" />
                <div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-400 leading-none">
                    Tasks
                  </div>
                  <div
                    data-testid="live-tasks"
                    className="font-mono text-xs font-semibold text-white tabular-nums leading-tight"
                  >
                    {sim.metrics.completedTasks}/{sim.metrics.totalTasks}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Right: Auto-Follow + Live Site */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="auto-follow-toggle"
              aria-pressed={autoFollow}
              onClick={onToggleAutoFollow}
              title={
                autoFollow
                  ? 'Auto-Follow Active Room is ON (click to pause)'
                  : 'Auto-Follow Active Room is OFF (click to follow active stage)'
              }
              className={`inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                autoFollow
                  ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-400/22'
                  : 'bg-white/[0.05] border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/[0.1]'
              }`}
            >
              <Navigation className="w-3 h-3 shrink-0" />
              <span className="hidden md:inline">Auto-Follow</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  autoFollow ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
            </button>

            <button
              type="button"
              data-testid="workspace-owner-panel-btn"
              onClick={onOpenOwnerPanel}
              title="Open Owner Control Panel"
              aria-label="Open Owner Control Panel"
              className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3 text-cyan-300 shrink-0" />
              <span className="hidden xl:inline">Owner Panel</span>
            </button>

            {startup.websiteUrl ? (
              <a
                href={startup.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="workspace-live-site-btn"
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors"
              >
                <span>Live Site</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : (
              <button
                type="button"
                data-testid="workspace-live-site-btn"
                onClick={onOpenLiveShowcase}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>Live Site</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Single-Line Info Row (Mobile / Tablet < lg) */}
        <div className="flex lg:hidden items-center justify-between gap-2 text-[10px] text-slate-300 tabular-nums whitespace-nowrap pt-1 border-t border-white/[0.06]">
          {isLiveProduct ? (
            <>
              <span className="font-mono text-emerald-300">
                {startup.websiteUrl && startup.displayDomain
                  ? startup.displayDomain
                  : startup.completedAtLabel}
              </span>
              <span className="text-slate-200 font-medium">
                Active: {activeDeptSpec.shortName} ({activeDeptSpec.roomLabel})
              </span>
            </>
          ) : (
            <>
              <span data-testid="live-users-mobile" className="font-mono text-sky-300">
                Users {formatCompactNumber(sim.metrics.activeUsers)}
              </span>
              <span data-testid="live-mrr-mobile" className="font-mono text-emerald-300">
                MRR {formatCompactCurrency(sim.metrics.monthlyRevenue)}
              </span>
              <span data-testid="live-tasks-mobile" className="font-mono text-slate-100">
                Tasks {sim.metrics.completedTasks}/{sim.metrics.totalTasks}
              </span>
              <span className="text-amber-200 font-medium">{activeDeptSpec.shortName}</span>
            </>
          )}
        </div>

        {/* Row 2: 5-Stage Storyboard Stepper (1. Idea -> 2. Plan -> 3. Build -> 4. Growth -> 5. Launch) */}
        <div
          data-testid="storyboard-stepper"
          className="flex items-center gap-2 pt-1.5 border-t border-white/[0.08]"
        >
          <div className="grid grid-cols-5 gap-1 sm:gap-1.5 flex-1 min-w-0">
            {LIFECYCLE_STAGES.map((st, idx) => {
              const isDone = idx < stageIdx || isCompleted;
              const isCurrent = idx === stageIdx && !isCompleted;
              const isSelectedRoom = activeDept === st.activeDepartmentId;
              return (
                <button
                  key={st.id}
                  type="button"
                  data-testid={`stage-step-${st.id}`}
                  data-state={isDone ? 'done' : isCurrent ? 'active' : 'upcoming'}
                  onClick={() => onSelectStageDepartment(st.activeDepartmentId)}
                  className={`flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 rounded-lg px-1 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-medium border transition-colors cursor-pointer min-w-0 ${
                    isSelectedRoom
                      ? 'bg-amber-300/18 border-amber-300/55 text-white'
                      : isCurrent
                        ? 'bg-amber-300/10 border-amber-300/35 text-white'
                        : isDone
                          ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-200 hover:bg-emerald-500/15'
                          : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`hidden sm:flex w-4 h-4 rounded-full items-center justify-center text-[9px] font-mono font-bold shrink-0 ${
                      isDone
                        ? 'bg-emerald-400/25 text-emerald-300'
                        : isCurrent || isSelectedRoom
                          ? 'bg-amber-300 text-slate-950'
                          : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {isDone ? <Check className="w-2.5 h-2.5" /> : st.stepNumber}
                  </span>
                  <span className="sm:hidden font-mono text-[9px] font-bold opacity-80 shrink-0">
                    {st.stepNumber}.
                  </span>
                  <span className="truncate">{st.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Overall Progress Track (sm+) */}
          {!isBuiltLive && (
            <div className="hidden sm:flex items-center gap-2 w-28 shrink-0">
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${overallPct}%`,
                    backgroundColor: isCompleted ? '#10b981' : currentStageSpec.accentHex,
                  }}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-slate-200 tabular-nums w-8 text-right">
                {overallPct}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Completion Banner when a Studio Startup reaches 100% */}
      {justCompleted && !isLiveProduct && (
        <div
          data-testid="shipped-banner"
          className="glass-surface-subtle pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded-xl px-3.5 py-2 border border-emerald-400/35 text-xs text-slate-100 max-w-full"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-center sm:text-left">
            <strong className="text-white">{startup.name}</strong> reached 100% in the Build Room.
          </span>
          <button
            type="button"
            data-testid="open-shipped-showcase-btn"
            onClick={onOpenLiveShowcase}
            className="rounded-lg px-3 py-1 text-[11px] font-semibold bg-emerald-400/25 hover:bg-emerald-400/35 text-emerald-100 border border-emerald-400/40 transition-colors cursor-pointer shrink-0"
          >
            Open Live Site
          </button>
        </div>
      )}

      {/* Subtle Hover Tooltip */}
      {hoverLabel && !justCompleted && (
        <div className="glass-surface-subtle px-3 py-1 rounded-full text-[11px] font-medium text-slate-200 tracking-tight hidden sm:block">
          {hoverLabel}
        </div>
      )}
    </header>
  );
}

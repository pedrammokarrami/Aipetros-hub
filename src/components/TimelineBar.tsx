import { Compass, Pause, Play } from 'lucide-react';
import { DEPARTMENTS } from '../sim/presets';
import type { DepartmentId, InspectionSelection, SimSpeed } from '../sim/types';

interface TimelineBarProps {
  paused: boolean;
  speed: SimSpeed;
  selection: InspectionSelection | null;
  activeDepartmentId: DepartmentId;
  hideOnMobile: boolean;
  onTogglePause: () => void;
  onSetSpeed: (speed: SimSpeed) => void;
  onFocusOverview: () => void;
  onFocusDepartment: (id: DepartmentId) => void;
}

const SPEEDS: SimSpeed[] = [1, 2, 5];

export function TimelineBar({
  paused,
  speed,
  selection,
  activeDepartmentId,
  hideOnMobile,
  onTogglePause,
  onSetSpeed,
  onFocusOverview,
  onFocusDepartment,
}: TimelineBarProps) {
  const selectedDeptId = selection?.kind === 'department' ? selection.id : null;

  return (
    <nav
      data-testid="timeline-bar"
      aria-label="Playback speed and room navigation"
      className={`fixed bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 z-20 pointer-events-none flex justify-center ${
        hideOnMobile ? 'hidden sm:flex' : 'flex'
      }`}
    >
      <div className="glass-surface pointer-events-auto w-full sm:w-auto max-w-full rounded-2xl px-2 py-1.5 sm:px-2.5 sm:py-1.5 flex flex-col sm:flex-row sm:items-center gap-1.5">
        {/* Controls Row: ONLY Pause/Play + Speed (1x, 2x, 5x) + Overview */}
        <div className="flex items-center justify-between sm:justify-start gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="sim-pause-toggle"
              onClick={onTogglePause}
              aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
              className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                paused
                  ? 'bg-amber-400/20 border-amber-400/45 text-amber-300'
                  : 'bg-white/[0.06] border-white/10 text-white hover:bg-white/[0.12]'
              }`}
            >
              {paused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <div className="flex items-center rounded-xl bg-white/[0.04] border border-white/[0.08] p-0.5 shrink-0">
              {SPEEDS.map((s) => {
                const active = speed === s;
                return (
                  <button
                    key={s}
                    type="button"
                    data-testid={`sim-speed-${s}x`}
                    onClick={() => onSetSpeed(s)}
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-300/20 text-amber-200 border border-amber-300/35'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {s}x
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden sm:block w-px h-5 bg-white/12 mx-0.5 shrink-0" />

          <button
            type="button"
            data-testid="jump-overview"
            onClick={onFocusOverview}
            title="Full floor overview"
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
              !selection
                ? 'bg-white/15 text-white border border-white/20'
                : 'text-slate-300 hover:bg-white/[0.07] border border-transparent'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-sky-300" />
            <span>Overview</span>
          </button>
        </div>

        <div className="hidden sm:block w-px h-5 bg-white/12 mx-0.5 shrink-0" />

        {/* 5 Department Jump Buttons: Planner, Dev, Design, Growth, QA */}
        <div className="grid grid-cols-5 sm:flex sm:items-center gap-1 min-w-0">
          {DEPARTMENTS.map((dept) => {
            const isSelected = selectedDeptId === dept.id;
            const isStageActive = activeDepartmentId === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                data-testid={`jump-${dept.id}`}
                onClick={() => onFocusDepartment(dept.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-1.5 sm:px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-white/16 text-white border border-white/25'
                    : isStageActive
                      ? 'bg-amber-300/12 text-amber-100 border border-amber-300/35'
                      : 'text-slate-300 hover:bg-white/[0.07] border border-transparent'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full hidden sm:inline-block"
                  style={{ backgroundColor: dept.accentHex }}
                />
                <span className="truncate">{dept.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

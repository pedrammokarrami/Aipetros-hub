import { useEffect, useState, type FormEvent } from 'react';
import { Calculator, Check, Save, Trash2 } from 'lucide-react';
import { DEPARTMENTS, LIFECYCLE_STAGES } from '../../sim/presets';
import {
  buildDefaultRoomStates,
  buildMilestonesFromRoomStates,
  recalculateFromRoomStates,
} from '../../sim/progressEvaluator';
import type {
  BuiltStartupRecord,
  DepartmentId,
  LifecycleStageId,
  RoomStatusSnapshot,
  StartupStatus,
  StartupTheme,
} from '../../sim/types';
import { extractDomainLabel, normalizeWebsiteUrl } from '../../sim/ventures';
import { STARTUP_THEME_OPTIONS } from '../StartupCardBackdrop';

interface StartupEditorTabProps {
  startup: BuiltStartupRecord;
  canDelete: boolean;
  onSaveStartup: (updater: (current: BuiltStartupRecord) => BuiltStartupRecord) => void;
  onDeleteStartup: (startupId: string) => void;
}

export function StartupEditorTab({
  startup,
  canDelete,
  onSaveStartup,
  onDeleteStartup,
}: StartupEditorTabProps) {
  const [name, setName] = useState(startup.name);
  const [tagline, setTagline] = useState(startup.tagline);
  const [pitch, setPitch] = useState(startup.pitch);
  const [sector, setSector] = useState(startup.sector);
  const [status, setStatus] = useState<StartupStatus>(startup.status);
  const [theme, setTheme] = useState<StartupTheme>(startup.theme);
  const [websiteUrl, setWebsiteUrl] = useState(startup.websiteUrl ?? '');
  const [stage, setStage] = useState<LifecycleStageId>(startup.stage);
  const [activeDepartmentId, setActiveDepartmentId] = useState<DepartmentId>(
    startup.activeDepartmentId
  );
  const [liveActivitySummary, setLiveActivitySummary] = useState(
    startup.liveActivitySummary ?? ''
  );
  const [activeUsers, setActiveUsers] = useState(String(startup.metrics.activeUsers));
  const [monthlyRevenue, setMonthlyRevenue] = useState(String(startup.metrics.monthlyRevenue));
  const [roomDrafts, setRoomDrafts] = useState<Record<DepartmentId, RoomStatusSnapshot>>(
    () => startup.roomStates ?? buildDefaultRoomStates(startup)
  );
  const [urlError, setUrlError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Reset form cleanly when user switches selected startup
  useEffect(() => {
    setName(startup.name);
    setTagline(startup.tagline);
    setPitch(startup.pitch);
    setSector(startup.sector);
    setStatus(startup.status);
    setTheme(startup.theme);
    setWebsiteUrl(startup.websiteUrl ?? '');
    setStage(startup.stage);
    setActiveDepartmentId(startup.activeDepartmentId);
    setLiveActivitySummary(startup.liveActivitySummary ?? '');
    setActiveUsers(String(startup.metrics.activeUsers));
    setMonthlyRevenue(String(startup.metrics.monthlyRevenue));
    setRoomDrafts(startup.roomStates ?? buildDefaultRoomStates(startup));
    setUrlError(null);
    setSavedNotice(false);
    setConfirmDelete(false);
  }, [startup.id, startup.lastUpdatedAt]);

  const handleAutoCalcFromRooms = () => {
    const recalc = recalculateFromRoomStates(roomDrafts, {
      preserveBuiltLive: status === 'built-live',
    });
    setRoomDrafts(recalc.roomStates);
    setStage(recalc.stage);
    setStatus(recalc.status);
    setActiveDepartmentId(recalc.activeDepartmentId);
    setLiveActivitySummary(recalc.liveActivitySummary);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const trimmedUrl = websiteUrl.trim();
    const normalizedUrl = trimmedUrl ? normalizeWebsiteUrl(trimmedUrl) : undefined;
    if (trimmedUrl && !normalizedUrl) {
      setUrlError('Enter a valid http:// or https:// website URL.');
      return;
    }
    setUrlError(null);

    const recalc = recalculateFromRoomStates(roomDrafts, {
      preserveBuiltLive: status === 'built-live',
      preferredActiveDept: activeDepartmentId,
    });

    onSaveStartup((current) => ({
      ...current,
      name: trimmedName,
      tagline: tagline.trim() || current.tagline,
      pitch: pitch.trim() || tagline.trim() || current.pitch,
      sector: sector.trim() || current.sector,
      status,
      completedAtLabel: status === 'built-live' ? 'Built / Live' : 'In Build',
      theme,
      websiteUrl: normalizedUrl,
      displayDomain: normalizedUrl
        ? extractDomainLabel(normalizedUrl)
        : current.kind === 'live-product'
          ? 'Built / Live Showcase'
          : undefined,
      stage,
      progress: recalc.overallProgress,
      activeDepartmentId,
      roomStates: recalc.roomStates,
      milestones: buildMilestonesFromRoomStates(recalc.roomStates),
      liveActivitySummary: liveActivitySummary.trim() || recalc.liveActivitySummary,
      lastEvaluationSource: 'manual',
      metrics: {
        ...current.metrics,
        activeUsers: Math.max(0, Math.round(Number(activeUsers) || 0)),
        monthlyRevenue: Math.max(0, Math.round(Number(monthlyRevenue) || 0)),
      },
    }));

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <form data-testid="owner-edit-tab" onSubmit={handleSubmit} className="space-y-5">
      {/* Identity & Metadata */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Startup Identity &amp; Live Link</h3>
          {savedNotice && (
            <span
              data-testid="edit-saved-notice"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium bg-emerald-500/18 border border-emerald-400/35 text-emerald-200"
            >
              <Check className="w-3 h-3" />
              Saved to Hub &amp; Build Room
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-startup-name" className="block text-xs font-medium text-slate-300 mb-1">
              Startup Name *
            </label>
            <input
              id="edit-startup-name"
              data-testid="edit-startup-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-300/60"
            />
          </div>

          <div>
            <label htmlFor="edit-startup-sector" className="block text-xs font-medium text-slate-300 mb-1">
              Sector / Category
            </label>
            <input
              id="edit-startup-sector"
              data-testid="edit-startup-sector"
              type="text"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-300/60"
            />
          </div>
        </div>

        <div>
          <label htmlFor="edit-startup-tagline" className="block text-xs font-medium text-slate-300 mb-1">
            Short Tagline / Pitch
          </label>
          <input
            id="edit-startup-tagline"
            data-testid="edit-startup-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-300/60"
          />
        </div>

        <div>
          <label htmlFor="edit-startup-pitch" className="block text-xs font-medium text-slate-300 mb-1">
            Full Description
          </label>
          <textarea
            id="edit-startup-pitch"
            rows={2}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-300/60"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="edit-startup-url" className="block text-xs font-medium text-slate-300 mb-1">
              Live Site URL
            </label>
            <input
              id="edit-startup-url"
              data-testid="edit-startup-url"
              type="text"
              value={websiteUrl}
              onChange={(e) => {
                setWebsiteUrl(e.target.value);
                setUrlError(null);
              }}
              placeholder="https://example.com"
              className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
            />
            {urlError && <p className="text-[11px] text-rose-300 mt-1">{urlError}</p>}
          </div>

          <div>
            <label htmlFor="edit-startup-status" className="block text-xs font-medium text-slate-300 mb-1">
              Status
            </label>
            <select
              id="edit-startup-status"
              data-testid="edit-startup-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as StartupStatus)}
              className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-300/60"
            >
              <option value="in-build">In Build</option>
              <option value="built-live">Built / Live</option>
            </select>
          </div>

          <div>
            <label htmlFor="edit-startup-stage" className="block text-xs font-medium text-slate-300 mb-1">
              Lifecycle Stage
            </label>
            <select
              id="edit-startup-stage"
              data-testid="edit-startup-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as LifecycleStageId)}
              className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-300/60"
            >
              {LIFECYCLE_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visual Backdrop Theme */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-300">
            Card Visual Backdrop Theme
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {STARTUP_THEME_OPTIONS.map((opt) => {
              const selected = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`edit-theme-${opt.id}`}
                  onClick={() => setTheme(opt.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-white/[0.14] border-white/40 text-white'
                      : 'bg-[#090c12] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: opt.swatchGradient }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Dept + Live Activity + Optional Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="edit-active-dept" className="block text-xs font-medium text-slate-300 mb-1">
              Active Department
            </label>
            <select
              id="edit-active-dept"
              value={activeDepartmentId}
              onChange={(e) => setActiveDepartmentId(e.target.value as DepartmentId)}
              className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-300/60"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.roomLabel} ({dept.shortName})
                </option>
              ))}
            </select>
          </div>

          {startup.kind !== 'live-product' && (
            <>
              <div>
                <label htmlFor="edit-users" className="block text-xs font-medium text-slate-300 mb-1">
                  Active Users
                </label>
                <input
                  id="edit-users"
                  type="number"
                  min={0}
                  value={activeUsers}
                  onChange={(e) => setActiveUsers(e.target.value)}
                  className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-amber-300/60"
                />
              </div>
              <div>
                <label htmlFor="edit-mrr" className="block text-xs font-medium text-slate-300 mb-1">
                  Monthly Revenue (USD)
                </label>
                <input
                  id="edit-mrr"
                  type="number"
                  min={0}
                  value={monthlyRevenue}
                  onChange={(e) => setMonthlyRevenue(e.target.value)}
                  className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-amber-300/60"
                />
              </div>
            </>
          )}
        </div>

        <div>
          <label htmlFor="edit-live-summary" className="block text-xs font-medium text-slate-300 mb-1">
            Live Activity Summary
          </label>
          <input
            id="edit-live-summary"
            type="text"
            value={liveActivitySummary}
            onChange={(e) => setLiveActivitySummary(e.target.value)}
            className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-300/60"
          />
        </div>
      </div>

      {/* Room-by-Room Progress & Notes */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Room Progress &amp; Notes</h3>
            <p className="text-xs text-slate-400">
              Overall progress and stage compute automatically from room values on save.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAutoCalcFromRooms}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-cyan-200 bg-cyan-500/12 hover:bg-cyan-500/20 border border-cyan-400/30 cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Auto-Sync Stage</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {DEPARTMENTS.map((dept) => {
            const room = roomDrafts[dept.id];
            return (
              <div
                key={dept.id}
                className="rounded-xl bg-[#090c12] border border-white/10 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{dept.roomLabel}</span>
                  <span className="font-mono text-xs font-semibold text-amber-200 tabular-nums">
                    {room.progress}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label={`${dept.roomLabel} completion percentage`}
                  value={room.progress}
                  onChange={(e) => {
                    const nextPct = Number(e.target.value);
                    setRoomDrafts((prev) => ({
                      ...prev,
                      [dept.id]: { ...prev[dept.id], progress: nextPct },
                    }));
                  }}
                  className="w-full accent-amber-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={room.notes}
                  onChange={(e) => {
                    const nextNotes = e.target.value;
                    setRoomDrafts((prev) => ({
                      ...prev,
                      [dept.id]: { ...prev[dept.id], notes: nextNotes },
                    }));
                  }}
                  placeholder={`Room notes for ${dept.shortName}...`}
                  className="w-full rounded-lg bg-[#111520] border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-300/50"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Save & Danger Zone */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        {canDelete ? (
          confirmDelete ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-rose-500/12 border border-rose-400/35 px-3 py-2">
              <span className="text-xs text-rose-100">Delete &ldquo;{startup.name}&rdquo;?</span>
              <button
                type="button"
                data-testid="confirm-delete-startup-btn"
                onClick={() => onDeleteStartup(startup.id)}
                className="rounded-lg bg-rose-500 hover:bg-rose-400 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg bg-white/10 hover:bg-white/15 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="delete-startup-btn"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Startup</span>
            </button>
          )
        ) : (
          <span className="text-xs text-slate-500">At least one startup must remain in the Hub.</span>
        )}

        <button
          type="submit"
          data-testid="save-startup-edits-btn"
          className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Changes</span>
        </button>
      </div>
    </form>
  );
}

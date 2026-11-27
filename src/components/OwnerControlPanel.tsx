import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Database,
  LayoutDashboard,
  Lock,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { getDepartmentById } from '../sim/engine';
import type { BuiltStartupRecord, StartupTheme } from '../sim/types';
import type { NewStartupInput } from '../sim/ventures';
import { STARTUP_THEME_OPTIONS, getStartupThemeMeta } from './StartupCardBackdrop';
import { AiProgressEvaluatorTab } from './owner/AiProgressEvaluatorTab';
import { DataSyncAndLockTab } from './owner/DataSyncAndLockTab';
import { OwnerInspectorTab } from './owner/OwnerInspectorTab';
import { StartupEditorTab } from './owner/StartupEditorTab';

type OwnerTab = 'inspector' | 'evaluator' | 'edit' | 'sync';
type StatusFilter = 'all' | 'in-build' | 'built-live';

interface OwnerControlPanelProps {
  startups: BuiltStartupRecord[];
  initialStartupId?: string | null;
  ownerToken: string | null;
  onOwnerTokenChange: (token: string | null) => void;
  onLockStatusChange: (enabled: boolean) => void;
  onClose: () => void;
  onCreateStartup: (input: NewStartupInput) => BuiltStartupRecord;
  onUpdateStartup: (
    startupId: string,
    updater: (current: BuiltStartupRecord) => BuiltStartupRecord
  ) => void;
  onApplyEvaluatedStartup: (updated: BuiltStartupRecord) => void;
  onDeleteStartup: (startupId: string) => void;
  onReplaceStartups: (next: BuiltStartupRecord[]) => void;
  onResetDefaults: () => void;
  onEnterBuildRoom: (startupId: string) => void;
  onOpenShowcase: (startupId: string) => void;
}

export function OwnerControlPanel({
  startups,
  initialStartupId = null,
  ownerToken,
  onOwnerTokenChange,
  onLockStatusChange,
  onClose,
  onCreateStartup,
  onUpdateStartup,
  onApplyEvaluatedStartup,
  onDeleteStartup,
  onReplaceStartups,
  onResetDefaults,
  onEnterBuildRoom,
  onOpenShowcase,
}: OwnerControlPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(
    () => initialStartupId ?? startups[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<OwnerTab>('inspector');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Inline create modal inside Owner Panel
  const [creatingNew, setCreatingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newSector, setNewSector] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newTheme, setNewTheme] = useState<StartupTheme>('ai-tech');

  // Optional Server-Backed PIN Lock state
  const [lockLoading, setLockLoading] = useState(true);
  const [lockEnabled, setLockEnabled] = useState(false);
  const [hasEnvPin, setHasEnvPin] = useState(false);
  const [unlocked, setUnlocked] = useState(true);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);

  // Sync lock status from server
  useEffect(() => {
    let active = true;
    const fetchStatus = async () => {
      try {
        const headers: Record<string, string> = {};
        if (ownerToken) {
          headers.Authorization = `Bearer ${ownerToken}`;
        }
        const res = await fetch('/api/owner-lock/status', { headers });
        if (!res.ok) throw new Error('Lock status unavailable');
        const data = (await res.json()) as {
          enabled: boolean;
          hasEnvPin: boolean;
          unlocked: boolean;
        };
        if (!active) return;
        setLockEnabled(data.enabled);
        setHasEnvPin(data.hasEnvPin);
        setUnlocked(data.unlocked);
        onLockStatusChange(data.enabled);
      } catch {
        if (!active) return;
        setLockEnabled(false);
        setUnlocked(true);
      } finally {
        if (active) setLockLoading(false);
      }
    };
    void fetchStatus();
    return () => {
      active = false;
    };
  }, [ownerToken, onLockStatusChange]);

  // Keep selectedId valid if startups list changes (e.g., delete or JSON replace)
  useEffect(() => {
    if (!startups.some((s) => s.id === selectedId) && startups[0]) {
      setSelectedId(startups[0].id);
    }
  }, [startups, selectedId]);

  const filteredStartups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return startups.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q)
      );
    });
  }, [startups, searchQuery, statusFilter]);

  const selectedStartup = useMemo(
    () => startups.find((s) => s.id === selectedId) ?? startups[0] ?? null,
    [startups, selectedId]
  );

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setVerifyingPin(true);
    try {
      const res = await fetch('/api/owner-lock/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinEntry.trim() }),
      });
      const data = (await res.json()) as { unlocked?: boolean; token?: string; error?: string };
      if (!res.ok || !data.unlocked) {
        setPinError(data.error ?? 'Incorrect PIN.');
        return;
      }
      onOwnerTokenChange(data.token ?? null);
      setUnlocked(true);
      setPinEntry('');
    } catch {
      setPinError('Could not verify PIN right now.');
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleConfigureLock = async (
    enable: boolean,
    pin?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (ownerToken) {
        headers.Authorization = `Bearer ${ownerToken}`;
      }
      const res = await fetch('/api/owner-lock/configure', {
        method: 'POST',
        headers,
        body: JSON.stringify({ enable, pin }),
      });
      const data = (await res.json()) as {
        enabled?: boolean;
        hasEnvPin?: boolean;
        unlocked?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Could not update lock.' };
      }
      setLockEnabled(Boolean(data.enabled));
      setHasEnvPin(Boolean(data.hasEnvPin));
      setUnlocked(Boolean(data.unlocked));
      onLockStatusChange(Boolean(data.enabled));
      if (data.token) {
        onOwnerTokenChange(data.token);
      } else if (!data.enabled) {
        onOwnerTokenChange(null);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while updating PIN lock.' };
    }
  };

  const handleLockNow = async () => {
    try {
      const headers: Record<string, string> = {};
      if (ownerToken) {
        headers.Authorization = `Bearer ${ownerToken}`;
      }
      await fetch('/api/owner-lock/lock', { method: 'POST', headers });
    } catch {
      // Ignore network errors when clearing session
    }
    onOwnerTokenChange(null);
    setUnlocked(false);
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = onCreateStartup({
      name: newName.trim(),
      tagline: newTagline.trim(),
      sector: newSector.trim(),
      websiteUrl: newUrl.trim(),
      theme: newTheme,
    });
    setSelectedId(created.id);
    setActiveTab('inspector');
    setCreatingNew(false);
    setNewName('');
    setNewTagline('');
    setNewSector('');
    setNewUrl('');
    setNewTheme('ai-tech');
  };

  return (
    <div
      data-testid="owner-control-panel"
      className="fixed inset-0 z-40 bg-[#07090e] text-slate-100 flex flex-col overflow-hidden"
    >
      {/* Top Bar */}
      <header className="shrink-0 border-b border-white/10 bg-[#0c1018]/95 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            data-testid="owner-panel-close-btn"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Hub</span>
            <span className="sm:hidden">Back</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white truncate">
                <span className="sm:hidden">Owner Panel</span>
                <span className="hidden sm:inline">Owner Control Panel</span>
              </h1>
              <span className="hidden md:inline-flex items-center rounded-md bg-white/[0.06] border border-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                {startups.length} Startups
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-400 truncate">
              AI progress evaluation, full 5-room inspector, CRUD management &amp; JSON sync
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {lockEnabled && unlocked && (
            <button
              type="button"
              data-testid="owner-header-lock-btn"
              onClick={() => void handleLockNow()}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-amber-200 bg-amber-400/12 hover:bg-amber-400/20 border border-amber-300/35 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          )}

          {unlocked && (
            <button
              type="button"
              data-testid="owner-new-startup-btn"
              onClick={() => setCreatingNew(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Startup</span>
            </button>
          )}
        </div>
      </header>

      {/* PIN UNLOCK GATE (when lock is enabled and session is locked) */}
      {!lockLoading && lockEnabled && !unlocked ? (
        <div
          data-testid="owner-pin-gate"
          className="flex-1 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleUnlockSubmit}
            className="w-full max-w-sm rounded-3xl bg-[#111520] border border-white/14 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-amber-300">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-white">Owner Control Panel Locked</h2>
              <p className="text-xs text-slate-400">
                Enter your Owner PIN to access startup management, AI evaluation, and JSON sync.
              </p>
            </div>

            <div>
              <label htmlFor="owner-unlock-pin" className="sr-only">
                Owner PIN
              </label>
              <input
                id="owner-unlock-pin"
                data-testid="owner-unlock-pin-input"
                type="password"
                inputMode="numeric"
                autoFocus
                required
                value={pinEntry}
                onChange={(e) => {
                  setPinEntry(e.target.value);
                  setPinError(null);
                }}
                placeholder="Enter PIN"
                className="w-full text-center tracking-[0.25em] font-mono rounded-xl bg-[#090c12] border border-white/15 px-4 py-3 text-base text-white placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
              />
              {pinError && (
                <p data-testid="owner-unlock-error" className="mt-2 text-xs text-rose-300 text-center">
                  {pinError}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-300 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 cursor-pointer"
              >
                Return to Hub
              </button>
              <button
                type="submit"
                data-testid="owner-unlock-submit-btn"
                disabled={verifyingPin || !pinEntry.trim()}
                className="flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 disabled:opacity-45 cursor-pointer"
              >
                {verifyingPin ? 'Verifying...' : 'Unlock Panel'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* MAIN UNLOCKED DUAL-PANE WORKSPACE */
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Desktop Left Rail: Search + Filter + Startup Selector */}
          <aside className="hidden lg:flex lg:w-72 xl:w-80 shrink-0 border-r border-white/10 bg-[#0b0e16] flex-col min-h-0">
            <div className="p-3.5 border-b border-white/[0.08] space-y-2.5 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter startups..."
                  className="w-full rounded-xl bg-[#111520] border border-white/12 pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/50"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#111520] p-1 border border-white/[0.08]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'in-build', label: 'In Build' },
                    { id: 'built-live', label: 'Live' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`rounded-lg py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      statusFilter === f.id
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-2">
              {filteredStartups.map((item) => {
                const isSelected = selectedStartup?.id === item.id;
                const dept = getDepartmentById(item.activeDepartmentId);
                const themeMeta = getStartupThemeMeta(item.theme);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`owner-select-startup-${item.id}`}
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left rounded-2xl p-3 border transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-[#151c2c] border-amber-300/45 text-white'
                        : 'bg-[#10141f] border-white/[0.08] hover:border-white/20 text-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ background: themeMeta.swatchGradient }}
                        />
                        <span className="text-xs font-semibold truncate">{item.name}</span>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-amber-200 tabular-nums shrink-0">
                        {item.progress}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="truncate">Active: {dept.shortName}</span>
                      <span
                        className={
                          item.status === 'built-live' ? 'text-emerald-300' : 'text-amber-200'
                        }
                      >
                        {item.status === 'built-live' ? 'Built / Live' : 'In Build'}
                      </span>
                    </div>
                  </button>
                );
              })}

              {filteredStartups.length === 0 && (
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-4 text-center text-xs text-slate-400">
                  No startups match your filter.
                </div>
              )}
            </div>
          </aside>

          {/* Right Workspace Pane */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            {/* Mobile & Tablet Compact Startup Selector */}
            <div className="lg:hidden shrink-0 border-b border-white/10 bg-[#0b0e16] px-4 py-2.5 flex items-center gap-2">
              <label htmlFor="mobile-startup-select" className="text-xs text-slate-400 shrink-0">
                Startup:
              </label>
              <select
                id="mobile-startup-select"
                value={selectedStartup?.id ?? ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className="flex-1 min-w-0 rounded-xl bg-[#111520] border border-white/14 px-3 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-amber-300/60"
              >
                {startups.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.progress}% · {item.status === 'built-live' ? 'Live' : 'In Build'})
                  </option>
                ))}
              </select>
            </div>

            {/* Section Tabs Bar */}
            <div
              role="tablist"
              aria-label="Owner Control Panel sections"
              className="shrink-0 border-b border-white/10 bg-[#0c1018] px-2.5 sm:px-6 py-2 grid grid-cols-4 sm:flex sm:items-center gap-1 sm:gap-1.5"
            >
              {(
                [
                  { id: 'inspector', label: 'Inspector', mobileLabel: 'Inspect', Icon: LayoutDashboard },
                  { id: 'evaluator', label: 'AI Evaluator', mobileLabel: 'AI Eval', Icon: Sparkles },
                  { id: 'edit', label: 'Edit Startup', mobileLabel: 'Edit', Icon: Settings2 },
                  { id: 'sync', label: 'JSON & Lock', mobileLabel: 'JSON', Icon: Database },
                ] as const
              ).map(({ id, label, mobileLabel, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`owner-tab-${id}`}
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                      active
                        ? 'bg-white/14 text-white border border-white/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden truncate">{mobileLabel}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Active Tab Body */}
            <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-6">
              <div className="max-w-5xl mx-auto">
                {activeTab === 'sync' ? (
                  <DataSyncAndLockTab
                    startups={startups}
                    lockEnabled={lockEnabled}
                    hasEnvPin={hasEnvPin}
                    ownerToken={ownerToken}
                    onReplaceStartups={onReplaceStartups}
                    onResetDefaults={onResetDefaults}
                    onConfigureLock={handleConfigureLock}
                    onLockNow={handleLockNow}
                  />
                ) : selectedStartup ? (
                  <>
                    {activeTab === 'inspector' && (
                      <OwnerInspectorTab
                        startup={selectedStartup}
                        onUpdateStartup={(updater) =>
                          onUpdateStartup(selectedStartup.id, updater)
                        }
                        onOpenAiEvaluator={() => setActiveTab('evaluator')}
                        onEnterBuildRoom={onEnterBuildRoom}
                        onOpenShowcase={onOpenShowcase}
                      />
                    )}
                    {activeTab === 'evaluator' && (
                      <AiProgressEvaluatorTab
                        startup={selectedStartup}
                        ownerToken={ownerToken}
                        onApplyEvaluation={(updated) => {
                          onApplyEvaluatedStartup(updated);
                        }}
                      />
                    )}
                    {activeTab === 'edit' && (
                      <StartupEditorTab
                        startup={selectedStartup}
                        canDelete={startups.length > 1}
                        onSaveStartup={(updater) =>
                          onUpdateStartup(selectedStartup.id, updater)
                        }
                        onDeleteStartup={(id) => {
                          onDeleteStartup(id);
                          setActiveTab('inspector');
                        }}
                      />
                    )}
                  </>
                ) : (
                  <div className="rounded-2xl bg-[#111520] border border-white/10 p-8 text-center space-y-3">
                    <p className="text-sm text-slate-300">No startups available yet.</p>
                    <button
                      type="button"
                      onClick={() => setCreatingNew(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create First Startup
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Create Modal inside Owner Control Panel */}
      {creatingNew && (
        <div
          data-testid="owner-create-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-create-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05070c]/82"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md rounded-3xl bg-[#111520] border border-white/15 p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="owner-create-title" className="text-base font-semibold text-white">
                Create Startup
              </h2>
              <button
                type="button"
                aria-label="Close Create Startup modal"
                onClick={() => setCreatingNew(false)}
                className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="owner-new-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Startup Name *
                </label>
                <input
                  id="owner-new-name"
                  data-testid="owner-new-name-input"
                  type="text"
                  required
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Nova Synth Audio"
                  className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label htmlFor="owner-new-tagline" className="block text-xs font-medium text-slate-300 mb-1">
                  Tagline / Pitch
                </label>
                <input
                  id="owner-new-tagline"
                  type="text"
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                  placeholder="Short pitch for Startups Hub card"
                  className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="owner-new-sector" className="block text-xs font-medium text-slate-300 mb-1">
                    Sector
                  </label>
                  <input
                    id="owner-new-sector"
                    type="text"
                    value={newSector}
                    onChange={(e) => setNewSector(e.target.value)}
                    placeholder="e.g., AI Gaming"
                    className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                  />
                </div>
                <div>
                  <label htmlFor="owner-new-url" className="block text-xs font-medium text-slate-300 mb-1">
                    Live URL (Optional)
                  </label>
                  <input
                    id="owner-new-url"
                    type="text"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">Visual Theme</span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {STARTUP_THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewTheme(opt.id)}
                      className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium border cursor-pointer ${
                        newTheme === opt.id
                          ? 'bg-white/15 border-white/40 text-white'
                          : 'bg-[#090c12] border-white/10 text-slate-400'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ background: opt.swatchGradient }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreatingNew(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-300 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="owner-create-submit-btn"
                disabled={!newName.trim()}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 disabled:opacity-40 cursor-pointer"
              >
                Create Startup
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Lock,
  RotateCcw,
  ShieldCheck,
  Unlock,
  Upload,
} from 'lucide-react';
import type { BuiltStartupRecord } from '../../sim/types';
import {
  exportStartupsJson,
  mergeImportedStartups,
  parseImportedStartupsJson,
} from '../../sim/ventures';

interface DataSyncAndLockTabProps {
  startups: BuiltStartupRecord[];
  lockEnabled: boolean;
  hasEnvPin: boolean;
  ownerToken: string | null;
  onReplaceStartups: (next: BuiltStartupRecord[]) => void;
  onResetDefaults: () => void;
  onConfigureLock: (enable: boolean, pin?: string) => Promise<{ ok: boolean; error?: string }>;
  onLockNow: () => Promise<void>;
}

export function DataSyncAndLockTab({
  startups,
  lockEnabled,
  hasEnvPin,
  onReplaceStartups,
  onResetDefaults,
  onConfigureLock,
  onLockNow,
}: DataSyncAndLockTabProps) {
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [newPin, setNewPin] = useState('');
  const [lockMessage, setLockMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [lockBusy, setLockBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exportedJson = exportStartupsJson(startups);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportedJson);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      setImportError('Clipboard copy was blocked by the browser. Use Download JSON instead.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vantage-foundry-startups-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
        setImportError(null);
        setImportSuccess(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyImport = (mode: 'merge' | 'replace') => {
    setImportError(null);
    setImportSuccess(null);
    const parsed = parseImportedStartupsJson(importText);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return;
    }

    const next =
      mode === 'merge' ? mergeImportedStartups(startups, parsed.startups) : parsed.startups;
    onReplaceStartups(next);
    setImportSuccess(
      mode === 'merge'
        ? `Merged ${parsed.startups.length} startup(s) into the store (${next.length} total).`
        : `Replaced store with ${next.length} imported startup(s).`
    );
  };

  const handleEnableOrUpdatePin = async (e: FormEvent) => {
    e.preventDefault();
    setLockMessage(null);
    setLockBusy(true);
    const res = await onConfigureLock(true, newPin.trim());
    setLockBusy(false);
    if (res.ok) {
      setNewPin('');
      setLockMessage({ kind: 'ok', text: 'Owner PIN lock enabled and verified on the server.' });
    } else {
      setLockMessage({ kind: 'err', text: res.error ?? 'Could not update PIN lock.' });
    }
  };

  const handleDisablePin = async () => {
    setLockMessage(null);
    setLockBusy(true);
    const res = await onConfigureLock(false);
    setLockBusy(false);
    if (res.ok) {
      setLockMessage({ kind: 'ok', text: 'Owner PIN lock disabled.' });
    } else {
      setLockMessage({ kind: 'err', text: res.error ?? 'Could not disable PIN lock.' });
    }
  };

  return (
    <div data-testid="owner-sync-lock-tab" className="space-y-5">
      {/* SECTION 1: Optional Owner PIN Lock */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                lockEnabled
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                  : 'bg-white/[0.05] border-white/12 text-slate-300'
              }`}
            >
              {lockEnabled ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Owner Control Panel PIN Lock</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {lockEnabled
                  ? hasEnvPin
                    ? 'Protected by the OWNER_CONTROL_PIN secret configured on the server.'
                    : 'PIN lock is active. Passcodes are hashed and verified on the server.'
                  : 'Optional passcode gate for owner-only edits and AI evaluations.'}
              </p>
            </div>
          </div>

          <span
            data-testid="pin-lock-status-badge"
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border w-fit shrink-0 ${
              lockEnabled
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-white/[0.06] border-white/12 text-slate-300'
            }`}
          >
            {lockEnabled ? 'Lock ON' : 'Lock OFF'}
          </span>
        </div>

        {!hasEnvPin && (
          <form onSubmit={handleEnableOrUpdatePin} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="password"
              inputMode="numeric"
              data-testid="configure-pin-input"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder={lockEnabled ? 'Enter new 4-12 char PIN...' : 'Set 4-12 digit/letter PIN...'}
              className="flex-1 min-w-0 rounded-xl bg-[#090c12] border border-white/14 px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
            />
            <button
              type="submit"
              data-testid="enable-pin-btn"
              disabled={lockBusy || newPin.trim().length < 4}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{lockEnabled ? 'Update PIN' : 'Enable PIN Lock'}</span>
            </button>

            {lockEnabled && (
              <>
                <button
                  type="button"
                  data-testid="lock-panel-now-btn"
                  disabled={lockBusy}
                  onClick={() => void onLockNow()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-amber-200 bg-amber-400/12 hover:bg-amber-400/20 border border-amber-300/35 cursor-pointer shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock Now</span>
                </button>
                <button
                  type="button"
                  data-testid="disable-pin-btn"
                  disabled={lockBusy}
                  onClick={() => void handleDisablePin()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-200 bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 cursor-pointer shrink-0"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Turn Off</span>
                </button>
              </>
            )}
          </form>
        )}

        {hasEnvPin && (
          <button
            type="button"
            data-testid="lock-panel-now-btn"
            onClick={() => void onLockNow()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-amber-200 bg-amber-400/12 hover:bg-amber-400/20 border border-amber-300/35 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Session Now</span>
          </button>
        )}

        {lockMessage && (
          <div
            data-testid="pin-lock-message"
            className={`rounded-xl px-3 py-2 text-xs border flex items-center gap-2 ${
              lockMessage.kind === 'ok'
                ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-100'
                : 'bg-rose-500/12 border-rose-400/30 text-rose-100'
            }`}
          >
            {lockMessage.kind === 'ok' ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{lockMessage.text}</span>
          </div>
        )}
      </div>

      {/* SECTION 2: Bulk Export JSON */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Export Full Portfolio JSON</h3>
            <p className="text-xs text-slate-400">
              Back up all {startups.length} startups, room breakdowns, milestones, and blockers as
              versioned JSON.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="copy-json-btn"
              onClick={() => void handleCopyJson()}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-100 bg-white/[0.08] hover:bg-white/[0.15] border border-white/14 cursor-pointer"
            >
              {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              data-testid="download-json-btn"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .json</span>
            </button>
          </div>
        </div>

        <pre
          data-testid="exported-json-preview"
          className="rounded-xl bg-[#090c12] border border-white/10 p-3 font-mono text-[11px] text-slate-300 max-h-44 overflow-auto studio-scroll"
        >
          {exportedJson}
        </pre>
      </div>

      {/* SECTION 3: Bulk Import JSON */}
      <div className="rounded-2xl bg-[#111520] border border-white/12 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Import JSON Backup or Sync Payload</h3>
            <p className="text-xs text-slate-400">
              Upload a `.json` file or paste structured startup JSON to merge or replace the store.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-100 bg-white/[0.08] hover:bg-white/[0.15] border border-white/14 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Load .json File</span>
            </button>
          </div>
        </div>

        <textarea
          data-testid="import-json-textarea"
          rows={5}
          value={importText}
          onChange={(e) => {
            setImportText(e.target.value);
            setImportError(null);
            setImportSuccess(null);
          }}
          placeholder='Paste exported JSON ({ "startups": [...] }) or an array of startups...'
          className="w-full rounded-xl bg-[#090c12] border border-white/14 px-3 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
        />

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="import-merge-btn"
              disabled={!importText.trim()}
              onClick={() => handleApplyImport('merge')}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-400/35 cursor-pointer"
            >
              Merge into Store
            </button>
            <button
              type="button"
              data-testid="import-replace-btn"
              disabled={!importText.trim()}
              onClick={() => handleApplyImport('replace')}
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-slate-200 bg-white/[0.08] hover:bg-white/[0.15] disabled:opacity-40 border border-white/14 cursor-pointer"
            >
              Replace Entire Store
            </button>
          </div>

          {confirmReset ? (
            <div className="flex items-center gap-2 rounded-xl bg-amber-400/12 border border-amber-300/35 px-3 py-1.5">
              <span className="text-xs text-amber-100">Restore defaults?</span>
              <button
                type="button"
                data-testid="confirm-reset-defaults-btn"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                  setImportSuccess('Restored default core portfolio (AIGameria, AI Petros Music, AI Petros Video).');
                }}
                className="rounded-lg bg-amber-300 hover:bg-amber-200 px-2.5 py-1 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="reset-defaults-btn"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Core Defaults</span>
            </button>
          )}
        </div>

        {importError && (
          <div
            role="alert"
            data-testid="import-error-banner"
            className="rounded-xl bg-rose-500/12 border border-rose-400/35 px-3 py-2 text-xs text-rose-100 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        {importSuccess && (
          <div
            data-testid="import-success-banner"
            className="rounded-xl bg-emerald-500/12 border border-emerald-400/35 px-3 py-2 text-xs text-emerald-100 flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{importSuccess}</span>
          </div>
        )}
      </div>
    </div>
  );
}

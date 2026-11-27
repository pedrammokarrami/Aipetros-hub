import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  ExternalLink,
  Globe,
  Layers,
  Lock,
  Plus,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatCompactCurrency, formatCompactNumber, getDepartmentById, getStageSpec } from '../sim/engine';
import type { BuiltStartupRecord, StartupTheme } from '../sim/types';
import type { NewStartupInput } from '../sim/ventures';
import {
  getStartupThemeMeta,
  STARTUP_THEME_OPTIONS,
  StartupCardBackdrop,
} from './StartupCardBackdrop';

interface StartupsHubProps {
  startups: BuiltStartupRecord[];
  lockEnabled?: boolean;
  onEnterBuildRoom: (startupId: string) => void;
  onOpenShowcase: (startupId: string) => void;
  onOpenOwnerPanel: (startupId?: string) => void;
  onCreateStartup: (input: NewStartupInput, enterImmediately: boolean) => void;
}

const QUICK_IDEAS: Array<{
  name: string;
  sector: string;
  tagline: string;
  theme: StartupTheme;
}> = [
  {
    name: 'Pulse Arena XR',
    sector: 'Spatial Gaming',
    tagline: 'Competitive browser-native arena shooter with real-time AI tactical coaches.',
    theme: 'gaming',
  },
  {
    name: 'Nocturne Synth FM',
    sector: 'Spatial Audio',
    tagline: 'Live generative ambient audio rooms for deep focus and nocturnal listening.',
    theme: 'music',
  },
  {
    name: 'Kino Frame AI',
    sector: 'AI Cinema',
    tagline: 'Serverless widescreen screening rooms for independent AI filmmakers.',
    theme: 'video',
  },
  {
    name: 'Spatial Cloud OS',
    sector: 'AI Infrastructure',
    tagline: 'Streamed multiplayer 3D workspaces with sub-20ms edge rendering.',
    theme: 'ai-tech',
  },
];

export function StartupsHub({
  startups,
  lockEnabled = false,
  onEnterBuildRoom,
  onOpenShowcase,
  onOpenOwnerPanel,
  onCreateStartup,
}: StartupsHubProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [sector, setSector] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [theme, setTheme] = useState<StartupTheme>('ai-tech');

  const resetForm = () => {
    setName('');
    setTagline('');
    setSector('');
    setWebsiteUrl('');
    setTheme('ai-tech');
  };

  const handleCreate = (enterImmediately: boolean) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onCreateStartup(
      {
        name: trimmedName,
        tagline: tagline.trim(),
        sector: sector.trim(),
        websiteUrl: websiteUrl.trim(),
        theme,
      },
      enterImmediately
    );
    resetForm();
    setCreateOpen(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleCreate(false);
  };

  return (
    <div
      data-testid="startups-hub"
      className="relative w-full h-full overflow-y-auto studio-scroll bg-[#07090e] text-slate-100"
    >
      {/* Subtle Architectural Obsidian Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(ellipse 65% 48% at 14% 0%, rgba(6, 182, 212, 0.08), transparent 65%), radial-gradient(ellipse 60% 45% at 50% 0%, rgba(139, 92, 246, 0.07), transparent 65%), radial-gradient(ellipse 60% 45% at 88% 8%, rgba(245, 158, 11, 0.07), transparent 65%)',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-7">
        {/* Top VisionOS-Inspired Glass Header */}
        <header className="glass-surface backdrop-blur-xl rounded-3xl px-5 py-4 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-amber-300/95 font-semibold tracking-tight">Vantage Foundry</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{startups.length} Ventures</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              Startups Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Explore live platforms or enter any startup&apos;s interactive 5-room build workspace.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              data-testid="hub-owner-panel-btn"
              onClick={() => onOpenOwnerPanel()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-100 bg-white/[0.08] hover:bg-white/[0.15] border border-white/14 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {lockEnabled ? (
                <Lock className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" />
              )}
              <span>Owner Panel</span>
            </button>

            <button
              type="button"
              data-testid="hub-new-startup-btn"
              onClick={() => setCreateOpen(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Startup</span>
            </button>
          </div>
        </header>

        {/* Spatial Showcase Cards Grid */}
        <section
          aria-label="Startups directory"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
        >
          {startups.map((startup) => {
            const isBuiltLive = startup.status === 'built-live';
            const isLiveProduct = startup.kind === 'live-product';
            const stageSpec = getStageSpec(startup.stage);
            const activeDept = getDepartmentById(startup.activeDepartmentId);
            const progressPct = Math.round(startup.progress);
            const themeMeta = getStartupThemeMeta(startup.theme);

            return (
              <article
                key={startup.id}
                data-testid={`hub-startup-card-${startup.id}`}
                data-theme={startup.theme}
                className={`group relative overflow-hidden rounded-3xl bg-[#0b0c10] border transition-all duration-300 flex flex-col justify-between min-h-[420px] shadow-[0_18px_46px_rgba(0,0,0,0.52)] ${themeMeta.cardHoverClass}`}
              >
                {/* Top Domain Rim Highlight Hairline */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 z-30 h-px bg-gradient-to-r opacity-65 group-hover:opacity-100 transition-opacity duration-300 ${themeMeta.topAccentLine}`}
                />

                {/* LAYER 1 (Bottom): Custom Domain Animated Visual Backdrop */}
                <StartupCardBackdrop theme={startup.theme} idSeed={startup.id} />

                {/* LAYER 2 (Middle): Smooth Dark Obsidian Gradient Scrim for Crisp Readability */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0b0c10]/96 via-[#0b0c10]/74 to-transparent"
                />

                {/* LAYER 3 (Top): Crisp VisionOS Glass Elements & Actions */}
                <div className="relative z-20 flex flex-col justify-between flex-1 p-5 sm:p-6 gap-5">
                  {/* Top Spatial Header Row: Quiet Metadata + Status Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-300/90 min-w-0">
                      <span className="truncate">{startup.sector}</span>
                      {startup.websiteUrl && startup.displayDomain && (
                        <>
                          <span aria-hidden="true" className="text-slate-500">·</span>
                          <span className="inline-flex items-center gap-1 font-mono text-cyan-200/95">
                            <Globe className="w-3 h-3 shrink-0" />
                            {startup.displayDomain}
                          </span>
                        </>
                      )}
                    </div>

                    {isBuiltLive ? (
                      <span
                        data-testid={`card-status-${startup.id}`}
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold bg-emerald-950/80 border border-emerald-400/40 text-emerald-200 shrink-0 whitespace-nowrap"
                      >
                        Built / Live
                      </span>
                    ) : (
                      <span
                        data-testid={`card-status-${startup.id}`}
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold bg-amber-950/80 border border-amber-300/40 text-amber-100 shrink-0 whitespace-nowrap"
                      >
                        In Build
                      </span>
                    )}
                  </div>

                  {/* Atmospheric Visual Window Spacer -> Title, Pitch & Frosted Status Glass */}
                  <div className="space-y-4 pt-14 sm:pt-16">
                    <div className="space-y-1.5">
                      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
                        {startup.name}
                      </h2>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-200/90">
                        {startup.tagline}
                      </p>
                    </div>

                    {/* Frosted VisionOS Telemetry & Active Dept Surface */}
                    <div className="rounded-2xl bg-[#0d1018]/86 border border-white/[0.11] p-3.5 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400">Active Dept</span>
                        <span
                          data-testid={`card-active-dept-${startup.id}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-white"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: activeDept.accentHex }}
                          />
                          <span>{activeDept.shortName}</span>
                          <span className="text-[11px] font-normal text-slate-400">
                            · {activeDept.roomLabel}
                          </span>
                        </span>
                      </div>

                      {startup.liveActivitySummary && (
                        <p className="text-[11px] leading-snug text-slate-300/90 line-clamp-2">
                          {startup.liveActivitySummary}
                        </p>
                      )}

                      {!isBuiltLive && (
                        <div className="space-y-1.5 pt-2.5 border-t border-white/[0.08]">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-300">Stage: {stageSpec.label}</span>
                            <span className="font-mono font-semibold text-cyan-200 tabular-nums">
                              {progressPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${progressPct}%`,
                                background:
                                  startup.theme === 'gaming'
                                    ? 'linear-gradient(90deg, #06b6d4 0%, #34d399 100%)'
                                    : stageSpec.accentHex,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {isLiveProduct && startup.coreModules && startup.coreModules.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2 border-t border-white/[0.08] text-[11px] text-slate-300/90">
                          {startup.coreModules.slice(0, 3).map((mod, idx) => (
                            <span key={mod.title} className="inline-flex items-center gap-2">
                              {idx > 0 && (
                                <span aria-hidden="true" className="text-slate-600">
                                  ·
                                </span>
                              )}
                              <span>{mod.title}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        !isLiveProduct && (
                          <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/[0.08] text-xs">
                            <div className="flex items-center gap-1.5">
                              <Wallet className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                              <span className="text-[11px] text-slate-400">MRR</span>
                              <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                                {formatCompactCurrency(startup.metrics.monthlyRevenue)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              <span className="text-[11px] text-slate-400">Users</span>
                              <span className="font-mono font-semibold text-sky-300 tabular-nums">
                                {formatCompactNumber(startup.metrics.activeUsers)}
                              </span>
                            </div>
                          </div>
                        )
                      )}
                    </div>

                    {/* Two Clear Side-by-Side Actions: Visit Live Site + Build Room */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {startup.websiteUrl ? (
                        <a
                          href={startup.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`card-live-site-${startup.id}`}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors text-center whitespace-nowrap ${
                            isBuiltLive
                              ? 'text-slate-950 bg-amber-300 hover:bg-amber-200'
                              : 'text-slate-100 bg-[#121723]/88 hover:bg-[#1a2233] border border-white/15'
                          }`}
                        >
                          <span>Visit Live Site</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          data-testid={`card-live-site-${startup.id}`}
                          onClick={() => onOpenShowcase(startup.id)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            isBuiltLive
                              ? 'text-slate-950 bg-amber-300 hover:bg-amber-200'
                              : 'text-slate-100 bg-[#121723]/88 hover:bg-[#1a2233] border border-white/15'
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span>Visit Live Site</span>
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`card-build-room-${startup.id}`}
                        onClick={() => onEnterBuildRoom(startup.id)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isBuiltLive
                            ? 'text-white bg-[#121723]/88 hover:bg-[#1a2233] border border-white/15'
                            : 'text-slate-950 bg-amber-300 hover:bg-amber-200'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Build Room</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 hidden xl:inline" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>

      {/* "+ New Startup" Creation Modal */}
      {createOpen && (
        <div
          data-testid="new-startup-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-startup-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05070c]/82 backdrop-blur-sm"
        >
          <div className="glass-surface w-full max-w-lg max-h-[92vh] overflow-y-auto studio-scroll rounded-3xl border border-white/15 p-5 sm:p-6 text-slate-100 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="new-startup-title" className="text-lg font-semibold text-white">
                  New Startup
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure a startup&apos;s identity and visual atmosphere, then add it to the Hub or jump straight into its Build Room.
                </p>
              </div>
              <button
                type="button"
                data-testid="close-new-startup-modal"
                onClick={() => setCreateOpen(false)}
                aria-label="Close New Startup dialog"
                className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Idea Templates */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400">Quick Templates</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_IDEAS.map((idea) => (
                  <button
                    key={idea.name}
                    type="button"
                    onClick={() => {
                      setName(idea.name);
                      setSector(idea.sector);
                      setTagline(idea.tagline);
                      setTheme(idea.theme);
                    }}
                    className="rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 transition-colors cursor-pointer"
                  >
                    {idea.name}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="new-startup-name"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Startup Name *
                </label>
                <input
                  id="new-startup-name"
                  data-testid="new-startup-name-input"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Nebula Cinema AI"
                  className="w-full rounded-xl bg-[#0e1219] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="new-startup-tagline"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Short Tagline / Pitch
                </label>
                <input
                  id="new-startup-tagline"
                  data-testid="new-startup-tagline-input"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="What does the product offer and who is it for?"
                  className="w-full rounded-xl bg-[#0e1219] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                />
              </div>

              {/* Category / Visual Atmosphere Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    Category &amp; Visual Vibe
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {getStartupThemeMeta(theme).shortDesc}
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Startup visual vibe"
                  className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
                >
                  {STARTUP_THEME_OPTIONS.map((opt) => {
                    const selected = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`new-startup-theme-${opt.id}`}
                        onClick={() => setTheme(opt.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-white/[0.14] border-white/40 text-white shadow-sm'
                            : 'bg-[#0e1219]/80 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-startup-sector"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Sector Label
                  </label>
                  <input
                    id="new-startup-sector"
                    data-testid="new-startup-sector-input"
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="e.g., AI Gaming, Music"
                    className="w-full rounded-xl bg-[#0e1219] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-startup-url"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Live Website URL (Optional)
                  </label>
                  <input
                    id="new-startup-url"
                    data-testid="new-startup-url-input"
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full rounded-xl bg-[#0e1219] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="submit"
                  data-testid="create-startup-add-btn"
                  disabled={!name.trim()}
                  className="rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-100 bg-white/[0.08] hover:bg-white/[0.15] disabled:opacity-40 border border-white/15 transition-colors cursor-pointer"
                >
                  Add to Startups Hub
                </button>
                <button
                  type="button"
                  data-testid="create-startup-enter-btn"
                  disabled={!name.trim()}
                  onClick={() => handleCreate(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Create &amp; Build</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

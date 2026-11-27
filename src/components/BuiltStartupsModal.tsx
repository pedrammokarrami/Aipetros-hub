import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Compass,
  Cpu,
  ExternalLink,
  Globe,
  Layers,
  Play,
  Plus,
  X,
} from 'lucide-react';
import type { BuiltStartupRecord } from '../sim/types';

interface BuiltStartupsModalProps {
  startups: BuiltStartupRecord[];
  initialSelectedId?: string | null;
  onClose: () => void;
  onLaunchNewStartup: () => void;
}

type ConceptTab = 'preview' | 'brief' | 'workflow';

export function BuiltStartupsModal({
  startups,
  initialSelectedId = null,
  onClose,
  onLaunchNewStartup,
}: BuiltStartupsModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [activeTab, setActiveTab] = useState<ConceptTab>('preview');
  const [actionFeed, setActionFeed] = useState<Record<string, string[]>>({});

  const selected = startups.find((s) => s.id === selectedId) ?? null;
  const liveProducts = startups.filter((s) => s.kind === 'live-product');
  const studioConcepts = startups.filter((s) => s.kind !== 'live-product');

  const handleSelectStartup = (id: string) => {
    setSelectedId(id);
    setActiveTab('preview');
  };

  const handleRunConceptAction = (
    startup: BuiltStartupRecord,
    action: BuiltStartupRecord['interactiveActions'][number]
  ) => {
    setActionFeed((prev) => {
      const existing = prev[startup.id] ?? [];
      return {
        ...prev,
        [startup.id]: [action.resultText, ...existing].slice(0, 4),
      };
    });
  };

  return (
    <div
      data-testid="built-startups-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ventures-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0b0e14]/84"
    >
      <div className="glass-surface w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl border border-white/15 overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {selected ? (
              <button
                type="button"
                data-testid="showcase-back-btn"
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All Ventures
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/25 flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4 text-amber-300" />
              </div>
            )}
            <div className="min-w-0">
              <h2
                id="ventures-modal-title"
                className="text-base sm:text-lg font-semibold tracking-tight text-white truncate"
              >
                {selected ? selected.name : 'Ventures Showcase'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {selected
                  ? selected.kind === 'live-product'
                    ? `${selected.sector} · ${selected.displayDomain ?? selected.websiteUrl}`
                    : `${selected.sector} · ${selected.completedAtLabel}`
                  : 'Live platforms and studio concepts'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selected?.websiteUrl ? (
              <a
                href={selected.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="showcase-header-visit-cta"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors"
              >
                <span>{selected.ctaLabel ?? `Visit ${selected.displayDomain}`}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                type="button"
                data-testid="gallery-launch-new-btn"
                onClick={onLaunchNewStartup}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Studio Concept</span>
                <span className="sm:hidden">New</span>
              </button>
            )}
            <button
              type="button"
              data-testid="close-gallery-btn"
              onClick={onClose}
              aria-label="Close Ventures Showcase"
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto studio-scroll p-5 sm:p-6">
          {!selected ? (
            /* GALLERY OVERVIEW: LIVE PLATFORMS FIRST, THEN STUDIO CONCEPTS */
            <div className="space-y-7">
              {/* SECTION 1: LIVE PLATFORMS (REAL PRODUCTS — NO FAKE REVENUE OR GAME BADGES) */}
              {liveProducts.length > 0 && (
                <section aria-label="Live Platforms" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Live Platform
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Direct public web access
                    </span>
                  </div>

                  <div className="space-y-4">
                    {liveProducts.map((product) => (
                      <article
                        key={product.id}
                        data-testid={`venture-card-${product.id}`}
                        className="rounded-2xl bg-[#151a23] border border-white/14 hover:border-white/25 p-5 sm:p-6 transition-colors space-y-5"
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-2 max-w-2xl">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                                <Globe className="w-3.5 h-3.5" />
                                {product.displayDomain ?? product.websiteUrl}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-300 font-medium">{product.sector}</span>
                            </div>

                            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                              {product.name}
                            </h3>

                            <p className="text-sm leading-relaxed text-slate-300">
                              {product.pitch}
                            </p>
                          </div>

                          {/* Prominent Unmistakable Direct Website CTA */}
                          <div className="flex flex-wrap sm:flex-nowrap md:flex-col items-stretch gap-2 shrink-0">
                            {product.websiteUrl && (
                              <a
                                href={product.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid={`visit-live-${product.id}-card`}
                                className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors whitespace-nowrap"
                              >
                                <span>{product.ctaLabel ?? 'Enter Platform'}</span>
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              type="button"
                              data-testid={`inspect-venture-${product.id}`}
                              onClick={() => handleSelectStartup(product.id)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span>Platform Details</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Core Experience & Modules Strip */}
                        {product.coreModules && product.coreModules.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-white/[0.08]">
                            {product.coreModules.map((mod) => (
                              <div
                                key={mod.title}
                                className="rounded-xl bg-[#0f131b] border border-white/[0.07] p-3 space-y-1"
                              >
                                <div className="text-[10px] font-medium uppercase tracking-wider text-amber-300/90">
                                  {mod.tag}
                                </div>
                                <div className="text-xs font-semibold text-white">
                                  {mod.title}
                                </div>
                                <p className="text-[11px] leading-relaxed text-slate-400">
                                  {mod.summary}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* SECTION 2: STUDIO CONCEPTS (3D WORKSPACE PROTOTYPES) */}
              {studioConcepts.length > 0 && (
                <section aria-label="Studio Concepts" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Compass className="w-3.5 h-3.5 text-slate-400" />
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Studio Concepts
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Interactive concepts explored in the 3D office
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {studioConcepts.map((concept) => (
                      <article
                        key={concept.id}
                        data-testid={`venture-card-${concept.id}`}
                        className="rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/22 p-5 flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                              {concept.sector}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400 px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08]">
                              {concept.completedAtLabel}
                            </span>
                          </div>

                          <h4 className="text-base font-semibold text-white truncate">
                            {concept.name}
                          </h4>

                          <p className="text-xs leading-relaxed text-slate-300 line-clamp-2">
                            {concept.pitch}
                          </p>

                          {/* Core Architecture Modules */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {concept.architectureStack.slice(0, 3).map((layer) => (
                              <span
                                key={layer}
                                className="rounded-md bg-[#0f131b] border border-white/[0.08] px-2 py-1 text-[10px] text-slate-300"
                              >
                                {layer}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
                          <div className="flex items-center gap-1.5">
                            {concept.palette.slice(0, 4).map((hex) => (
                              <span
                                key={hex}
                                className="w-3 h-3 rounded-full border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            data-testid={`inspect-venture-${concept.id}`}
                            onClick={() => handleSelectStartup(concept.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium text-slate-100 bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 transition-colors cursor-pointer"
                          >
                            <span>Open Concept</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : selected.kind === 'live-product' ? (
            /* CLEAN EDITORIAL LIVE PRODUCT SHOWCASE VIEW (AIGameria, AI Petros Music, AI Petros Video — ZERO FAKE REVENUE) */
            <div data-testid="live-product-detail" className="space-y-6">
              {/* Editorial Hero */}
              <div className="rounded-2xl bg-[#151a23] border border-white/14 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        selected.status === 'built-live' ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          selected.status === 'built-live' ? 'bg-emerald-400' : 'bg-amber-300'
                        }`}
                      />
                      {selected.status === 'built-live' ? 'Built / Live' : 'In Build'}
                    </span>
                    <span className="text-slate-600">·</span>
                    {selected.websiteUrl ? (
                      <a
                        href={selected.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-amber-200 hover:underline"
                      >
                        {selected.websiteUrl}
                      </a>
                    ) : (
                      <span className="text-slate-300 font-medium">{selected.sector}</span>
                    )}
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                    {selected.name}
                  </h3>

                  <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                    {selected.tagline}
                  </p>

                  <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                    {selected.pitch}
                  </p>
                </div>

                {selected.websiteUrl ? (
                  <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-2 shrink-0">
                    <a
                      href={selected.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="visit-live-site-hero"
                      className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 transition-colors whitespace-nowrap"
                    >
                      <span>Enter Platform</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <span className="font-mono text-[11px] text-slate-400 text-center lg:text-right">
                      Opens {selected.displayDomain ?? selected.websiteUrl}
                    </span>
                  </div>
                ) : (
                  selected.interactiveActions.length > 0 && (
                    <div className="flex flex-col items-stretch gap-2 shrink-0">
                      {selected.interactiveActions.map((act, idx) => (
                        <button
                          key={act.id}
                          type="button"
                          data-testid={`live-action-${act.id}`}
                          onClick={() => handleRunConceptAction(selected, act)}
                          className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            idx === 0
                              ? 'text-slate-950 bg-amber-300 hover:bg-amber-200'
                              : 'text-slate-100 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{act.label}</span>
                        </button>
                      ))}
                    </div>
                  )
                )}
              </div>

              {(actionFeed[selected.id]?.length ?? 0) > 0 && (
                <div className="rounded-2xl bg-[#0f131b] border border-emerald-400/25 p-4 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Live Showcase Activity
                  </div>
                  {actionFeed[selected.id].map((line, i) => (
                    <div
                      key={`${line}-${i}`}
                      className="rounded-xl bg-white/[0.04] border border-white/[0.07] px-3 py-2 text-xs text-slate-200"
                    >
                      {line}
                    </div>
                  ))}
                </div>
              )}

              {/* Core Experience & Platform Modules */}
              {selected.coreModules && selected.coreModules.length > 0 && (
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Core Experience & Modules
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {selected.coreModules.map((mod) => (
                      <div
                        key={mod.title}
                        className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-1.5"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          {mod.tag}
                        </div>
                        <h5 className="text-sm font-semibold text-white">{mod.title}</h5>
                        <p className="text-xs leading-relaxed text-slate-300">{mod.summary}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* How Users Enter + Platform Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selected.entrySteps && selected.entrySteps.length > 0 && (
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      How to Enter
                    </h4>
                    <ol className="space-y-2.5">
                      {selected.entrySteps.map((step, idx) => (
                        <li key={step} className="flex items-start gap-2.5 text-xs text-slate-200">
                          <span className="w-5 h-5 rounded-full bg-white/[0.08] border border-white/12 font-mono text-[10px] font-semibold text-amber-200 flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Platform Summary
                    </h4>
                    <div className="space-y-2">
                      {(selected.editorialHighlights ?? []).map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-white/[0.07] last:border-b-0"
                        >
                          <span className="text-slate-400">{item.label}</span>
                          <span className="font-medium text-white text-right">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selected.websiteUrl && (
                    <a
                      href={selected.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="visit-live-site-footer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 text-amber-300" />
                      <span>Visit {selected.displayDomain ?? selected.websiteUrl}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* STUDIO CONCEPT DETAIL VIEW (CLEAN, NO FAKE REVENUE OR GAME BADGES) */
            (() => {
              const logs = actionFeed[selected.id] ?? [
                `${selected.architectureStack[0]} architecture blueprint ready for review.`,
                `${selected.wireframeTitle} interface flow mapped across desktop and mobile.`,
              ];

              return (
                <div className="space-y-5">
                  {/* Concept Tabs */}
                  <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10 w-fit">
                    {(
                      [
                        { id: 'preview', label: 'Concept Preview', Icon: Globe },
                        { id: 'brief', label: 'Product Brief', Icon: Layers },
                        { id: 'workflow', label: 'Studio Workflow', Icon: Cpu },
                      ] as const
                    ).map(({ id, label, Icon }) => {
                      const active = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`showcase-tab-${id}`}
                          onClick={() => setActiveTab(id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-white/15 text-white border border-white/20'
                              : 'text-slate-400 hover:text-slate-200 border border-transparent'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeTab === 'preview' && (
                    <div className="rounded-2xl bg-[#0f131b] border border-white/12 p-5 space-y-5">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                            {selected.wireframeTitle}
                          </div>
                          <h3 className="text-lg font-semibold text-white mt-0.5">
                            {selected.adHeadline}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                            {selected.pitch}
                          </p>
                        </div>
                        {selected.interactiveActions.length > 0 && (
                          <div className="flex flex-wrap gap-2 shrink-0">
                            {selected.interactiveActions.map((act) => (
                              <button
                                key={act.id}
                                type="button"
                                data-testid={`interactive-action-${act.id}`}
                                onClick={() => handleRunConceptAction(selected, act)}
                                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-100 bg-white/[0.08] hover:bg-amber-300 hover:text-slate-950 border border-white/15 transition-colors cursor-pointer"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                {act.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-2 rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5">
                          <div className="text-xs font-semibold text-white">
                            Interactive Concept Notes
                          </div>
                          <div className="space-y-2">
                            {logs.map((entry, idx) => (
                              <div
                                key={`${entry}-${idx}`}
                                className="rounded-lg bg-[#151b26] border border-white/[0.08] px-3 py-2 text-xs text-slate-200"
                              >
                                {entry}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
                          <div className="text-xs font-semibold text-white">Core Stack</div>
                          {selected.architectureStack.map((layer) => (
                            <div
                              key={layer}
                              className="rounded-lg bg-[#151b26] border border-white/[0.08] px-3 py-2 text-xs text-slate-200"
                            >
                              {layer}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'brief' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {(
                        [
                          ['01 · Problem', selected.pitchDeck.problem],
                          ['02 · Product Approach', selected.pitchDeck.solution],
                          ['03 · Target Audience', selected.targetMarket.primaryBuyer],
                          ['04 · Differentiation', selected.pitchDeck.moat],
                        ] as const
                      ).map(([title, copy]) => (
                        <div
                          key={title}
                          className="rounded-2xl bg-[#0f131b] border border-white/10 p-4 space-y-1.5"
                        >
                          <div className="font-mono text-[11px] font-semibold text-amber-300">
                            {title}
                          </div>
                          <p className="text-xs leading-relaxed text-slate-200">{copy}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'workflow' && (
                    <div className="space-y-3">
                      {selected.departmentTimeline.map((step) => (
                        <div
                          key={step.departmentId}
                          className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: step.accentHex }}
                              />
                              <span className="font-mono text-[11px] text-slate-400">
                                {step.durationLabel}
                              </span>
                              <span className="text-xs font-semibold text-white">
                                {step.departmentName}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {step.deliverableSummary}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#0f131b] border border-white/10 px-3 py-2 text-[11px] font-medium text-slate-200 shrink-0">
                            {step.keyArtifact}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
}

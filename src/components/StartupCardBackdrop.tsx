import type { StartupTheme } from '../sim/types';

export interface StartupThemeStyleMeta {
  id: StartupTheme;
  label: string;
  shortDesc: string;
  cardHoverClass: string;
  topAccentLine: string;
  swatchGradient: string;
  accentDotColor: string;
}

export const STARTUP_THEME_OPTIONS: StartupThemeStyleMeta[] = [
  {
    id: 'gaming',
    label: 'Gaming',
    shortDesc: 'Tactical HUD & cyan grid',
    cardHoverClass:
      'border-cyan-400/20 hover:border-cyan-300/55 hover:shadow-[0_22px_54px_rgba(0,0,0,0.62),0_0_32px_rgba(34,211,238,0.16)]',
    topAccentLine: 'from-transparent via-cyan-300/70 to-emerald-400/50',
    swatchGradient: 'linear-gradient(135deg, #06b6d4 0%, #10b981 100%)',
    accentDotColor: '#22d3ee',
  },
  {
    id: 'music',
    label: 'Music',
    shortDesc: 'Audio waves & lounge glow',
    cardHoverClass:
      'border-violet-400/20 hover:border-violet-300/55 hover:shadow-[0_22px_54px_rgba(0,0,0,0.62),0_0_34px_rgba(167,139,250,0.18)]',
    topAccentLine: 'from-transparent via-violet-400/70 to-amber-300/60',
    swatchGradient: 'linear-gradient(135deg, #8b5cf6 0%, #f59e0b 100%)',
    accentDotColor: '#a78bfa',
  },
  {
    id: 'video',
    label: 'Video',
    shortDesc: 'Cinema flare & crimson gold',
    cardHoverClass:
      'border-amber-400/20 hover:border-amber-300/55 hover:shadow-[0_22px_54px_rgba(0,0,0,0.62),0_0_34px_rgba(245,158,11,0.16)]',
    topAccentLine: 'from-transparent via-amber-300/75 to-rose-500/60',
    swatchGradient: 'linear-gradient(135deg, #be123c 0%, #f59e0b 100%)',
    accentDotColor: '#f59e0b',
  },
  {
    id: 'ai-tech',
    label: 'AI / Tech',
    shortDesc: 'Neural mesh & orbital arcs',
    cardHoverClass:
      'border-sky-400/20 hover:border-sky-300/55 hover:shadow-[0_22px_54px_rgba(0,0,0,0.62),0_0_32px_rgba(56,189,248,0.16)]',
    topAccentLine: 'from-transparent via-sky-400/70 to-indigo-400/55',
    swatchGradient: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',
    accentDotColor: '#38bdf8',
  },
  {
    id: 'custom',
    label: 'Custom',
    shortDesc: 'Architectural studio prism',
    cardHoverClass:
      'border-teal-300/18 hover:border-teal-200/48 hover:shadow-[0_22px_54px_rgba(0,0,0,0.62),0_0_30px_rgba(45,212,191,0.14)]',
    topAccentLine: 'from-transparent via-teal-300/65 to-amber-200/45',
    swatchGradient: 'linear-gradient(135deg, #14b8a6 0%, #d4a36a 100%)',
    accentDotColor: '#2dd4bf',
  },
];

export function getStartupThemeMeta(theme: StartupTheme): StartupThemeStyleMeta {
  return STARTUP_THEME_OPTIONS.find((t) => t.id === theme) ?? STARTUP_THEME_OPTIONS[3];
}

interface StartupCardBackdropProps {
  theme: StartupTheme;
  idSeed: string;
}

const EQ_BARS = [
  { x: 26, h: 36, delay: '0s', dur: '2.6s' },
  { x: 48, h: 58, delay: '0.25s', dur: '3.0s' },
  { x: 70, h: 46, delay: '0.5s', dur: '2.4s' },
  { x: 92, h: 74, delay: '0.15s', dur: '3.2s' },
  { x: 114, h: 54, delay: '0.7s', dur: '2.7s' },
  { x: 136, h: 84, delay: '0.35s', dur: '2.9s' },
  { x: 158, h: 64, delay: '0.85s', dur: '2.5s' },
  { x: 180, h: 48, delay: '0.45s', dur: '3.1s' },
  { x: 202, h: 78, delay: '0.1s', dur: '2.8s' },
  { x: 224, h: 58, delay: '0.6s', dur: '2.9s' },
  { x: 246, h: 42, delay: '0.9s', dur: '2.6s' },
  { x: 268, h: 68, delay: '0.3s', dur: '3.2s' },
  { x: 290, h: 52, delay: '0.55s', dur: '2.7s' },
  { x: 312, h: 72, delay: '0.2s', dur: '2.8s' },
  { x: 334, h: 46, delay: '0.75s', dur: '3.0s' },
  { x: 356, h: 34, delay: '0.4s', dur: '2.5s' },
];

export function StartupCardBackdrop({ theme, idSeed }: StartupCardBackdropProps) {
  const uid = idSeed.replace(/[^a-z0-9]/gi, '');

  if (theme === 'gaming') {
    return (
      <div
        aria-hidden="true"
        data-testid={`card-backdrop-${theme}`}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-60 group-hover:opacity-85 transition-opacity duration-300"
      >
        {/* Atmospheric Cyber-Tactical Volumetric Glow */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 65% at 78% 18%, rgba(6, 182, 212, 0.36) 0%, rgba(16, 185, 129, 0.18) 42%, transparent 74%), radial-gradient(ellipse 65% 55% at 15% 88%, rgba(16, 185, 129, 0.18) 0%, transparent 65%)',
          }}
        />

        <svg
          viewBox="0 0 420 460"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          fill="none"
        >
          <defs>
            <linearGradient id={`gam-beam-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#10b981" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`gam-grid-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#10b981" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle Diagonal Volumetric Light Beam */}
          <polygon points="180,0 380,0 260,310 90,310" fill={`url(#gam-beam-${uid})`} />

          {/* Isometric Tactical Floor Grid */}
          <g stroke={`url(#gam-grid-${uid})`} strokeWidth="0.9">
            {[-60, 0, 60, 120, 180, 240, 300, 360].map((x) => (
              <line key={`gl1-${x}`} x1={x} y1="0" x2={x + 170} y2="230" />
            ))}
            {[60, 120, 180, 240, 300, 360, 420, 480].map((x) => (
              <line key={`gl2-${x}`} x1={x} y1="0" x2={x - 170} y2="230" />
            ))}
          </g>

          {/* Glowing HUD Reticle Arcs (Upper-Right Spatial Focal Anchor) */}
          <g transform="translate(308, 108)">
            <g className="animate-spatial-spin">
              <circle
                r="76"
                stroke="#22d3ee"
                strokeOpacity="0.54"
                strokeWidth="1.25"
                strokeDasharray="44 18 14 18"
              />
              <circle
                r="58"
                stroke="#34d399"
                strokeOpacity="0.46"
                strokeWidth="1"
                strokeDasharray="24 20"
              />
            </g>
            <g className="animate-spatial-spin-rev">
              <circle
                r="40"
                stroke="#67e8f9"
                strokeOpacity="0.68"
                strokeWidth="1.35"
                strokeDasharray="18 10 4 10"
              />
            </g>
            {/* Spatial Isometric Wireframe Prism Inside Reticle */}
            <polygon
              points="0,-24 22,-11 22,12 0,25 -22,12 -22,-11"
              stroke="#67e8f9"
              strokeOpacity="0.78"
              strokeWidth="1.25"
              fill="#06b6d4"
              fillOpacity="0.12"
            />
            <polyline
              points="-22,-11 0,2 22,-11"
              stroke="#34d399"
              strokeOpacity="0.7"
              strokeWidth="1"
            />
            <line x1="0" y1="2" x2="0" y2="25" stroke="#34d399" strokeOpacity="0.7" strokeWidth="1" />
            {/* Reticle Crosshair Ticks */}
            <line x1="-90" y1="0" x2="-68" y2="0" stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="68" y1="0" x2="90" y2="0" stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="0" y1="-90" x2="0" y2="-68" stroke="#34d399" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="0" y1="68" x2="0" y2="90" stroke="#34d399" strokeOpacity="0.6" strokeWidth="1.2" />
          </g>

          {/* Floating Micro-Animated Telemetry Particles */}
          <g className="animate-spatial-drift">
            <circle cx="72" cy="84" r="2.2" fill="#22d3ee" fillOpacity="0.88" />
            <circle cx="134" cy="54" r="1.6" fill="#34d399" fillOpacity="0.82" />
            <circle cx="204" cy="146" r="2" fill="#67e8f9" fillOpacity="0.78" />
            <circle cx="364" cy="186" r="2.2" fill="#34d399" fillOpacity="0.82" />
            <circle cx="96" cy="176" r="1.5" fill="#22d3ee" fillOpacity="0.72" />
            <rect x="164" y="92" width="4" height="4" transform="rotate(45 166 94)" fill="#22d3ee" fillOpacity="0.68" />
          </g>
        </svg>
      </div>
    );
  }

  if (theme === 'music') {
    return (
      <div
        aria-hidden="true"
        data-testid={`card-backdrop-${theme}`}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-62 group-hover:opacity-85 transition-opacity duration-300"
      >
        {/* Warm Nocturnal Lounge Violet / Magenta / Amber Volumetric Gradient */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 84% 64% at 74% 20%, rgba(139, 92, 246, 0.42) 0%, rgba(217, 70, 239, 0.2) 44%, transparent 74%), radial-gradient(ellipse 72% 55% at 20% 72%, rgba(245, 158, 11, 0.26) 0%, transparent 66%)',
          }}
        />

        <svg
          viewBox="0 0 420 460"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          fill="none"
        >
          <defs>
            <linearGradient id={`mus-eq-${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#e879f9" stopOpacity="0.76" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id={`mus-wave-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity="0" />
              <stop offset="30%" stopColor="#e879f9" stopOpacity="0.72" />
              <stop offset="68%" stopColor="#fbbf24" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Holographic Vinyl / Spatial Audio Equalizer Rings */}
          <g transform="translate(304, 102)">
            <g className="animate-spatial-spin">
              <circle r="86" stroke="#a78bfa" strokeOpacity="0.38" strokeWidth="1" strokeDasharray="6 6" />
              <circle r="68" stroke="#e879f9" strokeOpacity="0.46" strokeWidth="1.25" strokeDasharray="34 14" />
              <circle r="50" stroke="#fbbf24" strokeOpacity="0.54" strokeWidth="1.1" strokeDasharray="20 12" />
            </g>
            <circle r="32" stroke="#c4b5fd" strokeOpacity="0.56" strokeWidth="1.25" fill="#7c3aed" fillOpacity="0.16" />
            <circle r="9" fill="#fbbf24" fillOpacity="0.72" />
          </g>

          {/* Flowing Harmonic Spatial Audio Ribbons */}
          <path
            d="M -20 144 C 64 96, 146 184, 232 132 C 304 86, 362 148, 440 116"
            stroke={`url(#mus-wave-${uid})`}
            strokeWidth="2.1"
          />
          <path
            d="M -20 166 C 78 128, 152 204, 248 154 C 318 114, 376 164, 440 140"
            stroke={`url(#mus-wave-${uid})`}
            strokeWidth="1.3"
            strokeOpacity="0.72"
          />

          {/* Multi-Band Animated Frequency Visualizer Bars Positioned in Upper Visual Canvas */}
          <g>
            {EQ_BARS.map((bar, idx) => (
              <rect
                key={`eq-${idx}`}
                x={bar.x}
                y={192 - bar.h}
                width="9"
                height={bar.h}
                rx="4.5"
                fill={`url(#mus-eq-${uid})`}
                className="animate-spatial-eq"
                style={{
                  animationDelay: bar.delay,
                  animationDuration: bar.dur,
                }}
              />
            ))}
          </g>

          {/* Subtle Ambient Floating Audio Motes */}
          <g className="animate-spatial-drift">
            <circle cx="84" cy="72" r="2.2" fill="#fbbf24" fillOpacity="0.82" />
            <circle cx="168" cy="96" r="1.8" fill="#e879f9" fillOpacity="0.82" />
            <circle cx="240" cy="64" r="1.8" fill="#a78bfa" fillOpacity="0.86" />
          </g>
        </svg>
      </div>
    );
  }

  if (theme === 'video') {
    return (
      <div
        aria-hidden="true"
        data-testid={`card-backdrop-${theme}`}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-62 group-hover:opacity-85 transition-opacity duration-300"
      >
        {/* Noir Cinema Deep Crimson & Theatrical Gold Ambient Glow */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 84% 58% at 72% 24%, rgba(245, 158, 11, 0.3) 0%, rgba(190, 18, 60, 0.22) 45%, transparent 76%), radial-gradient(ellipse 68% 50% at 18% 82%, rgba(185, 28, 28, 0.22) 0%, transparent 66%)',
          }}
        />

        <svg
          viewBox="0 0 420 460"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          fill="none"
        >
          <defs>
            <linearGradient id={`vid-ray-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
              <stop offset="48%" stopColor="#e11d48" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#9f1239" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`vid-flare-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0" />
              <stop offset="32%" stopColor="#f43f5e" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#fde68a" stopOpacity="0.95" />
              <stop offset="68%" stopColor="#f59e0b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`vid-orb-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.72" />
              <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#e11d48" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Theatrical Projector Light Rays */}
          <polygon points="420,0 290,0 40,260 220,260" fill={`url(#vid-ray-${uid})`} />
          <polygon points="395,20 345,20 150,240 245,240" fill={`url(#vid-ray-${uid})`} opacity="0.65" />

          {/* Widescreen 2.39:1 Cinema Framing Guides */}
          <g stroke="#fbbf24" strokeOpacity="0.35" strokeWidth="1">
            <line x1="28" y1="48" x2="392" y2="48" strokeDasharray="3 6" />
            <line x1="28" y1="200" x2="392" y2="200" strokeDasharray="3 6" />
            {/* Corner Cinema Crop Brackets */}
            <polyline points="28,66 28,48 48,48" strokeOpacity="0.68" strokeWidth="1.4" />
            <polyline points="372,48 392,48 392,66" strokeOpacity="0.68" strokeWidth="1.4" />
            <polyline points="28,182 28,200 48,200" strokeOpacity="0.68" strokeWidth="1.4" />
            <polyline points="372,200 392,200 392,182" strokeOpacity="0.68" strokeWidth="1.4" />
          </g>

          {/* Subtle Cinema Sprocket Perforations Along Left & Right Margins */}
          <g fill="#f59e0b" fillOpacity="0.22">
            {[62, 86, 110, 134, 158, 182].map((y) => (
              <g key={`sp-${y}`}>
                <rect x="12" y={y} width="6" height="10" rx="1.5" />
                <rect x="402" y={y} width="6" height="10" rx="1.5" />
              </g>
            ))}
          </g>

          {/* Smooth Animated Anamorphic Lens Flare Sweep */}
          <g className="animate-spatial-flare">
            <ellipse cx="268" cy="124" rx="56" ry="56" fill={`url(#vid-orb-${uid})`} />
            <rect x="10" y="122" width="400" height="4" rx="2" fill={`url(#vid-flare-${uid})`} />
            <rect x="74" y="118" width="272" height="12" rx="6" fill={`url(#vid-flare-${uid})`} opacity="0.28" />
          </g>

          {/* Film Aperture Ring */}
          <g transform="translate(268, 124)">
            <circle r="34" stroke="#fde68a" strokeOpacity="0.44" strokeWidth="1.1" />
            <circle r="20" stroke="#fb7185" strokeOpacity="0.42" strokeWidth="1" strokeDasharray="10 6" />
          </g>
        </svg>
      </div>
    );
  }

  if (theme === 'ai-tech') {
    return (
      <div
        aria-hidden="true"
        data-testid={`card-backdrop-${theme}`}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-60 group-hover:opacity-85 transition-opacity duration-300"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 76% 20%, rgba(56, 189, 248, 0.3) 0%, rgba(99, 102, 241, 0.2) 45%, transparent 74%), radial-gradient(ellipse 65% 55% at 20% 82%, rgba(99, 102, 241, 0.18) 0%, transparent 65%)',
          }}
        />
        <svg
          viewBox="0 0 420 460"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          fill="none"
        >
          {/* Orbital Signal Arcs */}
          <g transform="translate(300, 114)">
            <g className="animate-spatial-spin">
              <ellipse rx="94" ry="42" transform="rotate(-24)" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.1" />
              <ellipse rx="78" ry="34" transform="rotate(32)" stroke="#818cf8" strokeOpacity="0.42" strokeWidth="1.1" />
            </g>
            <circle r="22" stroke="#7dd3fc" strokeOpacity="0.58" strokeWidth="1.2" fill="#0ea5e9" fillOpacity="0.14" />
          </g>

          {/* Neural Constellation Lattice */}
          <g stroke="#38bdf8" strokeOpacity="0.3" strokeWidth="0.9">
            <line x1="68" y1="74" x2="152" y2="118" />
            <line x1="152" y1="118" x2="234" y2="86" />
            <line x1="234" y1="86" x2="300" y2="114" />
            <line x1="152" y1="118" x2="122" y2="188" />
            <line x1="122" y1="188" x2="226" y2="178" />
            <line x1="226" y1="178" x2="300" y2="114" />
          </g>
          <g className="animate-spatial-drift" fill="#7dd3fc">
            <circle cx="68" cy="74" r="3" fillOpacity="0.72" />
            <circle cx="152" cy="118" r="3.5" fillOpacity="0.85" />
            <circle cx="234" cy="86" r="2.8" fillOpacity="0.75" />
            <circle cx="122" cy="188" r="2.4" fillOpacity="0.65" />
            <circle cx="226" cy="178" r="2.8" fillOpacity="0.72" />
          </g>
        </svg>
      </div>
    );
  }

  // 'custom' theme — Architectural Studio Prism
  return (
    <div
      aria-hidden="true"
      data-testid="card-backdrop-custom"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-60 group-hover:opacity-85 transition-opacity duration-300"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 75% 20%, rgba(45, 212, 191, 0.28) 0%, rgba(212, 163, 106, 0.16) 46%, transparent 75%), radial-gradient(ellipse 65% 50% at 18% 82%, rgba(212, 163, 106, 0.18) 0%, transparent 65%)',
        }}
      />
      <svg
        viewBox="0 0 420 460"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        fill="none"
      >
        <g transform="translate(302, 114)">
          <g className="animate-spatial-spin">
            <polygon
              points="0,-68 59,-34 59,34 0,68 -59,34 -59,-34"
              stroke="#5eead4"
              strokeOpacity="0.44"
              strokeWidth="1.1"
            />
          </g>
          <g className="animate-spatial-spin-rev">
            <polygon
              points="0,-42 36,-21 36,21 0,42 -36,21 -36,-21"
              stroke="#f5d0a9"
              strokeOpacity="0.54"
              strokeWidth="1.2"
              fill="#14b8a6"
              fillOpacity="0.1"
            />
          </g>
        </g>
        <g stroke="#5eead4" strokeOpacity="0.22" strokeWidth="0.9">
          <path d="M 0 180 Q 190 95 420 165" />
          <path d="M 0 215 Q 200 135 420 205" stroke="#f5d0a9" strokeOpacity="0.24" />
        </g>
      </svg>
    </div>
  );
}

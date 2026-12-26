# BHAG PRIX (`bhag-prix-site`) — Architecture & Build Plan

> **Event:** `21.02.2027 · JLN Stadium, New Delhi · 28.5828° N, 77.2344° E`  
> **Stack:** Vite + React 18/19 + TypeScript + GSAP (`ScrollTrigger`) + Lenis + React Three Fiber / Three.js  
> **Visual Mandate:** Pure `#000000` black ground · Muted coral red `#e8563c` (minimal glow, zero chrome, zero team livery, zero white sections) · `Michroma` display + `JetBrains Mono` HUD/telemetry.

---

## 0. Local Reference Repo Audit (`design-repos/`)

Inspected locally before authoring this contract:

| Repo | Version / Package | Key Exports & Patterns | How `bhag-prix-site` Uses It |
| --- | --- | --- | --- |
| `GSAP` | `gsap@3.15.1` | ESM plugins: `ScrollTrigger`, `Observer`, `Flip`, `CustomEase`, `SplitText`, `ScrambleTextPlugin`, `MotionPathPlugin`, `DrawSVGPlugin` | **Core dependency.** `ScrollTrigger` drives the single master `0 -> 1` timeline synced with Lenis; `ScrambleTextPlugin` / `Observer` optional for telemetry ticks & chapter jumps. Register once in `src/main.tsx`. |
| `hairline` | `@lucasmarkes/hairline@0.5.1` | 33 pointer-reactive isometric SVG line figures (`terrain`, `phosphor`, `riffle`, `slow`, `turntable`, `exploded`, etc.); `create(spec, el, options)` returning `{ update, destroy }`, `HairlineOptions` (`intensity`, `theme`, `label`, `onRead`, `play`), React wrapper `@lucasmarkes/hairline/react` | **Optional UI micro-accent.** Zero WebGL cost. Can be adapted for tiny telemetry glyphs (e.g., `phosphor` dot-matrix status or `riffle` card stack cues) styled with `--color-coral` strokes. Never replace the 3D stadium or F1 car with Hairline figures. |
| `liquid-glass-react` | `liquid-glass-react@1.1.1` | React component (`>=18`) using SVG `<feDisplacementMap>` + chromatic edge mask (`mode`: `"standard" \| "polar" \| "prominent" \| "shader"`, `displacementScale`, `aberrationIntensity`, `cornerRadius`) with mouse-tracking border highlight | **Reference pattern only (toned down).** Its bright white specular sheen fights BHAG PRIX's matte dark-metal spec. Borrow the edge-only SVG filter / subtle hover sheen pattern for `ClaimOverlay` frame or `TacticalButton`, stripped to dark `#0a0a0a` + `#e8563c` hairline borders (`opacity <= 0.25`). |
| `shadergradient` | `@shadergradient/react@2.4.25` (peers: `three >= 0.150`, `@react-three/fiber >= 8.0`) | `ShaderGradientCanvas`, `ShaderGradient`, `presets`, `types`, `formatUrlString` | **DO NOT mount `<ShaderGradientCanvas>`.** It spawns its own `<Canvas>`, which violates the **One Canvas Rule**. Borrow GLSL noise/flow conventions only if needed inside `MasterCanvas` shaders. |

---

## 1. Non-Negotiable Architecture Rules

1. **Single-URL 10-Chapter Scroll Order:**  
   `00 Hero / Notify` → `01 Manifesto (21 FEB)` → `02 The Arena` → `03 On Track / Format` → `04 The Grid (P100→P1)` → `05 Grid Archive` → `06 Off Track` → `07 Kit / Tickets` → `08 Partners` → `09 Lights Out + Footer`.
2. **One Canvas Rule:**  
   Exactly **one** `<Canvas>` (`MasterCanvas`) fixed at `inset: 0; z-index: 0; pointer-events: none` (with raycasting bridged from `window` pointer events so DOM clicks never block shader interaction). Zero secondary WebGL contexts anywhere in the app — including inside `DriverCard3D` (which uses **CSS 3D `perspective` + `rotateX`/`rotateY` transforms** and `<canvas>` 2D only for PNG export).
3. **Scroll = Camera (Bidirectional):**  
   A single GSAP `ScrollTrigger` master timeline maps scroll progress `p ∈ [0, 1]` to a mutable `scrollStateRef` (never React `useState` per frame!). Three.js `useFrame` reads `scrollStateRef.current` and smoothly `lerp`s camera position, lookAt target, layer opacities, and shader uniforms. Scrolling backward reverses every transition seamlessly.
4. **Claiming Never Waits for 3D:**  
   If WebGL is missing, context is lost, or device is flagged low-tier, `MasterCanvas` degrades to flat pixel stills per chapter while keeping all DOM chapters, Grid claiming, and 1080×1920 Driver Card PNG export 100% functional.
5. **No Payment Wall Blocking Virality:**  
   Open slot claim uses local state + Instagram handle. Ticket conversion routes out via **"Register on District"** CTAs in `Ch 00`, `Ch 07`, and `Ch 09`.

---

## 2. Exact File Tree (`/Users/mayankkumar/.gemini/antigravity/scratch/bhag-prix-site/`)

```text
bhag-prix-site/
├── index.html                          # Google Fonts (Michroma, JetBrains Mono), pure black body bg
├── package.json                        # vite, react, typescript, gsap, lenis, three, @react-three/fiber, @react-three/drei, qrcode (or inline canvas QR)
├── tsconfig.json
├── vite.config.ts                      # Chunk splitting (three, gsap), assetsInlineLimit: 0 for GLB/MP4
├── docs/
│   └── ARCHITECTURE.md                 # This file
├── public/
│   └── assets/                         # Mapped exhaustively in Section 7 (29 files)
│       ├── brand/
│       ├── car/
│       ├── images/
│       ├── stadium/                    # Reserved for extracted jln-stadium.html shader/geometry notes
│       └── videos/
└── src/
    ├── main.tsx                        # Registers GSAP ScrollTrigger, mounts <App />
    ├── App.tsx                         # Boots Lenis + Master ScrollTrigger + WebGL gate + chapter stack + ClaimOverlay portal
    ├── types/
    │   └── index.ts                    # Shared TS interfaces (GridSlot, ClaimPayload, ScrollState, etc.)
    ├── styles/
    │   ├── tokens.css                  # Exact CSS custom properties (colors, typography, z-index, spacing, motion)
    │   └── global.css                  # Reset, pure black canvas, reduced-motion rules, crosshatch utilities
    ├── data/
    │   ├── raceData.ts                 # Event metadata, 10-chapter specs, scroll stops, format stats, kits, partners, District URL
    │   └── mockGridData.ts             # Seeded Men & Women P100→P1 grids + localStorage store + // TODO: Connect backend API & moderation hooks
    ├── lib/
    │   ├── deviceCapability.ts         # WebGL probe, tier classifier ('high'|'mid'|'low'|'none'), DPR cap (1.5), mobile dot cap (<768px)
    │   ├── scrollTimeline.ts           # Single GSAP ScrollTrigger + Lenis bridge, mutable ScrollState ref, lerp helpers, chapter jump API
    │   ├── soundEngine.ts              # Optional Web Audio API synthesizer (clicks, lock chime, 5-light start tones) — OFF by default
    │   └── qrGenerator.ts              # Pure JS/canvas QR matrix generator (zero network dependency) encoding slot deep-link URL
    ├── hooks/
    │   ├── useDeviceCapability.ts      # Memoized capability + viewport listener + WebGL context-lost state
    │   ├── useVisibilityPause.ts       # Pauses rAF/Lenis/shader time when document.hidden === true
    │   └── useGridStore.ts             # React store wrapping mockGridData.ts (Men/Women split, claim, challenge/adjacent slot)
    └── components/
        ├── hud/
        │   ├── FixedHUD.tsx            # Corner telemetry frame (BHAG PRIX | NIGHT RACE / JLN STADIUM | 28.5828 N, 77.2344 E | live chapter & P-range)
        │   ├── Countdown.tsx           # Live UTC/IST countdown to 21 FEB 2027 18:00 IST (JetBrains Mono tabular-nums)
        │   ├── SoundToggle.tsx         # Mute/unmute toggle chip (defaults OFF, unlocks AudioContext on click)
        │   └── ProgressBar.tsx         # 1px coral vertical/bottom scroll scrub bar with 10 chapter tick markers + click-to-jump
        ├── ui/
        │   ├── TacticalButton.tsx      # Dark matte-metal button, coral hairline border, optional shockwave ring on press
        │   ├── HairlineCard.tsx        # 1px coral/muted-border card container, corner ticks, zero bright glow
        │   ├── SegmentedToggle.tsx     # Accessible Men / Women grid switch (+ optional All/Open/Claimed filter)
        │   ├── ClaimInput.tsx          # Monospace uppercase tactical form input with inline validation state
        │   ├── GridPlate.tsx           # Standing plate card (P100→P1): status badge, runner/club preview, hover scale + dim siblings
        │   ├── CrosshatchOverlay.tsx   # Pointer-events-none SVG pattern layer referencing /assets/brand/crosshatch-pattern.svg
        │   └── LoadingLine.tsx         # Minimal 1px coral loading bar (used while lazy-loading f1-car.glb or booting canvas)
        ├── canvas/
        │   ├── MasterCanvas.tsx        # SINGLE fixed <Canvas> obeying One Canvas Rule + ErrorBoundary + contextlost fallback
        │   ├── JLNStadiumScene.tsx     # Exact procedural JLN Stadium geometry + vertex/fragment flow shader (cursor/finger ray)
        │   ├── SafetyCarScene.tsx      # Lazy-loads /assets/car/f1-car.glb (Draco-aware), overrides ALL materials to black+coral pixel/crosshatch
        │   ├── PixelParticles.tsx      # Subtle atmospheric square-pixel dust + Ch 09 lights-out burst emitter
        │   └── shaders/
        │       ├── stadiumFlow.glsl.ts # Vertex/fragment shader extracted verbatim from jln-stadium.html
        │       └── coralCrosshatch.glsl.ts # Screen/object-space black + coral pixel/crosshatch ShaderMaterial for F1 car
        ├── chapters/
        │   ├── Ch00HeroNotify.tsx      # 00: Hero emblem, tagline, Notify email hook, "Register on District" CTA, hero loop backdrop
        │   ├── Ch01Manifesto.tsx       # 01: Monumental 21 FEB 2027 block + crisp Night Race manifesto
        │   ├── Ch02Arena.tsx           # 02: JLN Stadium New Delhi specs, aerial/elevation fallback when WebGL off
        │   ├── Ch03Format.tsx          # 03: 5×1 km Qualifiers → P100 Cutoff → 1 Mile Final + track-loop.svg + Safety Car trigger
        │   ├── Ch04Grid.tsx            # 04: Interactive Men/Women Grid (P100→P1), search/filter, tap plate → ClaimOverlay
        │   ├── Ch05Archive.tsx         # 05: Flat, fast photo wall (Grid Archive) with zero heavy WebGL distortion
        │   ├── Ch06OffTrack.tsx        # 06: Off-track culture, run clubs, tunnel/crowd reels, afterparty teaser
        │   ├── Ch07KitTickets.tsx      # 07: Official race kit (kit-01/kit-02), ticket tiers, primary "Register on District" CTA
        │   ├── Ch08Partners.tsx        # 08: Founding/presenting partner hairline grid + partner inquiry hook
        │   └── Ch09LightsOutFooter.tsx # 09: 5-red-lights gantry sequence → lights out burst → pixel logo + District CTA + footer
        └── claim/
            ├── ClaimOverlay.tsx        # Modal triggered by plate tap: scale-up, sibling dim, shockwave, claim/challenge form, LOCK MY POSITION
            ├── DriverCard3D.tsx        # Interactive CSS-3D tilt & flip Instagram Story card preview (front: identity/photo; back: QR + stats)
            └── DriverCardExporter.ts   # Pure HTML5 2D canvas renderer -> 1080×1920 downloadable PNG with embedded QR code back to grid slot
```

---

## 3. Core TypeScript Interfaces (`src/types/index.ts`)

```ts
export type GenderDivision = 'men' | 'women';

export type SlotStatus = 'open' | 'claimed' | 'challenged';

export type ChapterId =
  | 'ch00-hero'
  | 'ch01-manifesto'
  | 'ch02-arena'
  | 'ch03-format'
  | 'ch04-grid'
  | 'ch05-archive'
  | 'ch06-offtrack'
  | 'ch07-kit-tickets'
  | 'ch08-partners'
  | 'ch09-lights-out';

export interface GridSlot {
  id: string;                 // e.g. "M-P01", "W-P42"
  division: GenderDivision;
  position: number;           // 1..100 (rendered P100 -> P1)
  status: SlotStatus;
  runnerName?: string;
  club?: string;
  fiveKTime?: string;         // "MM:SS", e.g. "16:42"
  igHandle?: string;          // normalized without leading "@" or with "@" on display
  city?: string;              // Delhi | Mumbai | Bengaluru | etc.
  photoDataUrl?: string;      // Optional cropped local preview (never persisted unmoderated remotely)
  claimedAt?: string;         // ISO string
  challengersCount?: number;  // Incremented when rivalry challenge policy is used
  isMockSeed?: boolean;       // Marks pre-seeded realistic runner rows
}

export interface ClaimPayload {
  slotId: string;
  division: GenderDivision;
  mode: 'claim' | 'challenge' | 'take-adjacent';
  runnerName: string;
  club: string;
  fiveKTime: string;
  igHandle: string;
  photoDataUrl?: string;
}

export interface DriverCardData {
  slotId: string;
  division: GenderDivision;
  positionLabel: string;      // "P01" .. "P100"
  runnerName: string;
  club: string;
  fiveKTime: string;
  igHandle: string;
  photoDataUrl?: string;
  gridShareUrl: string;       // e.g. "https://bhagprix.com/#grid?slot=M-P01"
  issuedAt: string;
}

export interface ScrollState {
  progress: number;           // Raw ScrollTrigger progress [0..1]
  smoothProgress: number;     // Lerped progress [0..1] consumed by camera & shaders
  velocity: number;           // Signed velocity for subtle tilt / particle drift
  direction: 1 | -1;          // 1 = forward, -1 = reverse
  activeChapter: ChapterId;
  activeChapterIndex: number; // 0..9
  lightsOutPhase: number;     // 0 = idle, 1..5 = red lights lit, 6 = burst, 7 = logo hold
  pointerNDC: { x: number; y: number }; // [-1..1] for stadium ray flow shader
  isPaused: boolean;          // True when tab hidden or reduced-motion static mode
  safetyCarLoadRequested: boolean; // Flips true once progress >= 0.25 (near Ch 03)
}

export type DeviceTier = 'high' | 'mid' | 'low' | 'none';

export interface DeviceCapability {
  tier: DeviceTier;
  webglSupported: boolean;
  isMobile: boolean;          // viewport width < 768px
  prefersReducedMotion: boolean;
  dpr: number;                // Strictly capped at 1.5
  stadiumDotCap: number;      // Desktop high: full, mid: 65%, mobile: 35%
  particleCount: number;      // Desktop high: 450, mid: 250, mobile: 90, low/none: 0
  allow3DSafetyCar: boolean;  // False on 'low' | 'none' -> immediate flat fallback
}

export type SoundEvent = 'hover' | 'click' | 'plateTap' | 'lock' | 'lightTick' | 'lightsOut';
```

---

## 4. Design Tokens (`src/styles/tokens.css`)

```css
:root {
  /* Core Palette — Exact Spec (No gradients, no white sections) */
  --color-bg: #000000;
  --color-surface: #0a0808;
  --color-surface-elevated: #120d0c;
  --color-coral: #e8563c;
  --color-coral-highlight: #f88066;
  --color-coral-shade: #7a2216;
  --color-coral-dim: #3e100b;
  --color-text: #f2ede7;
  --color-text-muted: #a89f96;
  --color-border: rgba(232, 86, 60, 0.32);
  --color-border-strong: rgba(232, 86, 60, 0.78);
  --color-border-subtle: rgba(168, 159, 150, 0.18);

  /* Typography */
  --font-display: 'Michroma', sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

  /* Fluid Type Scale */
  --text-hero: clamp(2.1rem, 6.2vw, 5.5rem);
  --text-chapter: clamp(1.35rem, 3.2vw, 2.75rem);
  --text-hud: clamp(0.625rem, 0.78vw, 0.75rem);
  --text-body: clamp(0.875rem, 1.05vw, 1rem);

  /* Spacing & Layout */
  --hud-inset: clamp(14px, 2vw, 28px);
  --content-max: 1360px;
  --radius-none: 0px;
  --radius-card: 2px;

  /* Z-Index Stack (Strict Layering) */
  --z-canvas: 0;
  --z-crosshatch: 1;
  --z-chapters: 10;
  --z-hud: 40;
  --z-overlay: 80;
  --z-driver-card: 90;
  --z-loading: 100;

  /* Motion */
  --ease-tactical: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 160ms;
  --dur-med: 320ms;
  --dur-shock: 620ms;
}
```

---

## 5. One Canvas Rule & 3D Scene Architecture

### 5.1 `MasterCanvas.tsx`
- Renders a **single** R3F `<Canvas>`:
  - `dpr={capability.dpr}` (hard cap `1.5`)
  - `gl={{ antialias: tier !== 'low', alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }}`
  - `scene.background = new THREE.Color('#000000')`
  - Wrapped in React `ErrorBoundary` + `webglcontextlost` / `webglcontextrestored` listeners. On context loss or `!webglSupported`, unmounts `<Canvas>` and sets `data-render-mode="fallback"` on `<html>` so every chapter shows its crisp coral crosshatch still instantly.
- Inside `<Canvas>`, mounts 3 coordinated layer groups whose `visible` flag and uniform `uOpacity` cross-fade strictly from `scrollStateRef.current.smoothProgress`:
  1. `<JLNStadiumScene />` — active `0.00 → 0.42` and returning silhouette `0.85 → 1.00`.
  2. `<SafetyCarScene />` — lazy-mounted via `React.Suspense` once `scrollStateRef.current.safetyCarLoadRequested` is `true` (progress `>= 0.25`, pre-warming before Ch 03); active `0.33 → 0.54`.
  3. `<PixelParticles />` — subtle atmospheric square dots across `0.00 → 1.00` + Ch 09 radial burst at `lightsOutPhase === 6`.
- Uses a `pointermove` / `touchmove` listener on `window` to update `scrollStateRef.current.pointerNDC` because the canvas has `pointer-events: none` (DOM buttons/plates remain 100% clickable).

### 5.2 `JLNStadiumScene.tsx` (Procedural Geometry + Flow Shader)
> **Source Note:** `jln-stadium.html` was not found in `/Users/mayankkumar/.gemini/antigravity/scratch/` during architecture inspection. When supplied, drop it into `public/assets/stadium/jln-stadium.html` and extract its **exact** procedural generator functions and GLSL strings verbatim into `src/components/canvas/shaders/stadiumFlow.glsl.ts` and `JLNStadiumScene.tsx` — **do not rebuild from scratch**.

Exact procedural sub-assemblies required in the stadium group:
1. **48 petal roof sails** (cantilevered radial truss membrane ring)
2. **X-braced outer facade** (structural steel ring framing)
3. **2-tier seating bowl** (lower + upper concentric point/wire rings)
4. **2 big screens** (opposite end-zone scoreboards)
5. **9-lane track with lapping pulse** (animated coral pulse shader traveling along track oval)
6. **Field furniture** (inner pitch markings, timing gantry, subtle cones/pit markers)
7. **8 floodlight masts** (perimeter lattice towers, muted coral caps — zero blown-out white glare)
8. **Dissolving square pixels** (vertex/fragment flow shader driven by `uPointerRay`, `uTime`, `uDissolve`, and `uOpacity`)

**Mobile Cap:** Respect `capability.stadiumDotCap` by striding/subsampling the procedural vertex buffer at build time (never allocating full desktop buffers on mobile).

### 5.3 `SafetyCarScene.tsx` (`/assets/car/f1-car.glb` — 38 MB)
- Uses `useGLTF('/assets/car/f1-car.glb', true)` (Draco decoder path configured cleanly; keep self-hosted or CDN Draco decoder documented in `vite.config.ts`).
- **Mandatory Material Override:** Traverse every `THREE.Mesh` on load and replace its original material (NO chrome, NO reflections, NO team livery!) with a single shared `coralCrosshatchShaderMaterial`:
  - Base fill: `#050404` matte black
  - Edge fresnel / surface normal hatch: `#e8563c` + `#7a2216` diagonal crosshatch & square pixel grid
  - Specular highlight: strictly `0` (flat tactical print aesthetic)
  - Optional subtle wireframe overlay (`opacity: 0.14`, `#e8563c`) for technical silhouette read.
- **Zero-Blocking Loading UX:** Until `f1-car.glb` finishes parsing (or if `allow3DSafetyCar === false`), Ch 03 displays `/assets/images/safety-car-fallback.jpg` immediately with `<LoadingLine />`. Once ready, cross-fades opacity smoothly over `450ms`.

### 5.4 `PixelParticles.tsx`
- `THREE.Points` with square-pixel fragment shader (`gl_PointCoord` hard box, no soft radial glow blobs), colored in `#3e100b` / `#7a2216` / `#e8563c`.
- Drift subtly with scroll `velocity`; switches to outward radial burst on Ch 09 `lightsOutPhase === 6`.
- Count strictly capped by `capability.particleCount` (`0` on low/none tier).

---

## 6. Master Scroll Timeline Contract (`0% -> 100%`)

Driven by **Lenis** (`lerp: 0.08`, `smoothWheel: true`) piped into `gsap.ticker` + **GSAP `ScrollTrigger.create({ trigger: '#scroll-track', start: 'top top', end: 'bottom bottom', scrub: true })`**.

| Scroll Band | Chapter(s) | DOM Visibility | Camera & 3D Scene Choreography (Lerped; Reversible) | Audio Hook (if ON) |
| --- | --- | --- | --- | --- |
| **`0% – 10%`** | `Ch 00 Hero / Notify` | Emblem, `NOTIFY NOW`, District CTA, `bhag-loop-02.mp4` muted ambient layer | High wide orbit around JLN Stadium (`r: 135, y: 52 → r: 118, y: 40`). Cursor ray gently displaces roof pixel flow. | Optional UI click |
| **`10% – 20%`** | `Ch 01 Manifesto` | Monumental `21 FEB 2027` date block + 3-line manifesto | Slow pitch drop toward roof rim (`y: 40 → 26`), stadium dissolves slightly at edges (`uDissolve: 0.0 → 0.18`). | — |
| **`20% – 35%`** | `Ch 02 The Arena` | JLN Stadium specs, coordinates, elevation fallback if no WebGL | **Arena Dive:** Camera plunges over X-braced facade into 2-tier bowl overlooking 9-lane track (`r: 118 → 44, y: 26 → 18`). At `25%`, trigger lazy preload of `f1-car.glb`. | — |
| **`35% – 50%`** | `Ch 03 On Track / Format` | `5×1 km → P100 → 1 Mile Final`, `track-loop.svg`, Safety Car fallback cross-fade | Stadium fades smoothly (`uOpacity: 1 → 0.12`). **Safety Car Orbit:** Low tracking camera circles `f1-car.glb` at wheel-level (`y: 1.4 → 2.6`, azimuth `−35° → +145°`). | — |
| **`50% – 70%`** | `Ch 04 The Grid (P100→P1)` | Interactive Men/Women Grid (`GridPlate` tunnel / responsive columns), filter bar | **Grid Fly-Through:** Safety Car exits (`uOpacity → 0`). Camera pulls straight along central corridor (`z: +40 → -40`, perspective vanishing point), subtle coral lane ticks pulse past as user scrolls `P100 → P1`. | `plateTap` on select |
| **`70% – 85%`** | `Ch 05 Archive` · `Ch 06 Off Track` · `Ch 07 Kit / Tickets` · `Ch 08 Partners` | Fast flat photography wall, reel strip, kit showcase, District CTA, partner grid | **Archive Flatten:** Camera levels to orthographic-feel flat plane (`fov` subtly narrows, `uOpacity` of stadium/car = `0`). Only ultra-light sparse `PixelParticles` remain behind flat DOM content so photos stay razor sharp & 60 fps. | Optional UI click |
| **`85% – 100%`** | `Ch 09 Lights Out + Footer` | 5-light start gantry UI, final tagline, pixel logo lockup, District CTA, footer | Stadium silhouette ghost returns subtly behind gantry. Progress drives `lightsOutPhase`: `85–88%` Light 1 · `88–90%` Light 2 · `90–92%` Light 3 · `92–94%` Light 4 · `94–96%` Light 5 · `96–98%` **ALL OUT + coral pixel burst** · `98–100%` clean `logo-pixel.png` hold. Reverse scroll extinguishes lights cleanly. | `lightTick` (×5) → `lightsOut` |

**Reverse Scroll Guarantee:** `smoothProgress` uses frame-rate-independent damping (`1 - Math.exp(-k * dt)` with `k = 8`). Because every camera coordinate, opacity, and light state is a pure function `f(smoothProgress)`, scrolling from `100% → 0%` deterministically replays the entire journey in reverse.

**Chapter Jump API:** Clicking any tick on `ProgressBar` or nav anchor calls `lenis.scrollTo(sectionEl, { duration: 1.1 })`, preserving ScrollTrigger scrub sync.

---

## 7. Claim Flow, Driver Card 3D & PNG Exporter

1. **Tap Plate (`Ch 04 Grid`):**  
   Selected `GridPlate` scales up (`1.06`), non-selected plates dim (`opacity: 0.28`), a single coral shockwave ring expands (`--dur-shock`), and `ClaimOverlay` mounts.
2. **Claim / Challenge Form:**  
   - Fields: `Runner Name`, `Run Club`, `5K Time` (`MM:SS` validator), `Instagram Handle` (`@auto-prefix`), optional photo upload (client-side `<input type="file" accept="image/*">` resized to square `600×600` max DataURL via canvas).
   - CTA: **`LOCK MY POSITION`**.
   - Local state writes immediately to `localStorage` (`bhag_prix_grid_v1`).
   - Explicit backend hooks inside `src/data/mockGridData.ts`:
     ```ts
     // TODO: Connect backend API (POST /api/grid/claim, GET /api/grid?division=men|women)
     // TODO: moderation queue (screen runnerName, club, igHandle, photoDataUrl before public broadcast)
     ```
3. **`DriverCard3D.tsx`:**  
   - Pure CSS 3D card (`perspective: 1200px`, `transform-style: preserve-3d`), tilts with pointer/gyroscope and flips smoothly on tap to reveal QR code + telemetry back.
   - Respects the **One Canvas Rule** (no extra WebGL context!).
4. **`DriverCardExporter.ts`:**  
   - Generates an exact **`1080 × 1920` (9:16 Instagram Story)** PNG purely on an offscreen HTML5 2D `<canvas>`:
     - `#000000` background + crisp crosshatch border frame
     - `BHAG PRIX` header + `21 FEB 2027 · JLN STADIUM`
     - Giant coral `P01`–`P100` position badge + `MEN'S GRID` / `WOMEN'S GRID` tag
     - Optional runner photo crop (grayscale + coral duotone wash option)
     - Runner Name (`Michroma`), `@handle`, Run Club, 5K Time (`JetBrains Mono`)
     - Embedded crisp QR code generated locally via `src/lib/qrGenerator.ts` pointing to `/?slot=M-P01#ch04-grid`
   - Triggers instant download: `bhag-prix-M-P01.png` (plus Web Share API button on supported mobile browsers).

---

## 8. Open-Decision Defaults (Single-Point Config in `src/data/raceData.ts`)

| Decision | Default Chosen for Build | Why | Swap Location |
| --- | --- | --- | --- |
| **Claimed Slot Policy** | **Allow rivalry challenge OR jump to nearest adjacent open slot** (`CLAIM_POLICY = 'challenge_or_adjacent'`) | Keeps every claimed plate interactive and fuels social rivalry without locking latecomers out. | `src/data/raceData.ts` → `SITE_CONFIG.claimPolicy` |
| **Pre-Seeded Grid Data** | **Realistic seeded claims (~28% Men, ~24% Women)** across Delhi, Mumbai, Bengaluru clubs (e.g., *Delhi Run Collective, Lodhi Garden Pacers, Bombay Running Club, Indiranagar Roadrunners, Gurgaon Track Club*) marked `isMockSeed: true` | Makes the P100→P1 tunnel feel alive on first load while keeping plenty of open hero slots. | `src/data/mockGridData.ts` → `SEEDED_CLAIMS` |
| **Claim Gate / Payment** | **Open claim with Instagram handle** (zero payment wall blocking the viral card). External **"Register on District"** CTA placed prominently in `Ch 00`, `Ch 07`, and `Ch 09`. | Maximizes Story-card sharing; converts traffic to ticketing without friction. | `src/data/raceData.ts` → `SITE_CONFIG.districtUrl` |
| **Moderation** | Client-side profanity/format check + local flag `// TODO: moderation queue` before remote publish | Ready for API drop-in without blocking local prototype testing. | `src/data/mockGridData.ts` → `submitClaim()` |
| **Sound Default** | **OFF** by default (`SoundToggle` chip in HUD) | Complies with browser autoplay policy and keeps race focus sharp until opted in. | `src/lib/soundEngine.ts` |

---

## 9. Exact Asset Mapping (`/public/assets/` — All 29 Files)

Every file verified on disk inside `/Users/mayankkumar/.gemini/antigravity/scratch/bhag-prix-site/public/assets/`:

| Asset Path | Size | Chapter / Module | Role |
| --- | --- | --- | --- |
| `/assets/brand/crosshatch-pattern.svg` | 4 KB | `CrosshatchOverlay.tsx`, `DriverCardExporter.ts` | Reusable coral/black crosshatch SVG tile overlay |
| `/assets/brand/logo-coral.png` | 16 KB | `FixedHUD.tsx`, `Ch00HeroNotify.tsx`, `DriverCard3D.tsx` | Clean coral-red `BHAG` emblem |
| `/assets/brand/logo-pixel.png` | 24 KB | `Ch09LightsOutFooter.tsx`, `DriverCardExporter.ts` | Pixelated coral-red `BHAG` lockup for Lights Out reveal & footer |
| `/assets/car/f1-car.glb` | 38 MB | `SafetyCarScene.tsx` (`Ch 03`) | Lazy-loaded 3D F1 car, Draco-aware, overridden to black+coral pixel/crosshatch material |
| `/assets/images/jln-poster.jpg` | 436 KB | `Ch02Arena.tsx`, `MasterCanvas.tsx` fallback | Primary flat stadium fallback still when WebGL unavailable/low-tier |
| `/assets/images/jln-key-visual.png` | 80 KB | `Ch00HeroNotify.tsx`, `Ch02Arena.tsx`, `og:image` | Secondary coral crosshatch JLN key visual |
| `/assets/images/safety-car-fallback.jpg` | 324 KB | `Ch03Format.tsx`, `SafetyCarScene.tsx` | Immediate visual while 38 MB `f1-car.glb` loads, or permanent still on low-tier/no-WebGL |
| `/assets/images/track-loop.svg` | 4 KB | `Ch03Format.tsx` | Geometric `1 KM` 5-lane loop diagram with P100 cutoff callout |
| `/assets/images/ontrack-start.png` | 124 KB | `Ch03Format.tsx`, `Ch09LightsOutFooter.tsx` | 5-light start gantry reference visual |
| `/assets/images/ontrack-5k.png` | 48 KB | `Ch03Format.tsx` | `5K.` qualifier poster card |
| `/assets/images/grid-fallback.jpg` | 572 KB | `Ch04Grid.tsx` | Flat perspective grid tunnel backdrop (fallback + mobile depth plate) |
| `/assets/images/helmet-coral.jpg` | 460 KB | `ClaimOverlay.tsx`, `DriverCard3D.tsx` | Coral crosshatch helmet decorative/default avatar when runner skips photo upload |
| `/assets/images/archive-01.jpg` | 324 KB | `Ch05Archive.tsx` | Featured hero still in flat Grid Archive wall |
| `/assets/images/runner-01.png` | 40 KB | `Ch01Manifesto.tsx`, `Ch05Archive.tsx` | Subtle flat parallax runner silhouette (crosshatch) |
| `/assets/images/runner-02.jpg` | 892 KB | `Ch05Archive.tsx` | High-res editorial action frame in flat Grid Archive wall |
| `/assets/images/offtrack-01.png` | 64 KB | `Ch06OffTrack.tsx` | Off-track culture card 1 |
| `/assets/images/offtrack-02.png` | 48 KB | `Ch06OffTrack.tsx` | Off-track culture card 2 |
| `/assets/images/reel-stadium.jpg` | 24 KB | `Ch06OffTrack.tsx` | Reel poster tile — stadium aerial |
| `/assets/images/reel-tunnel.jpg` | 20 KB | `Ch06OffTrack.tsx` | Reel poster tile — tunnel entry |
| `/assets/images/reel-crowd.jpg` | 20 KB | `Ch06OffTrack.tsx` | Reel poster tile — crowd energy |
| `/assets/images/reel-flag.jpg` | 20 KB | `Ch06OffTrack.tsx` | Reel poster tile — checkered/flag |
| `/assets/images/afterparty-01.png` | 32 KB | `Ch06OffTrack.tsx`, `Ch09LightsOutFooter.tsx` | Live afterparty poster tile |
| `/assets/images/afterparty-dj.jpg` | 884 KB | `Ch06OffTrack.tsx` | Afterparty DJ rave stage banner |
| `/assets/images/kit-01.webp` | 488 KB | `Ch07KitTickets.tsx` | Race kit item showcase 1 |
| `/assets/images/kit-02.webp` | 232 KB | `Ch07KitTickets.tsx` | Race kit item showcase 2 |
| `/assets/images/lights-out.png` | 24 KB | `Ch09LightsOutFooter.tsx` | `1 MILE. Lights out. Go.` poster / fallback still |
| `/assets/images/finish-line.png` | 192 KB | `Ch05Archive.tsx`, `Ch09LightsOutFooter.tsx` | Finish line coral crosshatch editorial still |
| `/assets/videos/bhag-loop-02.mp4` | 828 KB | `Ch00HeroNotify.tsx` | Lightweight muted autoplay ambient loop (`playsInline`, `preload="metadata"`) |
| `/assets/videos/bhag-hero-01.mp4` | 19 MB | `Ch06OffTrack.tsx` (modal/reel player, click-to-play) | Full hero event film — **never autoplay on initial load**; lazy-load on user click or desktop `IntersectionObserver` |

> **`/public/assets/stadium/` (currently empty):** Reserved for `jln-stadium.html` once dropped in so shader/geometry extraction stays version-tracked beside the project.

---

## 10. Performance Budget & Fallback Matrix

| Constraint | Desktop (`high`) | Laptop / Tablet (`mid`) | Mobile `<768px` (`low` / mobile) | No WebGL / Context Lost (`none`) |
| --- | --- | --- | --- | --- |
| **Max DPR** | `1.5` (hard cap) | `1.25` | `1.0` | N/A (DOM only) |
| **JLN Stadium Dots** | 100% of source | 65% strided | 35% strided | Flat `jln-poster.jpg` |
| **Safety Car (`f1-car.glb`, 38 MB)** | Lazy-loaded at scroll `>= 25%`; fallback shown until ready | Lazy-loaded at scroll `>= 25%`; fallback shown until ready | **Skipped by default** (serves `safety-car-fallback.jpg` immediately; opt-in toggle only if desired) | Flat `safety-car-fallback.jpg` |
| **Particles** | `450` square points | `250` square points | `90` square points | `0` |
| **Hero Video** | `bhag-loop-02.mp4` (828 KB) muted loop; `bhag-hero-01.mp4` click-to-play | Same | Poster still `jln-poster.jpg` unless user taps play | Poster still |
| **Tab Hidden (`visibilitychange`)** | Pause R3F frameloop (`demand`/skip), Lenis, and Web Audio | Same | Same | Pause CSS animations/timers |
| **`prefers-reduced-motion: reduce`** | Disable scroll scrub lerp velocity & particle burst; keep instant camera cuts or flat stills | Same | Same | Static flat stills |
| **Zero-Crash Guarantee** | `ErrorBoundary` around `<MasterCanvas>` + `webglcontextlost` handler + native fallback CSS classes | Same | Same | Grid claiming & `1080×1920` PNG export still work 100% |

---

## 11. Build Order & Verification Checklist

1. **Scaffold & Tokens:** Vite React TS config, `tokens.css`, `global.css`, Google Fonts (`Michroma`, `JetBrains Mono`), `src/types/index.ts`, `src/data/raceData.ts`, `src/data/mockGridData.ts`.
2. **Core Libs:** `deviceCapability.ts`, `scrollTimeline.ts`, `soundEngine.ts`, `qrGenerator.ts`.
3. **UI & HUD Primitives:** `FixedHUD`, `Countdown`, `SoundToggle`, `ProgressBar`, `TacticalButton`, `HairlineCard`, `SegmentedToggle`, `ClaimInput`, `GridPlate`, `CrosshatchOverlay`, `LoadingLine`.
4. **Single WebGL Canvas:** `MasterCanvas`, `PixelParticles`, `JLNStadiumScene` (exact `jln-stadium.html` extraction + flow shader), `SafetyCarScene` (Draco-aware lazy loader + black/coral crosshatch material override + fallback).
5. **10 DOM Chapters:** `Ch00HeroNotify` → `Ch09LightsOutFooter` wired to `scrollTimeline.ts` IDs & `ScrollTrigger`.
6. **Viral Claim Loop:** `ClaimOverlay`, `DriverCard3D`, `DriverCardExporter` (`1080×1920` PNG download + QR round-trip verification).
7. **Verification Gate:**
   - Confirm exactly **1** `<canvas>` element in DOM during scroll (excluding temporary offscreen export canvas).
   - Confirm scroll `0% → 100% → 0%` reverses camera smoothly with zero console errors.
   - Confirm `f1-car.glb` does **not** fetch on initial landing paint (only after scroll `>= 25%` on capable devices).
   - Confirm Chrome DevTools "Disable WebGL" / forced fallback mode keeps all 10 chapters, Grid claiming, and PNG export working seamlessly.
   - Confirm `tsc --noEmit && vite build` succeeds cleanly.

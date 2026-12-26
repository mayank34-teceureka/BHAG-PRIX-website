# BHAG PRIX — Design System & Engineering Spec

**Event:** 21.02.2027 · Jawaharlal Nehru Stadium, New Delhi (`28.5828 N, 77.2344 E`)  
**Stack:** React 18 · Vite · TypeScript · GSAP · Lenis · Three.js · `lucide-react`  
**Status:** LOCKED — Every builder agent MUST follow these rules verbatim.

> **Authority:** This guide enforces the 20-page BHAG PRIX Website Format PDF and selectively adapts craft checks from `unslop`, `taste-skill`, and `ui-ux-pro-max-skill` while **explicitly blocking** any rulebook default that conflicts with the locked monochrome-coral motorsport system.

---

## 0. Hard Bans (Zero Tolerance)

Fail the build review immediately if any of the following appear in CSS, JSX, or shaders:

- **NO gradients** on backgrounds, cards, buttons, borders, or text (`linear-gradient`, `radial-gradient`, `conic-gradient`). *Exception:* none in DOM chrome; dark scrims for media legibility must be solid `#050505` with alpha (`rgba(5,5,5,0.65)`).
- **NO white or light sections.** Every band sits on `#050505`.
- **NO glow-heavy neon or bloom.** No `box-shadow` glows, no `drop-shadow` halos, no text shadows.
- **NO purple, blue, cyan, violet, or green accents.** One brand hue only: `#E4573D`.
- **NO rounded corners anywhere.** `border-radius: 0` globally — including buttons, inputs, cards, modals, toggles, pills, tags, and grid plates.
- **NO drop shadows.** Depth comes strictly from surface steps (`#050505` → `#0c0c0c`) and `1px` hairlines (`#262626` / `#333333`).
- **NO emoji icons.** Use `lucide-react` (single stroke width `1.5`, monochrome, `16px` or `18px`) or pixel/SVG glyphs.
- **NO hype copy / exclamation marks** in chrome or UI labels (`!!`, "Supercharge", "Unlock", "Seamless", "Game-changing").

---

## 1. Locked Color Tokens & Texture Language

Paste verbatim into `src/styles/tokens.css`:

```css
:root {
  /* Core Surfaces */
  --bg: #050505;          /* Primary canvas — pure race-night black */
  --surface: #0c0c0c;     /* Dark metal buttons, HUD chips, subtle raised plates */
  --surface-hud: rgba(5, 5, 5, 0.80); /* #050505cc — HUD chips ONLY */

  /* Brand Accent (Single Hue — Muted Coral Red) */
  --coral: #E4573D;       /* Primary accent, CTAs, active rules, YOURS slot, progress bar */
  --coral-dim: #7A2216;   /* Pixel-art shading & restrained hover/locked tint ONLY */
  --coral-faint: #3E100B; /* Deep pixel-art shadow & subtle selected cell fill ONLY */

  /* Typography Ramp */
  --white: #E8E4E2;       /* Primary text (warm white) */
  --muted: #9A9590;       /* Secondary text, metadata, labels */

  /* Hairlines */
  --border: #262626;        /* Quiet structural divider, default grid cell */
  --border-strong: #333333; /* Card frame, interactive boundary */

  /* Layout & Geometry */
  --radius: 0px;
  --shadow: none;
  --margin-desktop: 4vw;
  --margin-mobile: 16px;
  --hud-inset-desktop: 20px;
  --hud-inset-mobile: 16px;
  --tap-min: 56px;          /* Grid slot & primary touch minimum */
  --space-unit: 4px;

  /* Motion */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 140ms;
  --dur-med: 260ms;
  --dur-stamp: 380ms;

  /* Font Families (loaded in index.html) */
  --font-display: 'Michroma', 'Syncopate', sans-serif;
  --font-sans: 'Space Grotesk', 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}

*, *::before, *::after {
  box-sizing: border-box;
  border-radius: 0 !important;
  box-shadow: none !important;
}

html, body {
  background-color: var(--bg);
  color: var(--white);
  font-family: var(--font-sans);
  overflow-x: clip;
  -webkit-font-smoothing: antialiased;
}
```

### Contrast Verification (WCAG on `#050505`)
- `--white` (`#E8E4E2`) on `--bg`: high contrast — safe for all text.
- `--muted` (`#9A9590`) on `--bg`: passes `>= 4.5:1` — safe for secondary copy & HUD metadata.
- `--coral` (`#E4573D`) on `--bg`, and `--bg` on `--coral`: passes `>= 4.5:1` — safe for labels, buttons, active slots.
- `--coral-dim` (`#7A2216`) and `--coral-faint` (`#3E100B`): **NEVER use for body text.** Reserved strictly for pixel-art shading, non-text borders, and background fill behind `--white` text.

### Texture Language (Crosshatch × Pixels & Halftone)
Use supplied brand textures — never generate blurry blobs or noisy CSS gradients:
- Crosshatch overlay: `/assets/brand/crosshatch-pattern.svg` at low opacity (`0.08–0.16`) as a `background-image` repeat on chapter dividers or dark scrims.
- Halftone dots: discrete CSS `radial-gradient` *strictly* as a crisp 1px dot matrix mask (`rgba(232,228,226,0.06) 1px, transparent 1px`, `background-size: 8px 8px`) — never soft/blurred color washes.
- Pixel marks: `/assets/brand/logo-pixel.png` with `image-rendering: pixelated;`. Dark red shades (`--coral-dim`, `--coral-faint`) live **inside** pixel art only.

---

## 2. Typography Scale

Loaded in [index.html](../index.html): `Michroma`, `Space Grotesk`, `JetBrains Mono`. Keep weights disciplined (`400` / `500`, `600` max for rare emphasis — no `800`/`900`).

| Role | Font | Size (Desktop) | Size (Mobile ≤ 767px) | Line Height | Tracking | Case & Numeric |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Display** | `Michroma` | `clamp(3rem, 12vw, 13rem)` | `18vw` (cap `4.75rem`, zero overflow at `375px`) | `0.90` | `0.02em` | `UPPERCASE` |
| **Chapter Display** | `Michroma` | `clamp(2.25rem, 10vw, 10rem)` | `clamp(2rem, 11vw, 3.5rem)` | `0.94` | `0.02em` | `UPPERCASE` |
| **Section Heading** | `Michroma` | `clamp(1.25rem, 2.6vw, 2.5rem)` | `1.375rem` | `1.12` | `0.04em` | `UPPERCASE` |
| **Body Lead** | `Space Grotesk` | `18px` (`1.125rem`) | `16px` (`1rem`) | `1.55` | `0` | Sentence case |
| **Body Default** | `Space Grotesk` | `16px` (`1rem`) | `16px` (`1rem`) | `1.55` | `0` | Sentence case |
| **HUD / Meta / Positions** | `JetBrains Mono` | `12px–13px` | `11px` | `1.2` | `0.14em` | `UPPERCASE`, `tabular-nums` |
| **Timings / Countdown / `P1–P100`** | `JetBrains Mono` | `13px–28px` (data callouts) | `12px–22px` | `1.05` | `0.14em` | `UPPERCASE`, `tabular-nums` |

```css
.type-hero {
  font-family: var(--font-display);
  font-size: clamp(3rem, 12vw, 13rem);
  line-height: 0.90;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  font-weight: 400;
}
@media (max-width: 767px) {
  .type-hero { font-size: min(18vw, 4.75rem); }
}

.type-mono-hud {
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}
@media (min-width: 768px) {
  .type-mono-hud { font-size: 12px; }
}
```

Rules:
- Never use `italic` for emphasis. Use `--coral` or scale step.
- Never place long body prose wider than `62ch`.
- Body text is strictly `>= 16px` on mobile (also prevents iOS auto-zoom on input focus).
- Use `font-variant-numeric: tabular-nums` on every timer, distance, lap split, countdown digit, and `P1–P100` slot index so numbers never jitter when ticking.

---

## 3. Fixed Corner HUD Contract

Persistent overlay on **every** chapter (`position: fixed; inset: 0; pointer-events: none; z-index: 50;`). Interactive children (`SoundToggle`, optional compact menu/jump trigger) set `pointer-events: auto`.

### Exact Insets & Safe Areas
```css
.hud-frame {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 50;
  padding:
    calc(var(--hud-inset-mobile) + env(safe-area-inset-top))
    calc(var(--hud-inset-mobile) + env(safe-area-inset-right))
    calc(var(--hud-inset-mobile) + env(safe-area-inset-bottom))
    calc(var(--hud-inset-mobile) + env(safe-area-inset-left));
}
@media (min-width: 768px) {
  .hud-frame {
    padding:
      calc(var(--hud-inset-desktop) + env(safe-area-inset-top))
      calc(var(--hud-inset-desktop) + env(safe-area-inset-right))
      calc(var(--hud-inset-desktop) + env(safe-area-inset-bottom))
      calc(var(--hud-inset-desktop) + env(safe-area-inset-left));
  }
}
```

### Corner Slot Map (Verbatim Copy)

| Corner | Desktop Content | Mobile (≤ 767px) Content |
| :--- | :--- | :--- |
| **Top-Left** | `BHAG PRIX` (`--white`) + `/` + dynamic chapter label e.g. `03 — THE GRID` (`--muted`) | `BHAG PRIX` stacked over `03 — THE GRID` |
| **Top-Right** | `NIGHT RACE / JLN STADIUM` (`--muted`) + live countdown `DD:HH:MM:SS` (`--coral`, `tabular-nums`) | `DD:HH:MM:SS` (`--coral`) + `JLN STADIUM` (abbreviated line, zero wrap) |
| **Bottom-Left** | `NEW DELHI` (`--muted`) + `SoundToggle` button (**OFF by default**, `lucide-react` `VolumeX` / `Volume2`) | `NEW DELHI` + compact `SoundToggle` (min `44×44px` hit box) |
| **Bottom-Right** | `28.5828 N, 77.2344 E` (`--muted`, `tabular-nums`) | `28.5828 N, 77.2344 E` (10–11px mono, single line) |
| **Bottom Edge** | Full-bleed `2px` scroll progress bar (`background: var(--coral)`, `transform: scaleX(progress)`, `transform-origin: left`) | Same — pinned at `bottom: 0; left: 0; right: 0;` |

Rules:
- Scroll progress bar animates **`transform: scaleX()` only** (never `width`).
- Main page sections MUST pad top/bottom by at least `72px` mobile / `88px` desktop so live content and CTAs are never obscured by fixed HUD corners.
- Sound toggle starts strictly `muted = true` (`aria-pressed="false"`, `aria-label="Enable race audio"`). No autoplay audio before explicit user click.

---

## 4. Reusable Component Specs (21st-Style Primitives, BHAG PRIX Overridden)

Every interactive control must look machined, flat, sharp, and tactile — never SaaS-pill or neon-glass.

### 4.1 `TacticalButton`
Dark metal fill, crisp `1px` coral outline, instant press compression, and a single sharp square shockwave ring radiating out on click/tap (pure `transform` + `opacity`).

```css
.tactical-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 24px;
  background: var(--surface);
  border: 1px solid var(--coral);
  color: var(--white);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}
.tactical-btn:hover { background: var(--coral); color: var(--bg); }
.tactical-btn:active { transform: scale(0.97); }
.tactical-btn:focus-visible { outline: 2px solid var(--white); outline-offset: 2px; }
.tactical-btn[data-variant='solid'] { background: var(--coral); color: var(--bg); }
.tactical-btn[data-variant='solid']:hover { background: var(--white); border-color: var(--white); color: var(--bg); }
.tactical-btn:disabled { border-color: var(--border); color: var(--muted); background: var(--bg); cursor: not-allowed; }

/* Square shockwave ring triggered via data-shock="true" for 380ms */
.tactical-btn::after {
  content: '';
  position: absolute;
  inset: -1px;
  border: 1px solid var(--coral);
  opacity: 0;
  pointer-events: none;
  transform: scale(1);
}
.tactical-btn[data-shock='true']::after {
  animation: tactical-shock var(--dur-stamp) var(--ease-out) forwards;
}
@keyframes tactical-shock {
  0%   { opacity: 0.85; transform: scale(1); }
  100% { opacity: 0;    transform: scale(1.18, 1.32); }
}
```

### 4.2 `HairlineCard`
Flat black card framed in `1px solid #333333`. Hover slides in a `2px` `#E4573D` top rule (`scaleX`, no layout shift).

```css
.hairline-card {
  position: relative;
  background: var(--bg);
  border: 1px solid var(--border-strong);
  padding: 24px;
  transition: border-color var(--dur-fast) var(--ease-out);
}
.hairline-card::before {
  content: '';
  position: absolute;
  top: -1px; left: -1px; right: -1px;
  height: 2px;
  background: var(--coral);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--dur-med) var(--ease-out);
}
.hairline-card:hover { border-color: var(--border-strong); }
.hairline-card:hover::before,
.hairline-card:focus-within::before { transform: scaleX(1); }
```

### 4.3 `SegmentedToggle` (MEN / WOMEN)
Sharp rectangular mono toggle — zero pill radius, single shared hairline border.

```tsx
<div role="tablist" aria-label="Division" className="seg-toggle">
  {(['MEN', 'WOMEN'] as const).map((div) => (
    <button
      key={div}
      role="tab"
      type="button"
      aria-selected={value === div}
      className="seg-toggle__item"
      data-active={value === div}
      onClick={() => onChange(div)}
    >
      {div}
    </button>
  ))}
</div>
```
```css
.seg-toggle {
  display: inline-grid;
  grid-template-columns: 1fr 1fr;
  border: 1px solid var(--border-strong);
  background: var(--bg);
}
.seg-toggle__item {
  min-width: 108px;
  min-height: 44px;
  padding: 0 20px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.seg-toggle__item[data-active='true'] {
  background: var(--coral);
  color: var(--bg);
}
.seg-toggle__item:focus-visible { outline: 2px solid var(--white); outline-offset: -2px; }
```

### 4.4 `GridPlate` (P1–P100 Starting Grid Slots)
Min `56px × 56px` tap target on mobile and desktop. Exact 4-state contract:

| State | Visual Contract | Motion / Interaction |
| :--- | :--- | :--- |
| **`OPEN`** | `bg: var(--bg)`, `border: 1px solid var(--border-strong)`, index `PXX` in `--white`, subtle mono hint `OPEN` in `--muted` | **Pulses once** on hover/focus or initial reveal (`border-color` → `--coral` and back once, NO infinite `animate-pulse`). |
| **`TAKEN`** | `bg: var(--surface)`, `border: 1px solid var(--border)`, `PXX` in `--muted` + athlete short name/initials (`opacity: 0.7`), `cursor: not-allowed` | Static; no pulse, no hover fill. |
| **`YOURS`** | `bg: var(--coral)`, `border: 1px solid var(--coral)`, `PXX` + name + `YOURS` tag in `--bg` (`#050505`) | Crisp highlight; clicking opens claim ticket / QR confirmation. |
| **`LOCKED`** | `bg: var(--coral-faint)`, `border: 1px solid var(--coral-dim)`, `PXX` + `LOCKED` stamp in `--white` | Brief stamp animation (`scale(1.06) → scale(1)` + `opacity` over `380ms` once on transition). |

```css
.grid-plate {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 56px;
  min-height: 56px;
  padding: 8px;
  border: 1px solid var(--border-strong);
  background: var(--bg);
  color: var(--white);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  text-align: left;
  letter-spacing: 0.08em;
}
.grid-plate[data-state='open'] { cursor: pointer; }
.grid-plate[data-state='open']:hover { border-color: var(--coral); }
.grid-plate[data-state='open']:focus-visible { outline: 2px solid var(--white); outline-offset: -2px; }
.grid-plate[data-state='open'][data-pulse='once'] {
  animation: plate-open-once 520ms var(--ease-out) 1;
}
.grid-plate[data-state='taken'] { background: var(--surface); border-color: var(--border); color: var(--muted); cursor: not-allowed; }
.grid-plate[data-state='yours'] { background: var(--coral); border-color: var(--coral); color: var(--bg); cursor: pointer; }
.grid-plate[data-state='locked'] {
  background: var(--coral-faint);
  border-color: var(--coral-dim);
  color: var(--white);
  animation: plate-lock-stamp var(--dur-stamp) var(--ease-out) 1;
}
@keyframes plate-open-once {
  0%, 100% { border-color: var(--border-strong); }
  40%      { border-color: var(--coral); }
}
@keyframes plate-lock-stamp {
  0%   { transform: scale(1.06); opacity: 0.7; }
  100% { transform: scale(1);    opacity: 1; }
}
```

### 4.5 `ClaimInput`
Pure black background, **bottom `#E4573D` rule only** (no box borders), mono uppercase label, `16px` input text (prevents mobile zoom), inline error below.

```css
.claim-field { display: flex; flex-direction: column; gap: 8px; }
.claim-field__label {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}
.claim-field__input {
  width: 100%;
  min-height: 48px;
  padding: 12px 0;
  background: var(--bg);
  border: 0;
  border-bottom: 1px solid var(--coral);
  color: var(--white);
  font-family: var(--font-sans);
  font-size: 16px;
  outline: none;
  transition: border-bottom-color var(--dur-fast) var(--ease-out);
}
.claim-field__input::placeholder { color: #5c5855; }
.claim-field__input:focus { border-bottom-width: 2px; border-bottom-color: var(--white); }
.claim-field__error {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--coral);
}
```

### 4.6 HudChip (Permitted Liquid Glass Scope)
Subtle translucent glass treatment is **strictly restricted to small floating HUD chips** (e.g., Sound toggle, live chapter pill, mini QR status chip). **NEVER** apply `backdrop-filter` to content cards, modals, forms, or full-width bands.

```css
.hud-chip {
  background: rgba(5, 5, 5, 0.80); /* #050505cc */
  border: 1px solid var(--border);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  padding: 6px 10px;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--white);
}
```

---

## 5. Per-Chapter Layout Matrix (`00` → `09`)

Grid systems:
- **Desktop (`>= 1024px`):** 12-column CSS Grid, `padding-inline: 4vw`, `gap: 24px`.
- **Mobile (`< 768px`, Instagram traffic first):** 4-column CSS Grid, `padding-inline: 16px`, `gap: 12px`, zero horizontal scroll at `375px`, min `56px` tap targets on grid slots & primary actions.

| Ch | HUD Chapter Name | Desktop (12-Col, `4vw` Margin) | Mobile (4-Col, `16px` Margin, IG-First) | Primary Asset / Interaction |
| :--- | :--- | :--- | :--- | :--- |
| **00** | `00 — HERO / NOTIFY` | Full-bleed `100svh` hero; huge `Michroma` `12vw` title across cols 1–12 anchored low-left; date/venue mono strip + single `ClaimInput` notify trigger + `TacticalButton` in cols 1–5; stadium hero visual/video behind dark scrim. | `100svh` single-column stack; `18vw` title fits inside 4 cols without clipping; clear 3-sec offer + countdown visible above fold; full-width `TacticalButton` (`min-height: 56px`). | `bhag-hero-01.mp4` / `jln-poster.jpg` |
| **01** | `01 — STADIUM FLY` | Sticky 12-col WebGL / scroll-driven stadium viewport (`height: 220vh`–`300vh` scroll scrub); telemetry readouts in cols 1–4 left rail; chapter headline enters col 7–12 on scroll midpoint. | Static/scrub-safe `100svh` stage with `jln-key-visual.png` fallback if WebGL constrained; compact telemetry bar below canvas (4-col 2×2). | Three.js stadium / `jln-key-visual.png` |
| **02** | `02 — THE FORMAT` | Asymmetric 2-stage split: cols 1–5 hold `5K QUALIFIER` / `TOP 100 M + 100 W` / `1-MILE FINAL` stacked `HairlineCard`s; cols 7–12 hold `track-loop.svg` schematic & split timings (`tabular-nums`). | Vertical stack: schematic SVG (`aspect-ratio` reserved) first, then 3 crisp `HairlineCard`s full-width (col 1–4) with single-column spacing. | `track-loop.svg`, `ontrack-5k.png`, `ontrack-start.png` |
| **03** | `03 — THE GRID` | Header row: `SegmentedToggle` (MEN / WOMEN) cols 1–4, live count (`OPEN / TAKEN / YOURS`) cols 9–12. Grid matrix `P1–P100`: 10 columns across cols 1–12 (`min-height: 64px` cells), staggered F1 rows (even rows offset right by `24px`). | Sticky top bar with full-width `SegmentedToggle` + live tally. Grid switches to **2 or 4 columns** (strictly `min-width: 56px`, `min-height: 56px` tap targets) — horizontal overflow forbidden. | `GridPlate` × 100, `grid-fallback.jpg` |
| **04** | `04 — SAFETY CAR` | Full-bleed dark media band (`aspect-ratio: 16/9` max `82svh`); Three.js `f1-car.glb` turntable or scrub in cols 1–12; crisp mono spec row (`PACE`, `DISTANCE`, `LAP RULE`) cols 1–10 below. | `4/3` or `16/10` stage with `safety-car-fallback.jpg` fallback for low-power devices; specs in 2×2 grid below (4 cols). | `f1-car.glb` / `safety-car-fallback.jpg` |
| **05** | `05 — CLAIM SLOT` | Two-column split: cols 1–5 hold live selected `GridPlate` preview + generated QR pass preview (`border: 1px solid #333`); cols 7–12 hold `ClaimInput` form (Name, Email/Phone, 5K Seed Time) + solid `TacticalButton`. | Selected `GridPlate` pinned compactly at top (`min-height: 56px`); form stacks full-width with `16px` inputs; solid `TacticalButton` (`min-height: 56px`) anchored cleanly above bottom safe area. | `qrcode`, `ClaimInput`, `TacticalButton` |
| **06** | `06 — ON / OFF TRACK` | Scale-shifting editorial band: cols 1–7 large feature frame (`ontrack-start.png` / `offtrack-01.png`); cols 8–12 stacked copy + secondary thumbnail (`offtrack-02.png`). Crosshatch band separator. | Single-column alternating tight stack (`16:10` frames, reserved ratios, zero overlap with HUD). | `ontrack-start.png`, `offtrack-01.png`, `offtrack-02.png` |
| **07** | `07 — RACE KIT` | 12-col asymmetric showcase: cols 1–6 `kit-01.webp`, cols 7–12 `kit-02.webp` + `HairlineCard` spec sheet (Bib, Tee, Timing Chip, Wristband — no invented prices). | Vertical stack: kit images (`aspect-ratio: 4/5` or `1/1`) followed by single hairline spec list. | `kit-01.webp`, `kit-02.webp`, `helmet-coral.jpg` |
| **08** | `08 — AFTERPARTY / REEL` | Horizontal/grid reel strip of 4 frames across cols 1–12 (`reel-tunnel`, `reel-crowd`, `reel-stadium`, `reel-flag`) + `afterparty-dj.jpg` feature split (`cols 1–8` photo, `cols 9–12` set info). | 2×2 tight grid for reel frames (4px–12px gap) + full-width `afterparty-dj.jpg` hero frame below; tap opens lightbox with keyboard Escape. | `afterparty-01.png`, `afterparty-dj.jpg`, `reel-*.jpg`, `bhag-loop-02.mp4` |
| **09** | `09 — LIGHTS OUT + FOOTER` | Full-bleed closing statement `LIGHTS OUT` (`10–12vw`) + `lights-out.png` / `finish-line.png`; final single CTA `TacticalButton`; 12-col hairline-ruled footer (nav links, legal, `NEW DELHI · 21.02.2027`, pixel logo mark). | Dramatic closing `Michroma` wordmark, full-width primary CTA, 2-col compact link list + extra bottom padding (`96px + safe-area`) so bottom HUD coordinates never cover links. | `lights-out.png`, `finish-line.png`, `logo-pixel.png` |

---

## 6. Anti-Slop Checklist (Adapted from `unslop` + `taste-skill` + `ui-ux-pro-max-skill`)

### Mandatory Checks Before Shipping Any Chapter
- [ ] **No visual slop (`unslop`):** Zero purple/blue/violet gradients, zero neon glows, zero radial color washes/blurred blobs, zero gradient text, zero glossy 3D orbs, zero emoji icons/labels.
- [ ] **4px spacing rhythm (`unslop` + `ui-ux-pro-max`):** No arbitrary `mt-[13px]` / `h-[31px]` nudges. Padding and gaps align on multiples of `4px`. Sibling cards share one padding.
- [ ] **Single accent discipline (`unslop`):** `#E4573D` marks primary action, active toggle, selected `YOURS` plate, bottom scroll rule, and top-right countdown — not sprayed onto every icon or border.
- [ ] **No hype or filler copy (`unslop` + `taste-skill`):** Zero exclamation marks, zero placeholder stats/testimonials (`[X]`, `10,000+ runners`), plain factual racing language.
- [ ] **Clear 3-second opening & scale rhythm (`taste-skill`):** Hero answers *what / where / when / next step* immediately. Sections shift scale (full-bleed → schematic → dense grid → macro editorial) instead of repeating identical 3-card rows.
- [ ] **Reduced motion (`taste-skill` + `ui-ux-pro-max`):** Respect `@media (prefers-reduced-motion: reduce)` — jump straight to final state, disable Lenis smoothing/scroll scrub and pulse/shock animations.
- [ ] **Accessibility & Contrast (`ui-ux-pro-max`):** Normal text `>= 4.5:1`, control borders/icons `>= 3:1`, visible `:focus-visible` outline (`2px solid #E8E4E2`), real `<label>` on every input, inline errors beside fields, icon-only controls have `aria-label` + state (`aria-pressed` / `aria-selected`).
- [ ] **Performance & CLS (`ui-ux-pro-max`):** Animate **`transform` and `opacity` only** (never `width`, `height`, `top`, `left`). Reserve `aspect-ratio` on every image/video/canvas so CLS `< 0.1`. Lazy-load below-the-fold frames. No `transition-all`.
- [ ] **Mobile & Safe Area (`ui-ux-pro-max`):** Tested at `375px` width and landscape. Zero horizontal overflow. Fixed corner HUD respects `env(safe-area-inset-*)`. Grid slots strictly `>= 56px × 56px`.
- [ ] **No infinite pulsing (`unslop`):** `OPEN` grid plates pulse **once** on cue — zero endless `animate-pulse` / `animate-ping`.

### Deliberate BHAG PRIX Overrides (Do NOT "Fix" These!)
`unslop` and `taste-skill` normally discourage the following patterns — for BHAG PRIX they are **locked PDF brand signatures** and MUST stay:
1. **Wide uppercase tracked mono labels (`0.14em`)** for HUD, timings, coordinates, and `P1–P100`.
2. **Chapter index numbering (`00`–`09`)** inside the top-left corner HUD.
3. **Sharp `0px` corners everywhere** (even on buttons, inputs, and segmented toggles).
4. **Full-width repeated event identity in the fixed corner HUD** (`BHAG PRIX` top-left).
5. **Crosshatch & halftone pixel texture language** + pure `#050505` black canvas throughout.

---

*End of locked spec. Reference brand assets live in `/public/assets/brand/` (`logo-coral.png`, `logo-pixel.png`, `crosshatch-pattern.svg`).*

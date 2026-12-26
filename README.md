# BHAG PRIX — Night Race Website

**21.02.2027 · Jawaharlal Nehru Stadium, New Delhi (`28.5828 N, 77.2344 E`)**

Interactive black & muted coral-red pixel scroll experience built with **React + Vite + TypeScript + Three.js + GSAP ScrollTrigger + Lenis**.

## Key Features
- **F1 Lights-Out Intro Loader** — bracketed coral pixel `BHAG` emblem, split-lock `BHAG PRIX` title, 5 start lights, split obsidian shutters, `SKIP INTRO →`.
- **Connected-Dot 3D JLN Stadium** — procedural 48-sail petal roof, X-braced facade, 2-tier bowl, 9-lane track with lapping pulse, 8 floodlight masts, interactive ray-displacement cursor flow shader.
- **3D RB19 F1 Safety Car + Wind-Tunnel Aerodynamics** — matte obsidian + coral wireframe `f1-car.glb` with animated 3-tier laminar airflow streamlines & streak particles.
- **Lando Norris-style Scroll Choreography** — hero split exit, velocity-skewed broadcast marquees, scrubbed `21 FEB 2027` zoom-push, pinned horizontal Off-Track film strip (desktop), sideways row-by-row grid reveal.
- **Tap-to-Lock `P100 → P1` Claim Flow & Story Driver Card** — Men/Women grids, live Timing Tower, click → shockwave → card pop & grid dim → claim drawer, 3D tilt/flip card, downloadable `1080×1920` Story PNG with scannable QR code.
- **Interactive 3D F1 Helmet (`05 / ARCHIVE`)** — drag-to-rotate matte obsidian + coral wireframe `f1-helmet.glb` alongside the 100-slot Helmet Wall and Run Club leaderboard.
- **Mobile-first Optimization** — safe-area insets, `>=44px` tap targets, reduced DPR & dot count on phones, graceful flat-image fallbacks when WebGL fails.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Vercel Deploy
```bash
npm run build
```
Push to GitHub and import into **Vercel** — `vercel.json` is pre-configured for Vite SPA routing, immutable asset caching, and `.glb` MIME headers.

## Backend Hook Points
Search `// TODO: Connect backend API` in `src/data/mockGridData.ts` and `src/App.tsx` to replace `localStorage` persistence with Supabase / Firebase / REST.

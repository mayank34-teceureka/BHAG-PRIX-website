import React, { useEffect, useRef } from 'react';

export interface HeroLiquidRevealProps {
  /** Floodlit stadium image revealed through the liquid cursor pool */
  imageSrc: string;
  /** Optional fallback image if primary hasn't loaded */
  fallbackSrc?: string;
  /** Disable overlay when ambient video or non-WebGL poster is active */
  enabled?: boolean;
}

interface FluidDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  seed: number;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let dw = w;
  let dh = h;
  let dx = 0;
  let dy = 0;
  if (imgRatio > boxRatio) {
    dw = h * imgRatio;
    dx = (w - dw) / 2;
  } else {
    dh = w / imgRatio;
    dy = (h - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * Liquid cursor reveal from the live 3D wireframe stadium to a floodlit stadium photo.
 * Uses a single Canvas2D metaball-trail mask (ZERO extra WebGL context), pauses when
 * scrolled off-screen or hidden, supports touch drag, and respects reduced motion.
 */
export const HeroLiquidReveal: React.FC<HeroLiquidRevealProps> = ({
  imageSrc,
  fallbackSrc = '/assets/images/jln-poster.jpg',
  enabled = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const hostSection = canvas.parentElement;
    if (!hostSection) return;

    let img: HTMLImageElement | null = null;
    let imgReady = false;
    const loader = new Image();
    loader.decoding = 'async';
    loader.onload = () => {
      img = loader;
      imgReady = true;
    };
    loader.onerror = () => {
      if (fallbackSrc && loader.src !== fallbackSrc) {
        loader.src = fallbackSrc;
      }
    };
    loader.src = imageSrc;

    // Offscreen mask canvas for crisp liquid compositing
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) return;

    let width = 1;
    let height = 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      const rect = hostSection.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      maskCanvas.width = Math.round(width * dpr);
      maskCanvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const drops: FluidDrop[] = [];
    const maxDrops = 42;
    let lastX = -999;
    let lastY = -999;
    let cursorX = width * 0.5;
    let cursorY = height * 0.44;
    let hasInteracted = false;
    let isHeroVisible = true;
    let isDocVisible = !document.hidden;
    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const spawnDrop = (x: number, y: number, vx = 0, vy = 0, baseRadius?: number) => {
      const isPhone = width < 768;
      const r = baseRadius ?? (isPhone ? 78 : 138) + Math.random() * (isPhone ? 24 : 36);
      drops.push({
        x,
        y,
        vx: vx * 0.16,
        vy: vy * 0.16,
        radius: r,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.45,
        seed: Math.random() * Math.PI * 2,
      });
      if (drops.length > maxDrops) {
        drops.splice(0, drops.length - maxDrops);
      }
    };

    const handlePointer = (clientX: number, clientY: number) => {
      const rect = hostSection.getBoundingClientRect();
      if (clientY < rect.top - 40 || clientY > rect.bottom + 40) return;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      hasInteracted = true;

      if (lastX > -500) {
        const dx = x - lastX;
        const dy = y - lastY;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const steps = Math.min(4, Math.floor(dist / 22));
          for (let i = 1; i <= steps; i++) {
            const t = i / (steps + 1);
            spawnDrop(lastX + dx * t, lastY + dy * t, dx, dy);
          }
          spawnDrop(x, y, dx, dy);
          lastX = x;
          lastY = y;
        }
      } else {
        spawnDrop(x, y, 0, 0);
        lastX = x;
        lastY = y;
      }
      cursorX = x;
      cursorY = y;
    };

    const onPointerMove = (e: PointerEvent) => {
      handlePointer(e.clientX, e.clientY);
    };
    const onPointerLeave = () => {
      lastX = -999;
      lastY = -999;
    };

    const drawLiquidBlob = (
      targetCtx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      seed: number,
      time: number,
      alpha: number
    ) => {
      const segments = 20;
      targetCtx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const wobble =
          1 +
          0.11 * Math.sin(angle * 3 + time * 2.1 + seed) +
          0.07 * Math.cos(angle * 5 - time * 1.6 + seed * 1.7);
        const px = cx + Math.cos(angle) * r * wobble;
        const py = cy + Math.sin(angle) * r * wobble;
        if (i === 0) targetCtx.moveTo(px, py);
        else targetCtx.lineTo(px, py);
      }
      targetCtx.closePath();

      const grad = targetCtx.createRadialGradient(cx, cy, r * 0.18, cx, cy, r * 1.15);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.66, `rgba(255, 255, 255, ${alpha * 0.92})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      targetCtx.fillStyle = grad;
      targetCtx.fill();
    };

    const frame = (now: number) => {
      if (!isHeroVisible || !isDocVisible) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      elapsed += dt;

      // Subtle breathing ambient liquid pool until visitor interacts
      if (!hasInteracted) {
        const isPhone = width < 768;
        const px = width * (0.52 + Math.sin(elapsed * 0.55) * 0.12);
        const py = height * (0.42 + Math.cos(elapsed * 0.42) * 0.08);
        cursorX = px;
        cursorY = py;
        if (drops.length < 3 || Math.random() < dt * 4.5) {
          spawnDrop(px, py, 0, 0, isPhone ? 88 : 148);
        }
      }

      ctx.clearRect(0, 0, width, height);
      maskCtx.clearRect(0, 0, width, height);

      // Update & render liquid mask
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          drops.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= Math.pow(0.08, dt);
        d.vy *= Math.pow(0.08, dt);

        const norm = d.life / d.maxLife;
        const alpha = norm < 0.18 ? norm / 0.18 : 1 - (norm - 0.18) / 0.82;
        const r = d.radius * (0.85 + 0.35 * Math.sin(norm * Math.PI * 0.72));
        drawLiquidBlob(maskCtx, d.x, d.y, r, d.seed, elapsed, Math.max(0, Math.min(1, alpha)));
      }

      if (imgReady && img && drops.length > 0) {
        // Draw floodlit stadium photo clipped to the organic liquid mask
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        drawCover(ctx, img, width, height);
        // Dark contrast wash so hero text remains crisp over floodlights
        ctx.fillStyle = 'rgba(5, 5, 5, 0.28)';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(maskCanvas, 0, 0, width, height);
        ctx.restore();

        // Subtle coral refraction rim highlight around cursor liquid pool
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const rimR = width < 768 ? 105 : 175;
        const rim = ctx.createRadialGradient(cursorX, cursorY, rimR * 0.56, cursorX, cursorY, rimR * 1.1);
        rim.addColorStop(0, 'rgba(228, 87, 61, 0)');
        rim.addColorStop(0.65, 'rgba(228, 87, 61, 0.18)');
        rim.addColorStop(0.86, 'rgba(255, 198, 174, 0.12)');
        rim.addColorStop(1, 'rgba(228, 87, 61, 0)');
        ctx.fillStyle = rim;
        ctx.beginPath();
        ctx.arc(cursorX, cursorY, rimR * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (!rafId && isHeroVisible && isDocVisible) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isHeroVisible = Boolean(entries[0]?.isIntersecting);
        if (isHeroVisible) startLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(hostSection);

    const onVisChange = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible) startLoop();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisChange);

    startLoop();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [imageSrc, fallbackSrc, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="bp-hero-liquid"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 1,
        pointerEvents: 'none',
        display: 'block',
        opacity: 0.92,
      }}
    />
  );
};

import QRCode from 'qrcode';
import type { GenderGrid } from '../../data/mockGridData';
import { CITY_NAME, COORDINATES, RACE_DATE_SHORT, VENUE_NAME } from '../../data/raceData';

export interface DriverCardExportData {
  position: number;
  gender: GenderGrid;
  name: string;
  handle: string;
  club: string;
  fiveKTime: string;
  photoUrl?: string;
  shareUrl?: string;
}

const WIDTH = 1080;
const HEIGHT = 1920;

const COLORS = {
  bg: '#050505',
  surface: '#0e0a09',
  coral: '#E4573D',
  coralDim: '#7A2216',
  coralFaint: '#3E100B',
  white: '#E8E4E2',
  muted: '#C4BEB8',
  border: '#2A2625',
  borderStrong: '#3A3533',
};

function formatPos(pos: number): string {
  return `P${String(Math.max(1, Math.min(100, pos))).padStart(2, '0')}`;
}

function normalizeHandle(handle: string): string {
  const clean = handle.trim().replace(/^@+/, '');
  return clean ? `@${clean}` : '@RUNNER';
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCornerTicks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string,
  lineWidth = 2
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // Bottom-left
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // Bottom-right
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawCrosshatchSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  posLabel: string
) {
  ctx.save();
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(x, y, w, h);

  // Clip crosshatch lines
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = 'rgba(228, 87, 61, 0.14)';
  ctx.lineWidth = 1.5;
  const step = 20;
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h, y + h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
  }

  // Sharp pixel silhouette (abstract helmeted runner bust)
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.fillStyle = COLORS.bg;
  ctx.strokeStyle = COLORS.coral;
  ctx.lineWidth = 2;

  // Shoulders block
  ctx.fillRect(cx - 170, cy + 75, 340, 200);
  ctx.strokeRect(cx - 170, cy + 75, 340, 200);

  // Head / helmet square block
  ctx.fillRect(cx - 88, cy - 115, 176, 170);
  ctx.strokeRect(cx - 88, cy - 115, 176, 170);

  // Visor slit
  ctx.fillStyle = COLORS.coral;
  ctx.fillRect(cx - 64, cy - 52, 128, 28);

  // Faint cross inside helmet
  ctx.strokeStyle = COLORS.coralDim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 15);
  ctx.lineTo(cx, cy + 40);
  ctx.stroke();

  // Telemetry watermark
  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`NO PHOTO · ${posLabel}`, cx, y + h - 32);

  ctx.restore();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  initialSize: number,
  minSize: number,
  fontTemplate: (size: number) => string
): number {
  let size = initialSize;
  while (size > minSize) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

export async function generateDriverCardDataUrl(data: DriverCardExportData): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback metrics
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const posLabel = formatPos(data.position);
  const gridLabel = data.gender === 'men' ? "MEN'S GRID" : "WOMEN'S GRID";
  const displayName = (data.name.trim() || 'UNCLAIMED RUNNER').toUpperCase();
  const displayHandle = normalizeHandle(data.handle).toUpperCase();
  const displayClub = (data.club.trim() || 'INDEPENDENT').toUpperCase();
  const displayTime = (data.fiveKTime.trim() || '--:--').toUpperCase();
  const shareUrl =
    data.shareUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#grid`
      : 'https://www.district.in/events/bhag-prix-buy-tickets');

  // 1. Pure black ground
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 2. Subtle discrete coral square dot grid (zero gradients)
  ctx.fillStyle = 'rgba(228, 87, 61, 0.16)';
  for (let gx = 28; gx < WIDTH; gx += 36) {
    for (let gy = 28; gy < HEIGHT; gy += 36) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // 3. Outer hairline frame
  const pad = 48;
  ctx.strokeStyle = COLORS.borderStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, WIDTH - pad * 2, HEIGHT - pad * 2);
  drawCornerTicks(ctx, pad, pad, WIDTH - pad * 2, HEIGHT - pad * 2, 34, COLORS.coral, 4);

  // Inner header bar
  const innerX = pad + 40;
  const innerW = WIDTH - (pad + 40) * 2;
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, 152);
  ctx.lineTo(innerX + innerW, 152);
  ctx.stroke();

  // Top-left header text
  ctx.fillStyle = COLORS.white;
  ctx.font = '400 28px "Michroma", "Space Grotesk", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KINETIC PRIX', innerX, 120);

  // Slash + Driver Card
  ctx.fillStyle = COLORS.coral;
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('DRIVER CARD', innerX + innerW, 118);

  // Grid badge & date strip
  const badgeY = 186;
  ctx.fillStyle = COLORS.coral;
  ctx.fillRect(innerX, badgeY, 260, 50);
  ctx.fillStyle = COLORS.bg;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(gridLabel, innerX + 130, badgeY + 33);

  ctx.strokeStyle = COLORS.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX + innerW - 360, badgeY, 360, 50);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${RACE_DATE_SHORT} · ${VENUE_NAME}`, innerX + innerW - 180, badgeY + 32);

  // Massive P01..P100 Coral Position Readout
  ctx.fillStyle = COLORS.coral;
  ctx.font = '400 218px "Michroma", "Space Grotesk", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(posLabel, innerX - 6, 444);

  // Small right-side telemetry stack next to position
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, 476);
  ctx.lineTo(innerX + innerW, 476);
  ctx.stroke();

  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('STARTING SLOT', innerX + innerW, 306);
  ctx.fillStyle = COLORS.white;
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText(`${posLabel} / 100`, innerX + innerW, 342);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('STATUS', innerX + innerW, 396);
  ctx.fillStyle = COLORS.coral;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('LOCKED', innerX + innerW, 432);

  // 4. Runner photo or crisp crosshatch silhouette placeholder
  const photoX = innerX;
  const photoY = 516;
  const photoW = innerW;
  const photoH = 560;

  let drawnPhoto = false;
  if (data.photoUrl) {
    const img = await loadImage(data.photoUrl);
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(photoX, photoY, photoW, photoH);
      ctx.clip();
      drawCoverImage(ctx, img, photoX, photoY, photoW, photoH);
      // Dark tactical tint for high legibility
      ctx.fillStyle = 'rgba(5, 5, 5, 0.22)';
      ctx.fillRect(photoX, photoY, photoW, photoH);
      // Subtle pixel corner scanlines
      ctx.fillStyle = 'rgba(228, 87, 61, 0.09)';
      for (let sy = photoY; sy < photoY + photoH; sy += 8) {
        ctx.fillRect(photoX, sy, photoW, 1);
      }
      ctx.restore();
      drawnPhoto = true;
    }
  }

  if (!drawnPhoto) {
    drawCrosshatchSilhouette(ctx, photoX, photoY, photoW, photoH, posLabel);
  }

  ctx.strokeStyle = COLORS.coral;
  ctx.lineWidth = 2;
  ctx.strokeRect(photoX, photoY, photoW, photoH);
  drawCornerTicks(ctx, photoX - 8, photoY - 8, photoW + 16, photoH + 16, 22, COLORS.white, 2);

  // Small position stamp overlaid bottom-left of frame
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(photoX + 18, photoY + photoH - 64, 156, 46);
  ctx.strokeStyle = COLORS.coral;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(photoX + 18, photoY + photoH - 64, 156, 46);
  ctx.fillStyle = COLORS.coral;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`VERIFIED`, photoX + 96, photoY + photoH - 34);

  // 5. Runner Identity Block
  const nameY = 1152;
  const nameSize = fitText(
    ctx,
    displayName,
    innerW,
    54,
    28,
    (s) => `400 ${s}px "Michroma", "Space Grotesk", sans-serif`
  );
  ctx.fillStyle = COLORS.white;
  ctx.font = `400 ${nameSize}px "Michroma", "Space Grotesk", sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(displayName, innerX, nameY);

  ctx.fillStyle = COLORS.coral;
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.fillText(displayHandle, innerX, nameY + 50);

  // Telemetry row: Club | 5K Time
  const cellY = 1244;
  const cellH = 124;
  const leftCellW = Math.round(innerW * 0.62);
  const rightCellW = innerW - leftCellW;

  ctx.strokeStyle = COLORS.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX, cellY, leftCellW, cellH);
  ctx.strokeRect(innerX + leftCellW, cellY, rightCellW, cellH);

  // Coral accent top strip on cells
  ctx.fillStyle = COLORS.coral;
  ctx.fillRect(innerX, cellY, leftCellW, 3);
  ctx.fillRect(innerX + leftCellW, cellY, rightCellW, 3);

  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('RUN CLUB', innerX + 24, cellY + 42);

  const clubSize = fitText(
    ctx,
    displayClub,
    leftCellW - 48,
    30,
    18,
    (s) => `600 ${s}px "JetBrains Mono", monospace`
  );
  ctx.fillStyle = COLORS.white;
  ctx.font = `600 ${clubSize}px "JetBrains Mono", monospace`;
  ctx.fillText(displayClub, innerX + 24, cellY + 90);

  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('AVG 5K', innerX + leftCellW + 24, cellY + 42);

  ctx.fillStyle = COLORS.coral;
  ctx.font = '600 44px "JetBrains Mono", monospace';
  ctx.fillText(displayTime, innerX + leftCellW + 24, cellY + 94);

  // 6. Bottom Callout + Scannable QR Code
  const footerBoxY = 1412;
  const footerBoxH = 290;
  ctx.fillStyle = COLORS.surface;
  ctx.fillRect(innerX, footerBoxY, innerW, footerBoxH);
  ctx.strokeStyle = COLORS.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX, footerBoxY, innerW, footerBoxH);

  const qrSize = 220;
  const qrX = innerX + innerW - qrSize - 32;
  const qrY = footerBoxY + 35;

  const qrDataUrl = await QRCode.toDataURL(shareUrl, {
    width: qrSize,
    margin: 1,
    color: {
      dark: COLORS.bg,
      light: COLORS.white,
    },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);
  if (qrImg) {
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    ctx.strokeStyle = COLORS.coral;
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
  }

  // Left text inside CTA box
  ctx.fillStyle = COLORS.coral;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('100 MEN · 100 WOMEN · 1 MILE FINAL', innerX + 32, footerBoxY + 66);

  ctx.fillStyle = COLORS.white;
  ctx.font = '400 38px "Michroma", "Space Grotesk", sans-serif';
  ctx.fillText('THINK YOU CAN', innerX + 32, footerBoxY + 132);
  ctx.fillStyle = COLORS.coral;
  ctx.fillText('BEAT ME?', innerX + 32, footerBoxY + 186);

  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('SCAN TO CLAIM YOUR GRID SLOT', innerX + 32, footerBoxY + 240);

  // 7. Bottom Footer Meta
  const metaY = 1784;
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, 1738);
  ctx.lineTo(innerX + innerW, 1738);
  ctx.stroke();

  ctx.fillStyle = COLORS.muted;
  ctx.font = '500 19px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${RACE_DATE_SHORT} · ${VENUE_NAME}`, innerX, metaY);

  ctx.textAlign = 'right';
  ctx.fillText(`${CITY_NAME} · ${COORDINATES}`, innerX + innerW, metaY);

  ctx.fillStyle = COLORS.coral;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('KINETICPRIX · NIGHT RACE', WIDTH / 2, 1834);

  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadDriverCardPng(data: DriverCardExportData): Promise<void> {
  const dataUrl = await generateDriverCardDataUrl(data);
  const posLabel = formatPos(data.position);
  const filename = `kinetic-prix-${data.gender}-${posLabel}.png`;

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
  } catch {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

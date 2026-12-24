import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

export const CARD_ARTWORK_PATH = `${import.meta.env.BASE_URL}assets/aistudio/merry_birthday_card.jpg`;

export type QrSizePreset = 'large' | 'xlarge' | 'stamp';

export const CARD_SIZE = { width: 768, height: 1024 };

/**
 * Exact coordinates on the 768 x 1024 artwork for each QR sizing preset.
 * - 'stamp': Fits strictly inside the original blank white square (x:613..707, y:850..942).
 * - 'large': Enlarged stamp badge (~1.07 in on 5x7) built specifically for speckled seed paper.
 * - 'xlarge': Extra-large stamp badge (~1.38 in on 5x7) for thick, heavily speckled seed paper.
 */
export const QR_PRESETS: Record<
  QrSizePreset,
  {
    label: string;
    printedInches: string;
    description: string;
    drawBackdrop: boolean;
    badge: { x: number; y: number; w: number; h: number };
    qr: { x: number; y: number; size: number };
    labelY: number;
    labelFontPx: number;
  }
> = {
  stamp: {
    label: 'Original Stamp',
    printedInches: '16 mm (0.62 in)',
    description: 'Fits inside the original blank square (best for smooth cardstock).',
    drawBackdrop: false,
    badge: { x: 613, y: 850, w: 94, h: 92 },
    qr: { x: 617, y: 853, size: 86 },
    labelY: 960,
    labelFontPx: 11,
  },
  large: {
    label: 'Seed Paper Large',
    printedInches: '32 mm (1.27 in)',
    description: 'Recommended for speckled seed paper with high (30%) error correction.',
    drawBackdrop: true,
    badge: { x: 526, y: 760, w: 210, h: 240 },
    qr: { x: 543, y: 777, size: 176 },
    labelY: 974,
    labelFontPx: 12,
  },
  xlarge: {
    label: 'Extra Large',
    printedInches: '40 mm (1.56 in)',
    description: 'Maximum scan reliability for thick, heavily seeded wildflower paper.',
    drawBackdrop: true,
    badge: { x: 486, y: 716, w: 250, h: 284 },
    qr: { x: 503, y: 734, size: 216 },
    labelY: 974,
    labelFontPx: 13,
  },
};

export function generateRandomCardCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function buildCardArUrl(cardCode: string, customBaseUrl?: string): string {
  const trimmed = customBaseUrl?.trim();
  let base: string;
  if (trimmed) {
    try {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const parsed = new URL(normalized);
      base = `${parsed.origin}${parsed.pathname}`;
    } catch {
      base =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : 'https://merry50th-card.app/';
    }
  } else {
    base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://merry50th-card.app/';
  }
  // Short query params keep QR matrix compact (fewer, chunkier dots for speckled seed paper!)
  const url = new URL(base);
  url.searchParams.set('p', '1');
  url.searchParams.set('c', cardCode);
  return url.toString();
}

export interface QrHostWarning {
  severity: 'error' | 'info';
  title: string;
  message: string;
}

export function isPrivatePreviewUrl(targetUrl: string): boolean {
  try {
    const parsed = new URL(targetUrl);
    const host = parsed.hostname.toLowerCase();
    return (
      host.startsWith('ais-dev-') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local')
    );
  } catch {
    return false;
  }
}

export function getQrHostWarning(targetUrl: string): QrHostWarning | null {
  try {
    const parsed = new URL(targetUrl);
    const host = parsed.hostname.toLowerCase();
    if (host.startsWith('ais-dev-')) {
      return {
        severity: 'error',
        title: 'This QR link asks scanners to log into Google',
        message:
          'Your card app has no login, but this preview address is private. Click Publish (below in chat) or deploy to GitHub Pages, then paste the public HTTPS link into Hosted URL before printing.',
      };
    }
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local')
    ) {
      return {
        severity: 'error',
        title: 'This QR link only works on your computer',
        message:
          'Paste your published public HTTPS URL (from Publish or GitHub Pages) into Hosted URL below so phones can open the 3D card.',
      };
    }
    if (host.startsWith('ais-pre-')) {
      return {
        severity: 'info',
        title: 'Verify public access before printing',
        message:
          'Test this QR code on a phone in a private/incognito tab. If it asks to sign in, publish the app publicly or paste your GitHub Pages URL into Hosted URL.',
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Generates a high-contrast QR code tuned for textured/speckled seed paper:
 * - High error correction ('H' = recovers up to 30% obscured/speckled area)
 * - Generous quiet zone ('margin: 2') so nearby paper texture never breaks scanning
 * - Pure #000000 / #ffffff contrast
 */
export async function generateQrDataUrl(
  targetUrl: string,
  size = 640,
  errorCorrectionLevel: 'M' | 'H' = 'H'
): Promise<string> {
  return QRCode.toDataURL(targetUrl, {
    width: size,
    margin: errorCorrectionLevel === 'H' ? 2 : 1,
    errorCorrectionLevel,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });
}

function drawQrMatrixOnCanvas(
  ctx: CanvasRenderingContext2D,
  targetUrl: string,
  x: number,
  y: number,
  size: number,
  errorCorrectionLevel: 'M' | 'H'
) {
  const quiet = errorCorrectionLevel === 'H' ? 2 : 1;
  const qr = QRCode.create(targetUrl, { errorCorrectionLevel });
  const count = qr.modules.size;
  const total = count + quiet * 2;
  const cell = size / total;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);

  ctx.fillStyle = '#000000';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        ctx.fillRect(
          x + (col + quiet) * cell,
          y + (row + quiet) * cell,
          cell + 0.02 * cell,
          cell + 0.02 * cell
        );
      }
    }
  }
  ctx.restore();
}

function drawQrMatrixInPdf(
  doc: jsPDF,
  targetUrl: string,
  x: number,
  y: number,
  size: number,
  errorCorrectionLevel: 'M' | 'H'
) {
  const quiet = errorCorrectionLevel === 'H' ? 2 : 1;
  const qr = QRCode.create(targetUrl, { errorCorrectionLevel });
  const count = qr.modules.size;
  const total = count + quiet * 2;
  const cell = size / total;

  doc.setFillColor(255, 255, 255);
  doc.rect(x, y, size, size, 'F');

  doc.setFillColor(0, 0, 0);
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        doc.rect(
          x + (col + quiet) * cell,
          y + (row + quiet) * cell,
          cell * 1.01,
          cell * 1.01,
          'F'
        );
      }
    }
  }
}

function drawScallopedStampCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  scale: number
) {
  const sx = x * scale;
  const sy = y * scale;
  const sw = w * scale;
  const sh = h * scale;
  const r = 10 * scale;

  // Clean outer white halo so the badge separates crisply from nearby artwork lines
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(sx - 4 * scale, sy - 4 * scale, sw + 8 * scale, sh + 8 * scale, r + 3 * scale);
  ctx.fill();

  // Crisp double-line postage frame matching the hand-drawn greeting card style
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, r);
  ctx.stroke();

  // Inner subtle perforated-style dashed border
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.1 * scale;
  ctx.setLineDash([4 * scale, 3 * scale]);
  ctx.beginPath();
  ctx.roundRect(sx + 5 * scale, sy + 5 * scale, sw - 10 * scale, sh - 10 * scale, Math.max(4, r - 4));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export async function renderFrontCardCanvas(
  targetUrl: string,
  _addGoldFrame: boolean,
  qrPreset: QrSizePreset = 'large',
  scale = 2
): Promise<HTMLCanvasElement> {
  const W = CARD_SIZE.width * scale;
  const H = CARD_SIZE.height * scale;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Load original artwork
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not load greeting card artwork'));
    img.src = CARD_ARTWORK_PATH;
  });
  ctx.drawImage(img, 0, 0, W, H);

  // Cleanly mask out the original outer black ink border (top 32-33, bottom 990-991, left 30-31, right 735-737)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, 36 * scale);
  ctx.fillRect(0, 988 * scale, W, (1024 - 988) * scale);
  ctx.fillRect(0, 0, 36 * scale, H);
  ctx.fillRect(731 * scale, 0, (768 - 731) * scale, H);

  const preset = QR_PRESETS[qrPreset];

  // Draw crisp enlarged stamp backdrop for Seed Paper sizes
  if (preset.drawBackdrop) {
    drawScallopedStampCard(
      ctx,
      preset.badge.x,
      preset.badge.y,
      preset.badge.w,
      preset.badge.h,
      scale
    );
  }

  // Draw razor-sharp QR code directly from module matrix (zero resampling blur)
  drawQrMatrixOnCanvas(
    ctx,
    targetUrl,
    preset.qr.x * scale,
    preset.qr.y * scale,
    preset.qr.size * scale,
    qrPreset === 'stamp' ? 'M' : 'H'
  );

  if (preset.drawBackdrop) {
    ctx.fillStyle = '#141414';
    ctx.font = `700 ${preset.labelFontPx * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const centerX = (preset.badge.x + preset.badge.w / 2) * scale;
    ctx.fillText('SCAN TO WATCH', centerX, (preset.labelY - 8) * scale);
    ctx.fillText('IT ANIMATE!', centerX, (preset.labelY + 7) * scale);
  }

  // Tiny charming caption at bottom-left: "colour me in 🙂"
  ctx.fillStyle = '#333333';
  ctx.font = `500 ${13 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('colour me in 🙂', 42 * scale, 1002 * scale);

  return canvas;
}

function drawSproutBotanical(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = '#181818';
  ctx.fillStyle = '#181818';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soil mound arc with gentle seed speckles
  ctx.beginPath();
  ctx.moveTo(-110, 68);
  ctx.quadraticCurveTo(0, 36, 110, 68);
  ctx.stroke();

  const specks: Array<[number, number, number]> = [
    [-68, 72, 2.6], [-34, 62, 2.2], [-8, 76, 2.4],
    [22, 61, 2.8], [52, 74, 2.2], [78, 69, 2.0],
  ];
  specks.forEach(([px, py, r]) => {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main slender sprouting stem
  ctx.beginPath();
  ctx.moveTo(0, 50);
  ctx.bezierCurveTo(-4, 5, 10, -40, 0, -92);
  ctx.stroke();

  // Left arched leaf
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.bezierCurveTo(-42, 4, -74, -22, -78, -56);
  ctx.bezierCurveTo(-36, -54, -8, -28, 2, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(-34, -20, -64, -44);
  ctx.stroke();

  // Right arched leaf
  ctx.beginPath();
  ctx.moveTo(3, -18);
  ctx.bezierCurveTo(46, -22, 76, -48, 82, -82);
  ctx.bezierCurveTo(40, -78, 12, -52, 3, -18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(3, -20);
  ctx.quadraticCurveTo(36, -44, 68, -68);
  ctx.stroke();

  // Blooming wildflower at top (5 crisp delicate petals)
  const fx = 0;
  const fy = -102;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -24, 11, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(fx, fy, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fx, fy, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#181818';
  ctx.fill();

  // Little twinkling stars around bloom (echoing front card artwork)
  const drawTinyStar = (sx: number, sy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.28;
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const px = sx + Math.cos(a) * rad;
      const py = sy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  };
  drawTinyStar(-92, -104, 12);
  drawTinyStar(96, -118, 14);
  drawTinyStar(72, -16, 8);
  drawTinyStar(-64, 12, 8);

  ctx.restore();
}

export function renderBackCardCanvas(
  _addGoldFrame = false,
  scale = 2
): HTMLCanvasElement {
  const W = CARD_SIZE.width * scale;
  const H = CARD_SIZE.height * scale;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Botanical wildflower sprout line illustration (borderless clean layout)
  drawSproutBotanical(ctx, W / 2, H * 0.36, scale * 1.18);

  // Headline: "Plant me and watch me grow"
  ctx.fillStyle = '#141414';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${54 * scale}px Fraunces, Georgia, serif`;
  ctx.fillText('Plant me and', W / 2, H * 0.525);
  ctx.fillText('watch me grow', W / 2, H * 0.595);

  // Delicate hairline divider
  ctx.strokeStyle = '#262626';
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath();
  ctx.moveTo(W * 0.32, H * 0.65);
  ctx.lineTo(W * 0.68, H * 0.65);
  ctx.stroke();

  // Concise seed-paper planting steps (half size, delicate and airy)
  ctx.font = `600 ${7.5 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#1f1f1f';
  ctx.fillText('THIS CARD IS PRINTED ON PLANTABLE SEED PAPER', W / 2, H * 0.69);

  ctx.font = `400 ${10 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#292929';
  ctx.fillText('1.  Soak the paper in water until thoroughly moist.', W / 2, H * 0.72);
  ctx.fillText('2.  Cover lightly with ¼ inch of soil in a sunny spot.', W / 2, H * 0.742);
  ctx.fillText('3.  Keep damp daily and watch your flowers bloom.', W / 2, H * 0.764);

  // Quiet bottom signature tying front & back together
  ctx.font = `600 ${15 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#404040';
  ctx.fillText('MERRY BIRTHDAY  ·  LONDON TO NEW YORK', W / 2, H * 0.925);

  return canvas;
}

async function triggerCanvasPngDownload(canvas: HTMLCanvasElement, filename: string) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadCompositeCardPng(
  targetUrl: string,
  cardCode: string,
  addGoldFrame = false,
  qrPreset: QrSizePreset = 'large'
): Promise<void> {
  const canvas = await renderFrontCardCanvas(targetUrl, addGoldFrame, qrPreset, 2);
  await triggerCanvasPngDownload(canvas, `Merry-Birthday-Front-${cardCode}.png`);
}

export async function downloadBackCardPng(
  cardCode: string,
  addGoldFrame = false
): Promise<void> {
  const canvas = renderBackCardCanvas(addGoldFrame, 2);
  await triggerCanvasPngDownload(canvas, `Merry-Birthday-Back-${cardCode}.png`);
}

/**
 * Renders a full A4 Landscape (297 x 210 mm @ 300 DPI = 3508 x 2480 px) greeting-card spread:
 *   Left A5 half  -> Back page ("Plant me and watch me grow")
 *   Right A5 half -> Front page ("Merry Birthday", "colour me in 🙂", QR code)
 */
async function renderA4SpreadCanvas(
  targetUrl: string,
  qrPreset: QrSizePreset = 'large'
): Promise<HTMLCanvasElement> {
  const sheetW = 3508; // 297 mm @ 300 DPI
  const sheetH = 2480; // 210 mm @ 300 DPI
  const halfW = sheetW / 2;

  const canvas = document.createElement('canvas');
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sheetW, sheetH);

  const frontCanvas = await renderFrontCardCanvas(targetUrl, false, qrPreset, 2);
  const backCanvas = renderBackCardCanvas(false, 2);

  // Printer-safe 4 mm side margin inside each A5 half (140.5 x 187.33 mm card area)
  const mmToPx = sheetW / 297;
  const drawW = 140.5 * mmToPx;
  const drawH = drawW / (CARD_SIZE.width / CARD_SIZE.height);
  const offsetY = (sheetH - drawH) / 2;

  // LEFT A5 half: Back page
  const backX = (halfW - drawW) / 2;
  ctx.drawImage(backCanvas, backX, offsetY, drawW, drawH);

  // RIGHT A5 half: Front page
  const frontX = halfW + (halfW - drawW) / 2;
  ctx.drawImage(frontCanvas, frontX, offsetY, drawW, drawH);

  // Subtle tiny fold tick marks strictly at top & bottom edges (never crossing the card)
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(halfW, 0);
  ctx.lineTo(halfW, 4.5 * mmToPx);
  ctx.moveTo(halfW, sheetH - 4.5 * mmToPx);
  ctx.lineTo(halfW, sheetH);
  ctx.stroke();

  return canvas;
}

export async function downloadA4SpreadPng(
  targetUrl: string,
  cardCode: string,
  qrPreset: QrSizePreset = 'large'
): Promise<void> {
  const canvas = await renderA4SpreadCanvas(targetUrl, qrPreset);
  await triggerCanvasPngDownload(canvas, `Merry-Birthday-A4-Spread-${cardCode}.png`);
}

/**
 * Generates a single-page A4 Landscape (297 x 210 mm) print-ready spread PDF:
 *   Left A5 half  (0..148.5 mm)   -> Back ("Plant me and watch me grow")
 *   Right A5 half (148.5..297 mm) -> Front ("Merry 50th", "colour me in 🙂", vector QR code)
 * Fold down the center tick marks to make a crisp A5 folded greeting card.
 */
export async function downloadCompositeCardPdf(
  targetUrl: string,
  cardCode: string,
  _addGoldFrame = false,
  qrPreset: QrSizePreset = 'large'
): Promise<void> {
  const scale = 2;
  const frontCanvas = await renderFrontCardCanvas(targetUrl, false, qrPreset, scale);
  const frontImgData = frontCanvas.toDataURL('image/png', 1.0);

  const backCanvas = renderBackCardCanvas(false, scale);
  const backImgData = backCanvas.toDataURL('image/png', 1.0);

  const pageW = 297; // A4 landscape width (mm)
  const pageH = 210; // A4 landscape height (mm)
  const halfW = pageW / 2; // 148.5 mm (A5 width)

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: `Merry Birthday — A4 Spread for A5 Card (${cardCode})`,
    subject: 'A4 Landscape Greeting Card Spread (Back Left, Front Right)',
  });

  // Pure white A4 sheet
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Printer-safe 4 mm side margin inside each A5 panel (preserves exact 3:4 aspect ratio)
  const artAspect = CARD_SIZE.width / CARD_SIZE.height; // 0.75
  const drawW = 140.5; // mm
  const drawH = drawW / artAspect; // 187.33 mm
  const offsetY = (pageH - drawH) / 2; // 11.33 mm

  // LEFT HALF (A5): Back page ("Plant me and watch me grow")
  const backX = (halfW - drawW) / 2; // 4.0 mm
  doc.addImage(backImgData, 'PNG', backX, offsetY, drawW, drawH, undefined, 'FAST');

  // RIGHT HALF (A5): Front page ("Merry Birthday" + "colour me in 🙂")
  const frontX = halfW + (halfW - drawW) / 2; // 152.5 mm
  doc.addImage(frontImgData, 'PNG', frontX, offsetY, drawW, drawH, undefined, 'FAST');

  // TRUE infinite-DPI vector QR code on the Right A5 Front page (+ clickable PDF link)
  const preset = QR_PRESETS[qrPreset];
  const qrX = frontX + (preset.qr.x / CARD_SIZE.width) * drawW;
  const qrY = offsetY + (preset.qr.y / CARD_SIZE.height) * drawH;
  const qrSize = (preset.qr.size / CARD_SIZE.width) * drawW;
  drawQrMatrixInPdf(
    doc,
    targetUrl,
    qrX,
    qrY,
    qrSize,
    qrPreset === 'stamp' ? 'M' : 'H'
  );
  doc.link(qrX, qrY, qrSize, qrSize, { url: targetUrl });

  // Ultra-faint center fold tick marks ONLY in the top & bottom 4.5 mm margins
  doc.setDrawColor(195, 195, 195);
  doc.setLineWidth(0.2);
  doc.line(halfW, 0, halfW, 4.5);
  doc.line(halfW, pageH - 4.5, halfW, pageH);

  doc.save(`Merry-Birthday-A4-Spread-${cardCode}.pdf`);
}

import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

export const CARD_ARTWORK_PATH = `${import.meta.env.BASE_URL}assets/aistudio/image_b9f0d4c0.jpeg`;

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
    printedInches: '0.56 in',
    description: 'Fits inside the original blank square (best for smooth cardstock).',
    drawBackdrop: false,
    badge: { x: 613, y: 850, w: 94, h: 92 },
    qr: { x: 617, y: 853, size: 86 },
    labelY: 960,
    labelFontPx: 11,
  },
  large: {
    label: 'Seed Paper Large',
    printedInches: '1.15 in',
    description: 'Recommended for speckled seed paper with high (30%) error correction.',
    drawBackdrop: true,
    badge: { x: 526, y: 768, w: 210, h: 232 },
    qr: { x: 543, y: 785, size: 176 },
    labelY: 979,
    labelFontPx: 12.5,
  },
  xlarge: {
    label: 'Extra Large',
    printedInches: '1.40 in',
    description: 'Maximum scan reliability for thick, heavily seeded wildflower paper.',
    drawBackdrop: true,
    badge: { x: 486, y: 724, w: 250, h: 276 },
    qr: { x: 503, y: 742, size: 216 },
    labelY: 980,
    labelFontPx: 13.5,
  },
};

export function generateRandomCardCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'M50-';
  for (let i = 0; i < 6; i++) {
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
  const url = new URL(base);
  url.searchParams.set('view', 'animate');
  url.searchParams.set('play', '1');
  url.searchParams.set('card', cardCode);
  return url.toString();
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
  addGoldFrame: boolean,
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

  // Optional warm gold foil accent frame around outer border
  if (addGoldFrame) {
    ctx.strokeStyle = '#c8962e';
    ctx.lineWidth = 5 * scale;
    ctx.strokeRect(9 * scale, 9 * scale, W - 18 * scale, H - 18 * scale);
    ctx.strokeStyle = '#e6c268';
    ctx.lineWidth = 1.5 * scale;
    ctx.strokeRect(14 * scale, 14 * scale, W - 28 * scale, H - 28 * scale);
  }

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

  // Draw high-contrast QR code with High error correction ('H') for speckled seed paper
  const qrDataUrl = await generateQrDataUrl(
    targetUrl,
    preset.qr.size * scale * 2,
    qrPreset === 'stamp' ? 'M' : 'H'
  );
  const qrImg = new Image();
  await new Promise<void>((resolve, reject) => {
    qrImg.onload = () => resolve();
    qrImg.onerror = () => reject(new Error('Could not render QR code'));
    qrImg.src = qrDataUrl;
  });

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(
    preset.qr.x * scale - 2,
    preset.qr.y * scale - 2,
    preset.qr.size * scale + 4,
    preset.qr.size * scale + 4
  );
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    qrImg,
    preset.qr.x * scale,
    preset.qr.y * scale,
    preset.qr.size * scale,
    preset.qr.size * scale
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
  addGoldFrame: boolean,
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

  // Subtle matching border (keeps ink light so it looks crisp on speckled seed paper)
  ctx.strokeStyle = addGoldFrame ? '#c8962e' : '#1b1b1b';
  ctx.lineWidth = (addGoldFrame ? 5 : 3) * scale;
  ctx.strokeRect(26 * scale, 26 * scale, W - 52 * scale, H - 52 * scale);

  if (addGoldFrame) {
    ctx.strokeStyle = '#e6c268';
    ctx.lineWidth = 1.6 * scale;
    ctx.strokeRect(34 * scale, 34 * scale, W - 68 * scale, H - 68 * scale);
  }

  // Botanical wildflower sprout line illustration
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

  // Concise seed-paper planting steps
  ctx.font = `600 ${15 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#1f1f1f';
  ctx.fillText('THIS CARD IS PRINTED ON PLANTABLE SEED PAPER', W / 2, H * 0.695);

  ctx.font = `400 ${20 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#292929';
  ctx.fillText('1.  Soak the paper in water until thoroughly moist.', W / 2, H * 0.75);
  ctx.fillText('2.  Cover lightly with ¼ inch of soil in a sunny spot.', W / 2, H * 0.79);
  ctx.fillText('3.  Keep damp daily and watch your flowers bloom.', W / 2, H * 0.83);

  // Quiet bottom signature tying front & back together
  ctx.font = `600 ${15 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#404040';
  ctx.fillText('MERRY 50th  ·  LONDON TO NEW YORK', W / 2, H * 0.925);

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
  await triggerCanvasPngDownload(canvas, `Merry-50th-Front-${cardCode}.png`);
}

export async function downloadBackCardPng(
  cardCode: string,
  addGoldFrame = false
): Promise<void> {
  const canvas = renderBackCardCanvas(addGoldFrame, 2);
  await triggerCanvasPngDownload(canvas, `Merry-50th-Back-${cardCode}.png`);
}

/**
 * Generates a 2-page print-ready 5 x 7 inch portrait PDF:
 *   Page 1: Front artwork with seed-paper-friendly enlarged QR code (+ clickable PDF link)
 *   Page 2: Back of card — "Plant me and watch me grow" with planting guide
 */
export async function downloadCompositeCardPdf(
  targetUrl: string,
  cardCode: string,
  addGoldFrame = false,
  qrPreset: QrSizePreset = 'large'
): Promise<void> {
  const scale = 2;
  const frontCanvas = await renderFrontCardCanvas(targetUrl, addGoldFrame, qrPreset, scale);
  const frontImgData = frontCanvas.toDataURL('image/png', 1.0);

  const backCanvas = renderBackCardCanvas(addGoldFrame, scale);
  const backImgData = backCanvas.toDataURL('image/png', 1.0);

  const pageW = 5; // inches (standard 5x7 greeting card)
  const pageH = 7; // inches
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'in',
    format: [pageW, pageH],
    compress: true,
  });

  doc.setProperties({
    title: `Merry 50th — London to New York Seed-Paper AR Card (${cardCode})`,
    subject: '2-Page Printable AR Greeting Card (Front + Plantable Back)',
  });

  const artAspect = CARD_SIZE.width / CARD_SIZE.height; // 0.75
  const drawW = pageW;
  const drawH = drawW / artAspect; // 6.6667 in
  const offsetX = 0;
  const offsetY = (pageH - drawH) / 2;

  // Page 1: Front
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');
  doc.addImage(frontImgData, 'PNG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');

  // Clickable digital link directly over the QR code
  const preset = QR_PRESETS[qrPreset];
  const qrX = offsetX + (preset.qr.x / CARD_SIZE.width) * drawW;
  const qrY = offsetY + (preset.qr.y / CARD_SIZE.height) * drawH;
  const qrSize = (preset.qr.size / CARD_SIZE.width) * drawW;
  doc.link(qrX, qrY, qrSize, qrSize, { url: targetUrl });

  // Page 2: Back ("Plant me and watch me grow")
  doc.addPage([pageW, pageH], 'portrait');
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');
  doc.addImage(backImgData, 'PNG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');

  doc.save(`Merry-50th-Seed-Paper-Card-${cardCode}.pdf`);
}

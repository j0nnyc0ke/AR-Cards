import * as THREE from 'three';

function applyTextureDefaults(
  tex: THREE.CanvasTexture,
  anisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBigBenClockTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Warm illuminated opal glass background
  const grad = ctx.createRadialGradient(c, c, 20, c, c, c * 0.92);
  grad.addColorStop(0, '#fffdf0');
  grad.addColorStop(0.7, '#f8e6ad');
  grad.addColorStop(1, '#d9b55f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Ornate gilded bezel
  ctx.strokeStyle = '#6f4e1b';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#d4a33b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // Inner circle ring
  ctx.strokeStyle = '#2c2219';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Decorative inner leaded pattern
  ctx.strokeStyle = 'rgba(44, 34, 25, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * c * 0.14, c + Math.sin(a) * c * 0.14);
    ctx.lineTo(c + Math.cos(a) * c * 0.62, c + Math.sin(a) * c * 0.62);
    ctx.stroke();
  }

  // Minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const inner = i % 5 === 0 ? c * 0.78 : c * 0.80;
    ctx.strokeStyle = '#1f1812';
    ctx.lineWidth = i % 5 === 0 ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
    ctx.lineTo(c + Math.cos(a) * c * 0.83, c + Math.sin(a) * c * 0.83);
    ctx.stroke();
  }

  // Roman numerals
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#1d160e';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  numerals.forEach((num, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * c * 0.70, c + Math.sin(a) * c * 0.70);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(num, 0, 0);
    ctx.restore();
  });

  // Center gilt medallion
  ctx.fillStyle = '#c8952e';
  ctx.beginPath();
  ctx.arc(c, c, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c2219';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  return applyTextureDefaults(tex, anisotropy, true);
}

export function createSkyscraperWindowTexture(
  anisotropy: number,
  palette: 'warm' | 'artdeco' | 'parliament'
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const actx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = w;
  emissive.height = h;
  const ectx = emissive.getContext('2d')!;

  if (palette === 'parliament') {
    actx.fillStyle = '#c4a672';
  } else if (palette === 'artdeco') {
    actx.fillStyle = '#8b95a5';
  } else {
    actx.fillStyle = '#53627a';
  }
  actx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Subtle vertical stonework / mullions
  actx.fillStyle = palette === 'parliament' ? 'rgba(92, 69, 36, 0.22)' : 'rgba(20, 30, 48, 0.25)';
  const cols = palette === 'parliament' ? 8 : 10;
  const rows = palette === 'parliament' ? 14 : 24;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let c = 0; c < cols; c++) {
    actx.fillRect(c * cellW, 0, 2, h);
  }
  for (let r = 0; r < rows; r++) {
    actx.fillRect(0, r * cellH, w, 2);
  }

  let seed = palette === 'parliament' ? 17 : palette === 'artdeco' ? 42 : 91;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const litChance = palette === 'parliament' ? 0.65 : 0.56;
      const isLit = rand() < litChance;
      const padX = cellW * 0.22;
      const padY = cellH * 0.22;
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      if (isLit) {
        const huePick = rand();
        let color = '#ffd98b';
        if (huePick > 0.85) color = '#fff2cb';
        else if (huePick > 0.72) color = '#ffbe66';
        else if (huePick > 0.66 && palette !== 'parliament') color = '#ffe5b0';
        actx.fillStyle = color;
        ectx.fillStyle = color;
      } else {
        actx.fillStyle = palette === 'parliament' ? '#5e4c36' : '#25324a';
        ectx.fillStyle = '#000000';
      }

      if (palette === 'parliament') {
        // Gothic arched window
        actx.beginPath();
        actx.moveTo(wx, wy + wh);
        actx.lineTo(wx, wy + wh * 0.35);
        actx.quadraticCurveTo(wx + ww * 0.5, wy - wh * 0.15, wx + ww, wy + wh * 0.35);
        actx.lineTo(wx + ww, wy + wh);
        actx.closePath();
        actx.fill();

        if (isLit) {
          ectx.beginPath();
          ectx.moveTo(wx, wy + wh);
          ectx.lineTo(wx, wy + wh * 0.35);
          ectx.quadraticCurveTo(wx + ww * 0.5, wy - wh * 0.15, wx + ww, wy + wh * 0.35);
          ectx.lineTo(wx + ww, wy + wh);
          ectx.closePath();
          ectx.fill();
        }
      } else {
        actx.fillRect(wx, wy, ww, wh);
        if (isLit) ectx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  const map = applyTextureDefaults(new THREE.CanvasTexture(albedo), anisotropy, true);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const emissiveMap = applyTextureDefaults(new THREE.CanvasTexture(emissive), anisotropy, true);
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

export function createRibbonBannerTexture(
  anisotropy: number,
  text: string,
  style: 'title' | 'ribbon'
): THREE.CanvasTexture {
  const w = 1024;
  const h = style === 'title' ? 256 : 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  if (style === 'ribbon') {
    // Festive crimson satin ribbon with gold trim
    const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
    grad.addColorStop(0, '#c8233a');
    grad.addColorStop(0.5, '#a1162b');
    grad.addColorStop(1, '#780e1f');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(14, 18, w - 28, h - 36, 20);
    ctx.fill();

    // Gold stitched borders
    ctx.strokeStyle = '#f2c45a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(22, 26, w - 44, h - 52, 14);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 240, 190, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.roundRect(34, 38, w - 68, h - 76, 10);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 68px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(35, 5, 10, 0.55)';
    ctx.fillText(text, w / 2, h / 2 + 5);
    ctx.fillStyle = '#fff4d4';
    ctx.fillText(text, w / 2, h / 2);
  } else {
    // Warm cream & gold Pixar marquee lettering "MERRY BIRTHDAY"
    ctx.font = '700 108px Fraunces, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Soft outer drop shadow
    ctx.lineJoin = 'round';
    ctx.lineWidth = 20;
    ctx.strokeStyle = 'rgba(18, 22, 46, 0.65)';
    ctx.strokeText(text, w / 2, h / 2 + 7);

    // Rich crimson/gold double stroke
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#991b2e';
    ctx.strokeText(text, w / 2, h / 2);

    const g = ctx.createLinearGradient(0, 42, 0, h - 42);
    g.addColorStop(0, '#fff9df');
    g.addColorStop(0.48, '#ffd978');
    g.addColorStop(1, '#e09b2d');
    ctx.fillStyle = g;
    ctx.fillText(text, w / 2, h / 2);
  }

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

export function createScarfTexture(
  anisotropy: number,
  stripeA: string,
  stripeB: string,
  accent: string
): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = stripeA;
  ctx.fillRect(0, 0, w, h);

  const stripes = 8;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    if (i % 2 === 1) {
      ctx.fillStyle = stripeB;
      ctx.fillRect(i * sw, 0, sw * 0.72, h);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(i * sw + sw * 0.72, 0, sw * 0.14, h);
  }

  // Subtle knit cross-stitch texture
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < w; x += 6) {
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
}

export function createLeatherTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c3621';
  ctx.fillRect(0, 0, size, size);

  let s = 1234;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 82, 48, 0.25)' : 'rgba(38, 19, 10, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Golden stitch seam
  ctx.strokeStyle = 'rgba(229, 189, 118, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.stroke();

  const tex = applyTextureDefaults(new THREE.CanvasTexture(canvas), anisotropy, true);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,248,225,0.85)');
  grad.addColorStop(0.65, 'rgba(255,235,190,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  // Soft core halo
  const halo = ctx.createRadialGradient(c, c, 2, c, c, c * 0.9);
  halo.addColorStop(0, 'rgba(255,255,255,0.95)');
  halo.addColorStop(0.45, 'rgba(225,240,255,0.45)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Crisp 6-pointed crystal star
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, -22);
    ctx.lineTo(-10, -32);
    ctx.moveTo(0, -22);
    ctx.lineTo(10, -32);
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const h =
        Math.sin(u * 3 + v * 2) * 0.25 +
        Math.cos(u * 5 - v * 4) * 0.2 +
        Math.sin(u * 9 + v * 7) * 0.1 +
        0.5;
      const val = Math.floor(Math.max(0, Math.min(1, h)) * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 5);
  return tex;
}

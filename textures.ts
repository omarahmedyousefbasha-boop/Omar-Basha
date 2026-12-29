import * as THREE from 'three';
import { ClubEnvironmentConfig } from './types';

export function createPitchTexture(
  env: ClubEnvironmentConfig,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base fill (transparent frosted glass for sky_glass!)
  if (env.surfaceType === 'sky_glass') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.fillRect(0, 0, w, h);
    // Frosted glass panel grid seams
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = env.pitchColor;
    ctx.fillRect(0, 0, w, h);
  }
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  if (
    env.surfaceType === 'camp_turf' ||
    env.surfaceType === 'turia_turf' ||
    env.surfaceType === 'club_stadium'
  ) {
    // Crisp high-contrast mowed stadium grass stripes
    const stripes = env.surfaceType === 'club_stadium' ? 16 : 14;
    const stripeH = h / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255,255,255,0.095)' : 'rgba(0,18,8,0.12)';
      ctx.fillRect(0, i * stripeH, w, stripeH);
    }
    for (let i = 0; i < 3400; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle =
        Math.random() > 0.5
          ? 'rgba(255,255,255,0.06)'
          : 'rgba(0,25,10,0.09)';
      ctx.fillRect(x, y, 2, 5);
    }
    for (let i = 0; i < 1800; i++) {
      bCtx.fillStyle = Math.random() > 0.5 ? '#969696' : '#686868';
      bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else if (env.surfaceType === 'biagi_cage') {
    // Authentic Egyptian 5v5 Biagi synthetic turf carpet + black rubber infill speckles
    const stripes = 10;
    const stripeH = h / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
      ctx.fillRect(0, i * stripeH, w, stripeH);
    }
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle =
        Math.random() > 0.35
          ? 'rgba(255,255,255,0.05)'
          : 'rgba(15,23,42,0.18)';
      ctx.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 2200; i++) {
      bCtx.fillStyle = Math.random() > 0.5 ? '#949494' : '#6a6a6a';
      bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else if (env.surfaceType === 'beach_sand') {
    // Golden Beach Football sand with wind ripples & sun-warmed highlights
    const sandGrad = ctx.createLinearGradient(0, 0, w, h);
    sandGrad.addColorStop(0, '#ebd094');
    sandGrad.addColorStop(0.5, '#e3be76');
    sandGrad.addColorStop(1, '#d8ac5e');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 26) {
      ctx.strokeStyle = 'rgba(180, 120, 40, 0.12)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 64) {
        const wy = y + Math.sin(x * 0.025 + y * 0.1) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 5500; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle =
        Math.random() > 0.5
          ? 'rgba(255,250,220,0.22)'
          : 'rgba(146,96,35,0.16)';
      ctx.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 3600; i++) {
      bCtx.fillStyle = Math.random() > 0.5 ? '#a8a8a8' : '#585858';
      bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else {
    // Street asphalt / concrete / stone pavers
    for (let i = 0; i < 8500; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 3, 3);
    }
    // Subtle street cracks or wet puddles
    if (env.surfaceType === 'wet_concrete') {
      for (let i = 0; i < 16; i++) {
        const px = Math.random() * w;
        const py = Math.random() * h;
        const pr = 40 + Math.random() * 90;
        const grad = ctx.createRadialGradient(px, py, 5, px, py, pr);
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (env.surfaceType === 'stone_cage') {
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 4500; i++) {
      bCtx.fillStyle = Math.random() > 0.5 ? '#a2a2a2' : '#5e5e5e';
      bCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }

  // Crisp court markings (colored ribbon tape for beach football!)
  ctx.strokeStyle = env.surfaceType === 'beach_sand' ? '#0284c7' : env.lineColor;
  ctx.globalAlpha =
    env.surfaceType === 'asphalt'
      ? 0.65
      : env.surfaceType === 'beach_sand'
        ? 0.92
        : 0.88;
  ctx.lineWidth = env.surfaceType === 'beach_sand' ? 14 : 10;

  // Outer perimeter line
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Center circle & half-way line
  ctx.beginPath();
  ctx.moveTo(28, h * 0.52);
  ctx.lineTo(w - 28, h * 0.52);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h * 0.52, 115, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty box near top (Opponent goal -Z)
  ctx.strokeRect(w * 0.22, 28, w * 0.56, h * 0.22);
  ctx.strokeRect(w * 0.36, 28, w * 0.28, h * 0.09);

  // Penalty box near bottom (Our goal +Z)
  ctx.strokeRect(w * 0.22, h - 28 - h * 0.22, w * 0.56, h * 0.22);
  ctx.strokeRect(w * 0.36, h - 28 - h * 0.09, w * 0.28, h * 0.09);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.21, 95, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h * 0.79, 95, 1.22 * Math.PI, 1.78 * Math.PI);
  ctx.stroke();

  // Penalty spots
  ctx.fillStyle = env.lineColor;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.17, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.83, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 8);

  return { map, bumpMap };
}

export function createSoccerBallTexture(
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // High-contrast modern match-ball star/pentagon pattern so spin & curve are super visible
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 7;
  const cols = 6;
  const rows = 4;
  const cw = size / cols;
  const ch = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * cw;
      const cy = (r + 0.5) * ch;
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(ang) * 26;
          const py = cy + Math.sin(ang) * 26;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + cw * 0.5, cy + ch * 0.35);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createBannerTexture(
  clubNameEn: string,
  leagueName: string,
  primaryHex: string,
  secondaryHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, w, h);

  // Diagonal racing/club stripe motif
  ctx.fillStyle = secondaryHex;
  ctx.fillRect(0, h * 0.42, w, h * 0.16);

  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(24, 24, w - 48, h - 48);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(clubNameEn.toUpperCase(), w / 2, h * 0.43);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(leagueName, w / 2, h * 0.74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBuildingFacadeTexture(
  baseColor: string,
  windowGlowColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < h; y += 32) {
    ctx.fillRect(0, y, w, 4);
  }

  const cols = 6;
  const rows = 14;
  const padX = 10;
  const cellW = (w - padX * 2) / cols;
  const cellH = (h - 24) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = Math.random() > 0.52;
      ctx.fillStyle = lit ? windowGlowColor : 'rgba(15, 23, 42, 0.78)';
      ctx.globalAlpha = lit ? 0.55 + Math.random() * 0.45 : 0.9;
      ctx.fillRect(
        padX + c * cellW + 5,
        16 + r * cellH + 5,
        cellW - 10,
        cellH - 12,
      );
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createJerseyTexture(
  primaryHex: string,
  secondaryHex: string,
  jerseyNumber: number,
  playerName: string,
  maxAnisotropy: number,
  side: 'back' | 'front' = 'back',
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich two-tone athletic gradient base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, primaryHex);
  grad.addColorStop(1, '#0b172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal futuristic chevron/speed graphics matching TEAMMATE 27 jersey sheet
  ctx.fillStyle = secondaryHex;
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.lineTo(w * 0.45, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, h * 0.38);
  ctx.lineTo(w * 0.55, h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Side vertical athletic stripes
  ctx.globalAlpha = 0.88;
  ctx.fillRect(0, 0, 34, h);
  ctx.fillRect(w - 34, 0, 34, h);

  // Collar & lower hem trim
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 18, w, 18);
  ctx.globalAlpha = 1;

  const isLight =
    primaryHex.toLowerCase() === '#ffffff' ||
    primaryHex.toLowerCase() === '#f8fafc' ||
    primaryHex.toLowerCase() === '#facc15' ||
    primaryHex.toLowerCase() === '#fde047';
  const textColor = isLight ? '#0f172a' : '#f8fafc';

  if (side === 'front') {
    // Small right-chest kit number
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 58px sans-serif';
    ctx.fillText(String(jerseyNumber), 62, 128);

    // Left-chest club crest shield
    ctx.fillStyle = secondaryHex;
    ctx.beginPath();
    ctx.moveTo(w - 118, 92);
    ctx.lineTo(w - 64, 92);
    ctx.lineTo(w - 64, 134);
    ctx.lineTo(w - 91, 158);
    ctx.lineTo(w - 118, 134);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Front sponsor/team wordmark
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.font = '900 48px sans-serif';
    ctx.fillText(playerName.slice(0, 12).toUpperCase(), w / 2, 232);
  } else {
    // Back Name + Crisp Large Number (outlined for instant legibility)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 50px Cairo, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = isLight ? '#ffffff' : '#020617';
    const backLabel = playerName.slice(0, 14);
    ctx.strokeText(backLabel, w / 2, 90);
    ctx.fillStyle = textColor;
    ctx.fillText(backLabel, w / 2, 90);

    ctx.font = '900 205px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeText(String(jerseyNumber), w / 2, 315);
    ctx.fillText(String(jerseyNumber), w / 2, 315);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTacticalBoardTexture(
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f291e';
  ctx.fillRect(0, 0, w, h);

  // Pitch chalk lines
  ctx.strokeStyle = 'rgba(248,250,252,0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.beginPath();
  ctx.moveTo(w / 2, 24);
  ctx.lineTo(w / 2, h - 24);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Tactical arrows
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(150, 192);
  ctx.quadraticCurveTo(260, 110, 385, 165);
  ctx.stroke();

  // Formation dots
  const dots = [
    [95, 192],
    [165, 95],
    [165, 285],
    [255, 192],
    [340, 110],
    [340, 275],
    [415, 192],
  ];
  dots.forEach(([x, y], idx) => {
    ctx.fillStyle = idx === dots.length - 1 ? '#facc15' : accentHex;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createEarthBelowTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f3d2e';
  ctx.fillRect(0, 0, size, size);

  const colors = ['#14532d', '#166534', '#1e3a8a', '#365314', '#0e7490'];
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(
      Math.random() * size,
      Math.random() * size,
      40 + Math.random() * 120,
      40 + Math.random() * 120,
    );
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStationSignTexture(
  titleAr: string,
  subtitleAr: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 16);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px Cairo, sans-serif';
  ctx.fillText(titleAr, w / 2, h * 0.44);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 26px Cairo, sans-serif';
  ctx.fillText(subtitleAr, w / 2, h * 0.74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createOverheadNameplateTexture(
  name: string,
  ovr: number,
  tier: 'low' | 'mid' | 'high' | 'legend',
  subtitle: string,
  maxAnisotropy: number,
  opts?: { isControlled?: boolean; isOpponent?: boolean },
): THREE.CanvasTexture {
  const w = 576;
  const h = 176;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isControlled = Boolean(opts?.isControlled);
  const isOpponent = Boolean(opts?.isOpponent);

  const palette = isControlled
    ? {
        bg: 'rgba(6, 28, 22, 0.96)',
        border: '#22c55e',
        badgeBg: '#22c55e',
        badgeText: '#04120c',
        subColor: '#86efac',
      }
    : isOpponent
      ? {
          bg: 'rgba(34, 8, 14, 0.90)',
          border: '#f43f5e',
          badgeBg: '#e11d48',
          badgeText: '#ffffff',
          subColor: '#fda4af',
        }
      : tier === 'low'
        ? {
            bg: 'rgba(38, 10, 20, 0.94)',
            border: '#fb7185',
            badgeBg: '#e11d48',
            badgeText: '#ffffff',
            subColor: '#fecdd3',
          }
        : tier === 'legend'
          ? {
              bg: 'rgba(20, 12, 46, 0.95)',
              border: '#facc15',
              badgeBg: '#a3e635',
              badgeText: '#090d16',
              subColor: '#fde047',
            }
          : tier === 'high'
            ? {
                bg: 'rgba(8, 22, 40, 0.95)',
                border: '#38bdf8',
                badgeBg: '#0ea5e9',
                badgeText: '#ffffff',
                subColor: '#bae6fd',
              }
            : {
                bg: 'rgba(9, 16, 30, 0.93)',
                border: '#cbd5e1',
                badgeBg: '#334155',
                badgeText: '#ffffff',
                subColor: '#e2e8f0',
              };

  const r = 26;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(r, 8);
  ctx.lineTo(w - r, 8);
  ctx.quadraticCurveTo(w - 8, 8, w - 8, r);
  ctx.lineTo(w - 8, h - r - 8);
  ctx.quadraticCurveTo(w - 8, h - 8, w - r, h - 8);
  ctx.lineTo(r, h - 8);
  ctx.quadraticCurveTo(8, h - 8, 8, h - r - 8);
  ctx.lineTo(8, r);
  ctx.quadraticCurveTo(8, 8, r, 8);
  ctx.closePath();

  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = isControlled ? 8 : 6;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // OVR Badge on left
  ctx.fillStyle = palette.badgeBg;
  ctx.beginPath();
  ctx.roundRect(22, 26, 114, 124, 18);
  ctx.fill();

  ctx.fillStyle = palette.badgeText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 48px monospace';
  ctx.fillText(String(ovr), 79, 72);
  ctx.font = '900 20px sans-serif';
  ctx.fillText('OVR', 79, 118);

  // Player Name (auto-sized, bold, crisp dark outline so it pops cleanly)
  const displayName = (name || 'لاعب FC').trim().slice(0, 22);
  let nameFontSize = 52;
  ctx.font = `900 ${nameFontSize}px Cairo, sans-serif`;
  const maxNameWidth = w - 180;
  while (nameFontSize > 34 && ctx.measureText(displayName).width > maxNameWidth) {
    nameFontSize -= 2;
    ctx.font = `900 ${nameFontSize}px Cairo, sans-serif`;
  }

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#020617';
  ctx.strokeText(displayName, w - 26, 68);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(displayName, w - 26, 68);

  // Crisp subtitle below name
  const subLabel = (isControlled ? `★ أنت · ${subtitle}` : subtitle).slice(0, 30);
  ctx.font = '800 25px Cairo, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#020617';
  ctx.strokeText(subLabel, w - 26, 124);
  ctx.fillStyle = palette.subColor;
  ctx.fillText(subLabel, w - 26, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = maxAnisotropy;
  return tex;
}





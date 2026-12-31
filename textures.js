// Small procedural canvas textures. All free, all local: nothing is downloaded.
// Kept small (128-256 px) so a phone loads and draws them quickly.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { makeRng } from './util.js';

function makeTex(w, h, draw, rx = 1, ry = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function rgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, f) {
  const [r, g, b] = rgb(hex);
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${q(r)},${q(g)},${q(b)})`;
}
// Draw an ellipse at x,y and also wrapped copies so the texture tiles.
function wrapped(g, w, h, x, y, rx, ry, rot, fill) {
  g.fillStyle = fill;
  for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const px = x + ox * w, py = y + oy * h;
    if (px < -rx * 2 || px > w + rx * 2 || py < -ry * 2 || py > h + ry * 2) continue;
    g.beginPath();
    g.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
    g.fill();
  }
}

// ---------- Weatherboard: cream planks with grain, shadow under each board ----------
export function weatherboardTexture(base = '#eadcbf', line = '#b9a682') {
  return makeTex(256, 256, (g, w, h) => {
    const rng = makeRng(101);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const boards = 8, bh = h / boards;
    for (let i = 0; i < boards; i++) {
      const y = i * bh;
      // per-board tint
      g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(120,95,65,0.06)';
      g.fillRect(0, y, w, bh);
      // wood grain lines along the board
      for (let k = 0; k < 26; k++) {
        const gy = y + 2 + rng() * (bh - 4);
        g.strokeStyle = rng() > 0.5 ? `rgba(255,255,255,${0.04 + rng() * 0.08})` : `rgba(90,70,45,${0.04 + rng() * 0.09})`;
        g.lineWidth = 0.7 + rng() * 0.8;
        g.beginPath();
        const y0 = gy, y1 = gy + (rng() - 0.5) * 3;
        g.moveTo(0, y0); g.bezierCurveTo(w * 0.33, y0 + (rng() - 0.5) * 2, w * 0.66, y1 + (rng() - 0.5) * 2, w, y1);
        g.stroke();
      }
      // a soft shadow and a crisp dark gap at the bottom of each board
      const sh = g.createLinearGradient(0, y + bh * 0.55, 0, y + bh);
      sh.addColorStop(0, 'rgba(70,52,32,0)');
      sh.addColorStop(1, 'rgba(70,52,32,0.28)');
      g.fillStyle = sh; g.fillRect(0, y + bh * 0.55, w, bh * 0.45);
      const hi = g.createLinearGradient(0, y, 0, y + 4);
      hi.addColorStop(0, 'rgba(255,250,235,0.35)'); hi.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = hi; g.fillRect(0, y, w, 4);
      g.fillStyle = line; g.fillRect(0, y + bh - 2.2, w, 2.2);
      g.fillStyle = 'rgba(50,36,22,0.4)'; g.fillRect(0, y + bh - 1, w, 1);
      // nail heads
      for (const nx of [18, 146, 238]) {
        wrapped(g, w, h, nx + (i % 2) * 14, y + bh * 0.62, 1.6, 1.6, 0, 'rgba(70,58,45,0.45)');
      }
    }
    // sun-bleach blotches
    for (let k = 0; k < 10; k++) {
      const x = rng() * w, y = rng() * h, r = 14 + rng() * 36;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,248,225,0.10)'); gr.addColorStop(1, 'rgba(255,248,225,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, 2, 1);
}

// ---------- Corrugated iron: ribs, soft sheen, rust runs ----------
export function corrugatedTexture(seed = 7, tint = '#9aa0a4') {
  return makeTex(256, 256, (g, w, h) => {
    const rng = makeRng(seed);
    g.fillStyle = tint; g.fillRect(0, 0, w, h);
    const ribs = 16, rw = w / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * rw;
      const grd = g.createLinearGradient(x, 0, x + rw, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0.42)');
      grd.addColorStop(0.35, 'rgba(255,255,255,0.06)');
      grd.addColorStop(0.62, 'rgba(0,0,0,0.06)');
      grd.addColorStop(0.86, 'rgba(0,0,0,0.34)');
      grd.addColorStop(1, 'rgba(255,255,255,0.30)');
      g.fillStyle = grd; g.fillRect(x, 0, rw, h);
    }
    // faint sheets seams
    for (const sx of [w * 0.34, w * 0.68]) {
      g.fillStyle = 'rgba(40,40,44,0.18)'; g.fillRect(sx, 0, 1.5, h);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(sx + 1.5, 0, 1, h);
    }
    // rust runs down from seams and screws
    for (let i = 0; i < 16; i++) {
      const x = rng() * w, y0 = rng() * h * 0.7, len = 20 + rng() * 110;
      const gr = g.createLinearGradient(0, y0, 0, y0 + len);
      gr.addColorStop(0, `rgba(${150 + rng() * 30 | 0},${82 + rng() * 24 | 0},44,${0.16 + rng() * 0.16})`);
      gr.addColorStop(1, 'rgba(150,82,44,0)');
      g.fillStyle = gr; g.fillRect(x, y0, 2 + rng() * 4, len);
    }
    // rust patches
    for (let i = 0; i < 18; i++) {
      wrapped(g, w, h, rng() * w, rng() * h, 3 + rng() * 10, 2 + rng() * 7, rng() * 3,
        `rgba(${145 + rng() * 35 | 0},${78 + rng() * 26 | 0},42,${0.07 + rng() * 0.12})`);
    }
    // screw heads along three rows
    for (const ry of [h * 0.12, h * 0.5, h * 0.88]) {
      for (let x = rw * 0.5; x < w; x += rw * 2) {
        wrapped(g, w, h, x, ry, 2.2, 2.2, 0, 'rgba(55,55,60,0.5)');
        wrapped(g, w, h, x - 0.7, ry - 0.7, 1.0, 1.0, 0, 'rgba(255,255,255,0.35)');
      }
    }
  }, 3, 2);
}

// ---------- Timber planks: grain, knots, dark gaps ----------
export function plankTexture(base = '#8a6844', gap = '#4a3420', planks = 6, vertical = false) {
  return makeTex(256, 256, (g, w, h) => {
    const rng = makeRng(planks * 37 + 11);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const s = (vertical ? w : h) / planks;
    for (let i = 0; i < planks; i++) {
      const p = i * s;
      // per-plank tone
      const t = rng();
      g.fillStyle = t > 0.5 ? `rgba(255,235,200,${0.04 + rng() * 0.1})` : `rgba(30,20,10,${0.05 + rng() * 0.12})`;
      if (vertical) g.fillRect(p, 0, s, h); else g.fillRect(0, p, w, s);
      // grain lines along the plank
      for (let k = 0; k < 16; k++) {
        g.strokeStyle = rng() > 0.5 ? `rgba(255,230,190,${0.05 + rng() * 0.08})` : `rgba(40,26,14,${0.06 + rng() * 0.12})`;
        g.lineWidth = 0.7 + rng() * 0.9;
        g.beginPath();
        const a = rng() * (vertical ? h : w), off = p + 2 + rng() * (s - 4);
        if (vertical) {
          const a2 = a + 30 + rng() * 70;
          g.moveTo(off, a); g.bezierCurveTo(off + (rng() - 0.5) * 3, a + 20, off + (rng() - 0.5) * 3, a2 - 20, off + (rng() - 0.5) * 2, a2);
        } else {
          const a2 = a + 30 + rng() * 70;
          g.moveTo(a, off); g.bezierCurveTo(a + 20, off + (rng() - 0.5) * 3, a2 - 20, off + (rng() - 0.5) * 3, a2, off + (rng() - 0.5) * 2);
        }
        g.stroke();
      }
      // knot
      if (rng() > 0.55) {
        const kx = vertical ? p + s * (0.3 + rng() * 0.4) : rng() * w;
        const ky = vertical ? rng() * h : p + s * (0.3 + rng() * 0.4);
        wrapped(g, w, h, kx, ky, 3 + rng() * 3, 2 + rng() * 2, rng() * 3, 'rgba(48,30,16,0.4)');
        wrapped(g, w, h, kx, ky, 1.4 + rng(), 1 + rng(), rng() * 3, 'rgba(30,18,8,0.5)');
      }
      // highlight edge and dark gap
      if (vertical) {
        g.fillStyle = 'rgba(255,235,205,0.12)'; g.fillRect(p + 1, 0, 1.5, h);
        g.fillStyle = gap; g.fillRect(p, 0, 2, h);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(p + 2, 0, 1.5, h);
      } else {
        g.fillStyle = 'rgba(255,235,205,0.12)'; g.fillRect(0, p + 1, w, 1.5);
        g.fillStyle = gap; g.fillRect(0, p, w, 2);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, p + 2, w, 1.5);
      }
    }
  });
}

// ---------- Gum bark: cream, grey and pink peeling patches ----------
export function barkTexture() {
  return makeTex(256, 256, (g, w, h) => {
    const rng = makeRng(404);
    g.fillStyle = '#c9bca6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const cols = ['#d8c9b2', '#b4a48d', '#d6b6a2', '#9f9280', '#e2d6c2', '#c2a48e'];
      const x = rng() * w, y = rng() * h;
      const rx = 4 + rng() * 12, ry = 18 + rng() * 60;
      wrapped(g, w, h, x, y, rx, ry, (rng() - 0.5) * 0.35, cols[Math.floor(rng() * cols.length)] + 'cc');
    }
    for (let i = 0; i < 42; i++) {
      const x = rng() * w, y = rng() * h, len = 20 + rng() * 70;
      g.strokeStyle = rng() > 0.5 ? 'rgba(80,68,54,0.35)' : 'rgba(255,248,235,0.28)';
      g.lineWidth = 0.8 + rng() * 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + (rng() - 0.5) * 8, y + len * 0.35, x + (rng() - 0.5) * 8, y + len * 0.7, x + (rng() - 0.5) * 5, y + len);
      g.stroke();
    }
    for (let i = 0; i < 28; i++) {
      wrapped(g, w, h, rng() * w, rng() * h, 1.5 + rng() * 3, 3 + rng() * 6, rng() * 3, 'rgba(74,60,46,0.35)');
    }
  }, 2, 2);
}

// ---------- Timber (fence posts, rails): warm brown grain ----------
export function timberTexture() {
  return makeTex(128, 128, (g, w, h) => {
    const rng = makeRng(707);
    g.fillStyle = '#9a7c5a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const y = rng() * h;
      g.strokeStyle = rng() > 0.5 ? `rgba(255,238,205,${0.06 + rng() * 0.1})` : `rgba(52,34,18,${0.08 + rng() * 0.14})`;
      g.lineWidth = 0.7 + rng() * 1.1;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + (rng() - 0.5) * 5, w * 0.7, y + (rng() - 0.5) * 5, w, y + (rng() - 0.5) * 3);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      wrapped(g, w, h, rng() * w, rng() * h, 2 + rng() * 2, 2 + rng() * 2, 0, 'rgba(48,30,16,0.42)');
    }
  });
}

// ---------- Red dirt path: ruts, gravel and pebbles ----------
export function dirtTexture() {
  return makeTex(256, 256, (g, w, h) => {
    const rng = makeRng(515);
    g.fillStyle = '#b5623c'; g.fillRect(0, 0, w, h);
    // soft colour blotches
    for (let i = 0; i < 26; i++) {
      const x = rng() * w, y = rng() * h, r = 20 + rng() * 50;
      const c = rng() > 0.5 ? '196,122,80' : '150,80,50';
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // faint ruts along the path direction (v)
    for (const rx of [w * 0.3, w * 0.56, w * 0.74]) {
      g.fillStyle = 'rgba(120,62,38,0.20)'; g.fillRect(rx, 0, 5, h);
      g.fillStyle = 'rgba(230,168,124,0.18)'; g.fillRect(rx + 5, 0, 3, h);
    }
    // gravel speckle and pebbles
    for (let i = 0; i < 900; i++) {
      const x = rng() * w, y = rng() * h, r = 0.6 + rng() * 1.4;
      const light = rng() > 0.45;
      wrapped(g, w, h, x, y, r, r, 0, light ? `rgba(238,196,156,${0.25 + rng() * 0.3})` : `rgba(104,54,32,${0.3 + rng() * 0.3})`);
    }
    for (let i = 0; i < 46; i++) {
      const x = rng() * w, y = rng() * h, r = 1.6 + rng() * 3.2;
      const grey = rng() > 0.6;
      wrapped(g, w, h, x, y, r, r * (0.6 + rng() * 0.4), rng() * 3, grey ? 'rgba(180,168,150,0.75)' : 'rgba(214,158,116,0.8)');
      wrapped(g, w, h, x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.3, 0, 'rgba(255,238,214,0.5)');
    }
  });
}

// ---------- Ground detail: neutral grain that multiplies with terrain colours ----------
export function grassDetailTexture() {
  return makeTex(256, 256, (g, w, h) => {
    const rng = makeRng(606);
    g.fillStyle = '#efede2'; g.fillRect(0, 0, w, h);
    // soft patches
    for (let i = 0; i < 40; i++) {
      const x = rng() * w, y = rng() * h, r = 8 + rng() * 26;
      const dark = rng() > 0.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, dark ? 'rgba(96,96,66,0.16)' : 'rgba(255,252,226,0.18)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // little blade strokes
    for (let i = 0; i < 5200; i++) {
      const x = rng() * w, y = rng() * h;
      const len = 2 + rng() * 5, lean = (rng() - 0.5) * 3;
      const dark = rng() > 0.48;
      g.strokeStyle = dark ? `rgba(92,94,60,${0.12 + rng() * 0.2})` : `rgba(255,251,222,${0.14 + rng() * 0.22})`;
      g.lineWidth = 0.7 + rng() * 0.7;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const px = x + ox * w, py = y + oy * h;
        if (px < -4 || px > w + 4 || py < -8 || py > h + 8) continue;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + lean, py + len); g.stroke();
      }
    }
  }, 120, 100);
}

// ---------- Rock: grey with speckle and strata ----------
export function rockTexture() {
  return makeTex(128, 128, (g, w, h) => {
    const rng = makeRng(818);
    g.fillStyle = '#8b8178'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = rng() * w, y = rng() * h, r = 6 + rng() * 24;
      const light = rng() > 0.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, light ? 'rgba(200,190,176,0.28)' : 'rgba(70,62,56,0.28)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = `rgba(60,52,46,${0.15 + rng() * 0.2})`; g.lineWidth = 1 + rng() * 2;
      g.beginPath(); g.moveTo(0, rng() * h); g.lineTo(w, rng() * h); g.stroke();
    }
    for (let i = 0; i < 500; i++) {
      wrapped(g, w, h, rng() * w, rng() * h, 0.8 + rng(), 0.8 + rng(), 0, rng() > 0.5 ? 'rgba(230,222,208,0.16)' : 'rgba(50,44,40,0.2)');
    }
  });
}

// ---------- Sunflower petal disc and seed centre ----------
export function petalTexture() {
  return makeTex(128, 128, (g, w, h) => {
    const rng = makeRng(303);
    const c = w / 2;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffc41f'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
    // darker orange streaks between petals
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      g.strokeStyle = `rgba(190,104,10,${0.3 + rng() * 0.25})`; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.32, c + Math.sin(a) * c * 0.32);
      g.lineTo(c + Math.cos(a) * c * 0.98, c + Math.sin(a) * c * 0.98); g.stroke();
      g.strokeStyle = 'rgba(255,236,120,0.5)'; g.lineWidth = 1.2;
      const a2 = a + 0.11;
      g.beginPath(); g.moveTo(c + Math.cos(a2) * c * 0.34, c + Math.sin(a2) * c * 0.34);
      g.lineTo(c + Math.cos(a2) * c * 0.95, c + Math.sin(a2) * c * 0.95); g.stroke();
    }
    // lighter petal tips
    const gr = g.createRadialGradient(c, c, c * 0.5, c, c, c);
    gr.addColorStop(0, 'rgba(255,210,60,0)'); gr.addColorStop(0.8, 'rgba(255,232,120,0.35)'); gr.addColorStop(1, 'rgba(255,240,150,0.1)');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
  });
}
export function centreTexture() {
  return makeTex(64, 64, (g, w, h) => {
    const rng = makeRng(404);
    g.fillStyle = '#4a2c14'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 130; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 28;
      g.fillStyle = rng() > 0.5 ? 'rgba(120,80,36,0.65)' : 'rgba(34,18,8,0.7)';
      g.beginPath(); g.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 1.2 + rng() * 1.4, 0, 7); g.fill();
    }
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    gr.addColorStop(0, 'rgba(150,100,40,0.4)'); gr.addColorStop(1, 'rgba(40,22,8,0.4)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

// ---------- Soft radial glow (sun halo, dust, fireflies) ----------
let glowCache = null;
export function glowTexture() {
  if (glowCache) return glowCache;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.65)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.16)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowCache = new THREE.CanvasTexture(c);
  glowCache.colorSpace = THREE.SRGBColorSpace;
  return glowCache;
}

// ---------- Soft round shadow blob to sit under the character ----------
let blobCache = null;
export function shadowBlobTexture() {
  if (blobCache) return blobCache;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  blobCache = new THREE.CanvasTexture(c);
  return blobCache;
}

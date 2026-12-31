import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// Small deterministic random generator so the farm looks the same each time.
export function makeRng(seed = 1234) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
// Cheap smooth 2D noise built from a few sine waves.
export function noise2(x, z) {
  return (
    Math.sin(x * 0.9 + z * 0.5) * 0.5 +
    Math.sin(x * 0.4 - z * 1.1 + 1.7) * 0.3 +
    Math.sin((x + z) * 1.7 + 0.4) * 0.2
  ) * 0.5 + 0.5;
}
export function colorLerp(a, b, t, out = new THREE.Color()) {
  out.r = lerp(a.r, b.r, t); out.g = lerp(a.g, b.g, t); out.b = lerp(a.b, b.b, t);
  return out;
}

// Canvas texture helpers -----------------------------------------------------
export function canvasTexture(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Horizontal weatherboard planks (cream, sun-bleached).
export function weatherboardTexture(base = '#eadcbf', line = '#b9a682') {
  return canvasTexture(64, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const grd = g.createLinearGradient(0, y, 0, y + 16);
      grd.addColorStop(0, 'rgba(255,255,255,0.22)');
      grd.addColorStop(0.75, 'rgba(255,255,255,0)');
      grd.addColorStop(1, line);
      g.fillStyle = grd; g.fillRect(0, y, w, 16);
      g.fillStyle = 'rgba(90,70,50,0.35)'; g.fillRect(0, y + 15, w, 1);
    }
  }, 2, 1);
}

// Corrugated iron: vertical ribs with soft highlights and a few rust patches.
export function corrugatedTexture(seed = 7, tint = '#9aa0a4') {
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = tint; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const grd = g.createLinearGradient(x, 0, x + 8, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0.28)');
      grd.addColorStop(0.5, 'rgba(0,0,0,0.0)');
      grd.addColorStop(1, 'rgba(0,0,0,0.30)');
      g.fillStyle = grd; g.fillRect(x, 0, 8, h);
    }
    const rng = makeRng(seed);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${150 + rng() * 40 | 0},${80 + rng() * 30 | 0},40,${0.08 + rng() * 0.14})`;
      g.beginPath(); g.ellipse(rng() * w, rng() * h, 3 + rng() * 9, 2 + rng() * 6, rng() * 3, 0, 7); g.fill();
    }
  }, 3, 2);
}

// Wooden planks (for decks, tables, jetty).
export function plankTexture(base = '#8a6844', gap = '#4a3420', planks = 6, vertical = false) {
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const rng = makeRng(planks * 13 + base.length);
    for (let i = 0; i < planks; i++) {
      const s = (vertical ? w : h) / planks;
      const p = i * s;
      g.fillStyle = `rgba(${rng() > 0.5 ? 255 : 0},${rng() > 0.5 ? 230 : 0},${180},${0.04 + rng() * 0.08})`;
      if (vertical) g.fillRect(p, 0, s, h); else g.fillRect(0, p, w, s);
      g.fillStyle = gap;
      if (vertical) g.fillRect(p, 0, 1.5, h); else g.fillRect(0, p, w, 1.5);
    }
  });
}

export function box(w, h, d, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = cast; m.receiveShadow = recv;
  return m;
}
export function cyl(rt, rb, h, mat, seg = 10, cast = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}
export function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.0, ...opts });
}

// Adds a gentle wind sway to any standard material (instanced or not).
// Non-rigid parts sway more the higher they are; rigid parts (flower heads)
// move together by the same amount. `amp` is metres of sway.
export function addWindSway(mat, timeUniform, opts = {}) {
  const amp = opts.amp ?? 0.08;
  const rigid = !!opts.rigid;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float windX = instanceMatrix[3][0];
        float windZ = instanceMatrix[3][2];
      #else
        float windX = 0.0;
        float windZ = 0.0;
      #endif
      float windPh = uWindTime * 1.5 + windX * 0.38 + windZ * 0.27;
      float windF = ${rigid ? '1.0' : 'clamp(transformed.y, 0.0, 1.6)'};
      transformed.x += (sin(windPh) + sin(windPh * 2.3) * 0.3) * ${amp.toFixed(4)} * windF;
      transformed.z += cos(windPh * 0.8) * ${(amp * 0.55).toFixed(4)} * windF;`
    );
  };
  mat.customProgramCacheKey = () => 'wind_' + amp.toFixed(4) + (rigid ? '_r' : '_f');
  return mat;
}

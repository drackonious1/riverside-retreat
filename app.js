// Riverside Retreat Relaxation Farm - renderer entry point.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG, TIME_BLEND_ORDER } from './config.js';
import { createWorld, groundHeight, riverCenterX } from './world.js';
import { createNature } from './nature.js';
import { createBuildings } from './buildings.js';
import { Character } from './character.js';
import { createAnimals } from './animals.js';
import { createEffects } from './effects.js';
import { Ambience } from './audio.js';
import { clamp, lerp } from './util.js';

const errors = [];
window.addEventListener('error', (e) => errors.push(String(e.message || e.error)));

// ---------------------------------------------------------------------------
//  RUNTIME SETTINGS (defaults from CONFIG.start, then user's saved changes)
// ---------------------------------------------------------------------------
const settings = {
  timeOfDay: CONFIG.start.timeOfDay,
  dayCycleSpeed: CONFIG.start.dayCycleSpeed,
  cameraMode: CONFIG.start.cameraMode,
  soundOn: CONFIG.start.soundOn,
  volume: CONFIG.start.volume,
  fov: CONFIG.start.fov,
  quality: CONFIG.start.quality,
  autoLookInRelax: CONFIG.start.autoLookInRelax,
  walkSpeed: CONFIG.camera.walkSpeed,
  orbitSpeed: CONFIG.camera.relax.orbitSpeed,
  riverFlowSpeed: CONFIG.world.riverFlowSpeed,
};
const SAVE_KEYS = Object.keys(settings);

const WEB_STORE_KEY = 'riversideRetreatFarmSettings';
async function loadSaved() {
  try {
    let saved = null;
    if (window.farmAPI) saved = await window.farmAPI.loadSettings();
    else { const raw = window.localStorage.getItem(WEB_STORE_KEY); saved = raw ? JSON.parse(raw) : null; }
    if (saved && typeof saved === 'object') {
      for (const k of SAVE_KEYS) if (saved[k] !== undefined) settings[k] = saved[k];
    }
  } catch { /* first run */ }
}
function saveSettings() {
  const out = {};
  for (const k of SAVE_KEYS) out[k] = settings[k];
  if (window.farmAPI) { window.farmAPI.saveSettings(out).catch(() => {}); return; }
  try { window.localStorage.setItem(WEB_STORE_KEY, JSON.stringify(out)); } catch { /* private mode */ }
}

// ---------------------------------------------------------------------------
//  SCENE SETUP
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 0.08, 1600);

const world = createWorld(scene);
const nature = createNature(scene, world.pathSamples);
const buildings = createBuildings(scene);
const character = new Character(scene);
const animals = createAnimals(scene);
const effects = createEffects(scene);
const ambience = new Ambience();

// ---------------------------------------------------------------------------
//  TIME OF DAY
// ---------------------------------------------------------------------------
let phase = Math.max(0, TIME_BLEND_ORDER.indexOf(settings.timeOfDay));
let timeName = settings.timeOfDay;

const COLOR_KEYS = new Set(['sunColor', 'hemiSky', 'hemiGround', 'skyTop', 'skyMid', 'skyHorizon', 'fogColor', 'waterTint']);
function readPreset(key) {
  const p = CONFIG.timePresets[key];
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (k === 'label') continue;
    out[k] = COLOR_KEYS.has(k) ? new THREE.Color(v) : v;
  }
  return out;
}
const presetCache = {};
for (const key of TIME_BLEND_ORDER) presetCache[key] = readPreset(key);

function computeEnv() {
  const n = TIME_BLEND_ORDER.length;
  const p = ((phase % n) + n) % n;
  const i0 = Math.floor(p) % n;
  const i1 = (i0 + 1) % n;
  if (Math.abs(p - Math.round(p)) < 0.0005) {
    timeName = TIME_BLEND_ORDER[Math.round(p) % n];
    return { ...presetCache[timeName], key: timeName };
  }
  const tRaw = p - Math.floor(p);
  const t = tRaw * tRaw * (3 - 2 * tRaw);
  const a = presetCache[TIME_BLEND_ORDER[i0]], b = presetCache[TIME_BLEND_ORDER[i1]];
  const env = {};
  for (const k of Object.keys(a)) {
    if (a[k] instanceof THREE.Color) env[k] = a[k].clone().lerp(b[k], t);
    else env[k] = lerp(a[k], b[k], t);
  }
  timeName = TIME_BLEND_ORDER[i0] + '→' + TIME_BLEND_ORDER[i1];
  return env;
}

// ---------------------------------------------------------------------------
//  INPUT + CHARACTER
// ---------------------------------------------------------------------------
const keys = new Set();
let menuOpen = false;
let pointerLocked = false;
let dragging = false;
let lastMouse = { x: 0, y: 0 };

// Touch controls (phones and tablets). Disabled on mouse and keyboard devices.
const tch = { enabled: false, joyX: 0, joyY: 0, joyActive: false, fast: false };
const lookTouches = new Map();
const TOUCH_LOOK_SCALE = 1.35;
let resetTouchInput = () => {};

const start = CONFIG.layout.porchStart;
const player = {
  pos: new THREE.Vector3(start[0] + 5.9, 0, start[1] + 0.5),
  vel: new THREE.Vector3(),
  yaw: Math.PI / 2,      // facing east toward the river
  feetY: 0,
};
player.feetY = groundHeight(player.pos.x, player.pos.z);

// Camera state
const cam = {
  yaw: Math.PI / 2, pitch: 0.06,
  pos: new THREE.Vector3(), target: new THREE.Vector3(),
  orbitAngle: 0.55, orbitRadius: CONFIG.camera.relax.orbitRadius, orbitHeight: CONFIG.camera.relax.orbitHeight,
  debug: null,        // { pos, target } used by the self test only
  snapped: false,
};

// Ground height including the house deck, steps and chook-pen exclusion.
const DECK = { x0: -8.1, x1: 8.1, z0: -6.85, z1: 6.85, bodyX0: -5.55, bodyX1: 5.55, bodyZ0: -4.3, bodyZ1: 4.3 };
function surfaceInfo(x, z) {
  const deckY = buildings.deckWorldY;
  // front steps ramp on the east side (z between -1.2 and 1.2)
  if (x >= DECK.x1 && x <= DECK.x1 + 1.35 && Math.abs(z) <= 1.25) {
    const t = (x - DECK.x1) / 1.35;
    return { y: lerp(deckY, groundHeight(DECK.x1 + 1.35, z), t), blocked: false, onDeck: true };
  }
  if (x > DECK.x0 && x < DECK.x1 && z > DECK.z0 && z < DECK.z1) {
    if (x > DECK.bodyX0 && x < DECK.bodyX1 && z > DECK.bodyZ0 && z < DECK.bodyZ1) {
      return { y: deckY, blocked: true };
    }
    return { y: deckY, blocked: false, onDeck: true };
  }
  return { y: groundHeight(x, z), blocked: false, onDeck: false };
}

function tryMove(dx, dz) {
  let nx = player.pos.x + dx, nz = player.pos.z + dz;
  // stay inside the farm
  nx = clamp(nx, -200, 200); nz = clamp(nz, -200, 200);
  const info = surfaceInfo(nx, nz);
  if (info.blocked) return;
  // can step up a small rise, not onto the high deck from the side
  if (info.y - player.feetY > 0.42) return;
  // no wading into deep river water or the sea of nothing beyond
  if (groundHeight(nx, nz) < CONFIG.world.waterLevel - 0.15 && !info.onDeck) return;
  const distToRiver = nx - riverCenterX(nz);
  if (distToRiver > CONFIG.world.riverHalfWidth - 0.5) return; // far bank out of bounds
  player.pos.x = nx; player.pos.z = nz;
}

// ---------------------------------------------------------------------------
//  KEYBOARD / MOUSE
// ---------------------------------------------------------------------------
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') { setMenu(!menuOpen); return; }
  if (e.code === 'Escape') {
    if (menuOpen) setMenu(false);
    else if (cam.debug === null && settings.cameraMode === 'walk') setMenu(true);
    return;
  }
  if (e.code === 'KeyR' && !menuOpen) { setCameraMode(settings.cameraMode === 'walk' ? 'relax' : 'walk'); return; }
  if (menuOpen) return;
  if (MOVE_KEYS.includes(e.code)) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }
  startAudio();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

canvas.addEventListener('mousedown', (e) => {
  startAudio();
  dragging = true; lastMouse = { x: e.clientX, y: e.clientY };
  if (settings.cameraMode === 'walk' && !menuOpen && !pointerLocked && canvas.requestPointerLock) {
    try { canvas.requestPointerLock(); } catch { /* ignore */ }
  }
});
window.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('mousemove', (e) => {
  if (menuOpen) return;
  if (pointerLocked) {
    lookBy(e.movementX, e.movementY);
  } else if (dragging) {
    lookBy(e.clientX - lastMouse.x, e.clientY - lastMouse.y);
    lastMouse = { x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('wheel', (e) => {
  if (menuOpen || settings.cameraMode !== 'relax') return;
  e.preventDefault();
  cam.orbitRadius = clamp(cam.orbitRadius * (1 + e.deltaY * CONFIG.camera.relax.zoomSpeed), CONFIG.camera.relax.minRadius, CONFIG.camera.relax.maxRadius);
}, { passive: false });
document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
  updateHint();
});

function lookBy(dx, dy) {
  if (settings.cameraMode === 'walk') {
    const s = CONFIG.camera.lookSensitivity;
    cam.yaw -= dx * s;
    cam.pitch = clamp(cam.pitch - dy * s, CONFIG.camera.minPitch, CONFIG.camera.maxPitch);
  } else {
    const s = CONFIG.camera.relax.dragRotateSpeed;
    cam.orbitAngle -= dx * s;
    cam.orbitHeight = clamp(cam.orbitHeight + dy * s * 8, 2.5, 40);
  }
}

// ---------------------------------------------------------------------------
//  AUDIO
// ---------------------------------------------------------------------------
let audioStarted = false;
function startAudio() {
  if (audioStarted || !settings.soundOn) return;
  audioStarted = true;
  ambience.start();
  ambience.setVolume(settings.volume);
}
function setSound(on) {
  settings.soundOn = on;
  if (on) {
    audioStarted = true;
    ambience.start();
    ambience.setVolume(settings.volume);
  } else {
    ambience.setVolume(0);
  }
}

// ---------------------------------------------------------------------------
//  UI
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const menuEl = $('menu'), hudTime = $('hud-time-label'), hudHint = $('hud-hint'), lookPrompt = $('look-prompt');

const timeButtons = $('time-buttons');
for (const key of CONFIG.timeOrder) {
  const b = document.createElement('button');
  b.dataset.time = key;
  b.textContent = CONFIG.timePresets[key].label;
  b.addEventListener('click', () => setTime(key));
  timeButtons.appendChild(b);
}
function setTime(key) {
  const idx = TIME_BLEND_ORDER.indexOf(key);
  if (idx < 0) return;
  phase = idx;
  settings.timeOfDay = key;
  refreshUI();
  saveSettings();
}

function setCameraMode(mode) {
  settings.cameraMode = mode;
  cam.snapped = false;
  if (mode === 'relax' && document.pointerLockElement) document.exitPointerLock();
  refreshUI();
  updateHint();
  saveSettings();
}

function setMenu(open) {
  menuOpen = open;
  menuEl.classList.toggle('hidden', !open);
  if (open && document.pointerLockElement) document.exitPointerLock();
  if (open) { keys.clear(); resetTouchInput(); }
  updateHint();
}

function bindRange(id, outId, key, fmt, onChange) {
  const el = $(id), out = $(outId);
  const apply = (save) => {
    const v = parseFloat(el.value);
    settings[key] = v;
    out.textContent = fmt(v);
    if (onChange) onChange(v);
    if (save) saveSettings();
  };
  el.addEventListener('input', () => apply(true));
  return { el, out, apply, fmt, key };
}
const rangeBindings = [];
rangeBindings.push(bindRange('opt-cycle', 'out-cycle', 'dayCycleSpeed', (v) => (v === 0 ? 'paused' : v.toFixed(2) + '×')));
rangeBindings.push(bindRange('opt-walkspeed', 'out-walkspeed', 'walkSpeed', (v) => v.toFixed(1) + ' m/s'));
rangeBindings.push(bindRange('opt-orbitspeed', 'out-orbitspeed', 'orbitSpeed', (v) => v.toFixed(3)));
rangeBindings.push(bindRange('opt-fov', 'out-fov', 'fov', (v) => Math.round(v) + '°', (v) => { camera.fov = v; camera.updateProjectionMatrix(); }));
rangeBindings.push(bindRange('opt-volume', 'out-volume', 'volume', (v) => Math.round(v * 100) + '%', (v) => { if (settings.soundOn) ambience.setVolume(v); }));
rangeBindings.push(bindRange('opt-river', 'out-river', 'riverFlowSpeed', (v) => v.toFixed(2) + '×', (v) => { world.waterUniforms.uFlow.value = v; }));

const optSound = $('opt-sound'), optAuto = $('opt-autolook'), optQuality = $('opt-quality');
optSound.addEventListener('change', () => { setSound(optSound.checked); saveSettings(); });
optAuto.addEventListener('change', () => { settings.autoLookInRelax = optAuto.checked; saveSettings(); });
optQuality.addEventListener('change', () => { settings.quality = optQuality.value; applyQuality(); saveSettings(); });

function applyQuality() {
  const q = settings.quality;
  const dpr = window.devicePixelRatio || 1;
  if (q === 'low') renderer.setPixelRatio(1);
  else if (q === 'medium') renderer.setPixelRatio(Math.min(dpr, 1.25));
  else renderer.setPixelRatio(Math.min(dpr, 2));
  const shadows = q !== 'low';
  const shadowSize = q === 'high' ? 2048 : 1024;
  if (world.sun.shadow.mapSize.x !== shadowSize) {
    world.sun.shadow.mapSize.set(shadowSize, shadowSize);
    if (world.sun.shadow.map) { world.sun.shadow.map.dispose(); world.sun.shadow.map = null; }
  }
  if (renderer.shadowMap.enabled !== shadows) {
    renderer.shadowMap.enabled = shadows;
    world.sun.castShadow = shadows;
    scene.traverse((o) => { if (o.material) { const mats = Array.isArray(o.material) ? o.material : [o.material]; mats.forEach((m) => { m.needsUpdate = true; }); } });
  }
  // detail scales with quality: grass, dust, fireflies, birds
  world.setQuality(q);
  nature.setQuality(q);
  effects.setQuality(q);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}

function refreshUI() {
  for (const b of timeButtons.children) b.classList.toggle('active', b.dataset.time === settings.timeOfDay);
  for (const b of document.querySelectorAll('[data-mode]')) b.classList.toggle('active', b.dataset.mode === settings.cameraMode);
  for (const rb of rangeBindings) {
    rb.el.value = settings[rb.key];
    rb.out.textContent = rb.fmt(parseFloat(rb.el.value));
  }
  optSound.checked = settings.soundOn;
  optAuto.checked = settings.autoLookInRelax;
  optQuality.value = settings.quality;
  world.waterUniforms.uFlow.value = settings.riverFlowSpeed;
  const fastBtn = $('touch-fast'), modeBtn = $('touch-mode');
  if (fastBtn) fastBtn.classList.toggle('active', tch.fast);
  if (modeBtn) modeBtn.textContent = settings.cameraMode === 'walk' ? 'Relaxed' : 'Walk';
}

for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => setCameraMode(b.dataset.mode));
$('menu-close').addEventListener('click', () => setMenu(false));
$('menu-toggle').addEventListener('click', () => { startAudio(); setMenu(!menuOpen); });
$('menu-reset').addEventListener('click', () => {
  settings.timeOfDay = CONFIG.start.timeOfDay;
  settings.dayCycleSpeed = CONFIG.start.dayCycleSpeed;
  settings.cameraMode = CONFIG.start.cameraMode;
  settings.soundOn = CONFIG.start.soundOn;
  settings.volume = CONFIG.start.volume;
  settings.fov = CONFIG.start.fov;
  settings.quality = CONFIG.start.quality;
  settings.autoLookInRelax = CONFIG.start.autoLookInRelax;
  settings.walkSpeed = CONFIG.camera.walkSpeed;
  settings.orbitSpeed = CONFIG.camera.relax.orbitSpeed;
  settings.riverFlowSpeed = CONFIG.world.riverFlowSpeed;
  phase = Math.max(0, TIME_BLEND_ORDER.indexOf(settings.timeOfDay));
  camera.fov = settings.fov; camera.updateProjectionMatrix();
  if (settings.soundOn) { audioStarted = true; ambience.start(); }
  ambience.setVolume(settings.soundOn ? settings.volume : 0);
  applyQuality(); refreshUI(); updateHint(); saveSettings();
});
$('menu-quit').addEventListener('click', () => { if (window.farmAPI) window.farmAPI.quit(); else window.close(); });

function updateHint() {
  if (tch.enabled) {
    if (settings.cameraMode === 'walk') {
      hudHint.textContent = 'Left stick: walk  ·  Drag the right side: look  ·  Fast: quicker  ·  Settings: menu';
    } else {
      hudHint.textContent = 'Relaxed look-around: drag to look and tilt  ·  Walk button: walk around  ·  Settings: menu';
    }
    lookPrompt.classList.add('hidden');
    return;
  }
  if (settings.cameraMode === 'walk') {
    hudHint.textContent = 'WASD or arrows: walk  ·  Click or drag the mouse: look  ·  Shift: quicker  ·  R: relaxed look-around  ·  M: settings';
  } else {
    hudHint.textContent = 'Relaxed look-around: sit back and watch, drag to look, scroll to zoom  ·  R: walk around  ·  M: settings';
  }
  const showPrompt = settings.cameraMode === 'walk' && !pointerLocked && !menuOpen && !cam.debug;
  lookPrompt.classList.toggle('hidden', !showPrompt);
}

// ---------------------------------------------------------------------------
//  TOUCH CONTROLS (left stick walks, right-side drag looks, Fast / Relaxed buttons)
// ---------------------------------------------------------------------------
function setupTouch() {
  const stick = $('touch-stick'), knob = $('touch-knob');
  const fastBtn = $('touch-fast'), modeBtn = $('touch-mode');
  const RADIUS = 34;
  let stickId = null, cx = 0, cy = 0;

  const moveKnob = () => { knob.style.transform = 'translate(' + (tch.joyX * RADIUS).toFixed(1) + 'px, ' + (tch.joyY * RADIUS).toFixed(1) + 'px)'; };
  const resetStick = () => { stickId = null; tch.joyActive = false; tch.joyX = 0; tch.joyY = 0; moveKnob(); };

  const updateStick = (t) => {
    let dx = t.clientX - cx, dy = t.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) { dx = (dx / len) * RADIUS; dy = (dy / len) * RADIUS; }
    tch.joyX = dx / RADIUS; tch.joyY = dy / RADIUS;
    moveKnob();
  };

  stick.addEventListener('touchstart', (e) => {
    if (e.cancelable) e.preventDefault();
    startAudio();
    const t = e.changedTouches[0];
    const r = stick.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    stickId = t.identifier;
    tch.joyActive = true;
    updateStick(t);
  }, { passive: false });
  stick.addEventListener('touchmove', (e) => {
    if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === stickId) updateStick(t);
  }, { passive: false });
  const endStick = (e) => {
    for (const t of e.changedTouches) if (t.identifier === stickId) resetStick();
  };
  stick.addEventListener('touchend', endStick, { passive: false });
  stick.addEventListener('touchcancel', endStick, { passive: false });

  // Drag on the right side of the screen to look around (walk and relaxed modes).
  canvas.addEventListener('touchstart', (e) => {
    if (menuOpen) return;
    if (e.cancelable) e.preventDefault();
    startAudio();
    for (const t of e.changedTouches) {
      if (t.clientX > window.innerWidth * 0.3) lookTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    if (!lookTouches.size) return;
    let used = false;
    for (const t of e.changedTouches) {
      const last = lookTouches.get(t.identifier);
      if (!last) continue;
      used = true;
      lookBy((t.clientX - last.x) * TOUCH_LOOK_SCALE, (t.clientY - last.y) * TOUCH_LOOK_SCALE);
      last.x = t.clientX; last.y = t.clientY;
    }
    if (used && e.cancelable) e.preventDefault();
  }, { passive: false });
  const endLook = (e) => { for (const t of e.changedTouches) lookTouches.delete(t.identifier); };
  canvas.addEventListener('touchend', endLook);
  canvas.addEventListener('touchcancel', endLook);

  fastBtn.addEventListener('click', () => {
    tch.fast = !tch.fast;
    fastBtn.classList.toggle('active', tch.fast);
  });
  modeBtn.addEventListener('click', () => {
    setCameraMode(settings.cameraMode === 'walk' ? 'relax' : 'walk');
  });

  resetTouchInput = () => {
    resetStick();
    lookTouches.clear();
  };
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

// ---------------------------------------------------------------------------
//  DEBUG VIEWS (used by the built-in self test)
// ---------------------------------------------------------------------------
function debugView(name) {
  player.vel.set(0, 0, 0);
  const set = (px, py, pz, tx, ty, tz) => {
    cam.debug = { pos: new THREE.Vector3(px, py, pz), target: new THREE.Vector3(tx, ty, tz) };
  };
  switch (name) {
    case 'river': set(64, 5.2, 9, 102, -0.4, 3); break;
    case 'jetty': set(72, 2.4, 11, 92, 0.2, 6); break;
    case 'sunflowers': set(-32, 4.6, 15, -82, 1.4, 3); break;
    case 'paddock': set(6, 4.4, -32, 2, 1.4, -84); break;
    case 'porch': set(15.5, 2.3, 3.4, 4.5, 1.8, -0.3); break;
    case 'shed': set(3, 2.4, 9, 13, 1.1, 20); break;
    case 'house': set(25, 6.5, 17, 0, 2.2, 0); break;
    case 'character': {
      player.pos.set(11.6, 0, 2.6); player.feetY = groundHeight(11.6, 2.6); player.yaw = Math.PI / 2;
      character.group.position.set(11.6, player.feetY, 2.6); character.group.rotation.y = Math.PI / 2;
      set(11.6 + 2.35, player.feetY + 1.32, 2.6 + 0.55, 11.6, player.feetY + 1.08, 2.6);
      break;
    }
    case 'relax': cam.debug = null; break;
    default: cam.debug = null;
  }
  if (name !== 'character' && name !== 'relax') {
    // park her near the porch path so she is visible from some views
    player.pos.set(11.6, 0, 2.6); player.feetY = groundHeight(11.6, 2.6); player.yaw = Math.PI / 2;
  }
  updateHint();
}

window.__farm = {
  errors,
  debugState: () => ({
    pos: [player.pos.x, player.feetY, player.pos.z],
    cameraMode: settings.cameraMode,
    timeName,
    phase,
    menuOpen,
    dayCycleSpeed: settings.dayCycleSpeed,
    cameraPos: [camera.position.x, camera.position.y, camera.position.z],
    camYaw: cam.yaw,
    camPitch: cam.pitch,
    orbitAngle: cam.orbitAngle,
    orbitHeight: cam.orbitHeight,
    touch: tch.enabled,
    joy: [tch.joyX, tch.joyY],
    joyActive: tch.joyActive,
    fast: tch.fast,
    quality: settings.quality,
    grassCount: nature.grass ? nature.grass.mesh.count : 0,
    errorCount: errors.length,
  }),
  debugView,
};

// ---------------------------------------------------------------------------
//  MAIN LOOP
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
let elapsed = 0;
let snapDone = false;
const tmpTarget = new THREE.Vector3();
const tmpPos = new THREE.Vector3();

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // --- Time of day ---
  if (settings.dayCycleSpeed > 0) {
    phase += dt * settings.dayCycleSpeed * (TIME_BLEND_ORDER.length / CONFIG.start.secondsPerFullDayAtSpeed1);
  }
  const env = computeEnv();
  world.applyEnvironment(env);
  renderer.toneMappingExposure = env.exposure;
  buildings.update(elapsed, dt, env);
  world.update(elapsed, dt);
  nature.update(elapsed, dt);
  effects.update(elapsed, dt, env, camera);
  animals.update(dt, elapsed);

  // --- Character movement (walk mode) ---
  let speed = 0;
  if (settings.cameraMode === 'walk' && !menuOpen && !cam.debug) {
    let f = 0, s = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
    if (keys.has('KeyD')) s += 1;
    if (keys.has('KeyA')) s -= 1;
    if (keys.has('ArrowLeft')) cam.yaw += dt * 1.9;
    if (keys.has('ArrowRight')) cam.yaw -= dt * 1.9;
    if (tch.joyActive) { f += -tch.joyY; s += tch.joyX; }
    const len = Math.hypot(f, s);
    const maxSpeed = settings.walkSpeed * ((keys.has('ShiftLeft') || keys.has('ShiftRight') || tch.fast) ? 1.6 : 1);
    let wx = 0, wz = 0;
    if (len > 0) {
      f /= len; s /= len;
      const Lx = Math.sin(cam.yaw), Lz = Math.cos(cam.yaw);
      const Rx = -Math.cos(cam.yaw), Rz = Math.sin(cam.yaw);
      wx = (Lx * f + Rx * s) * maxSpeed;
      wz = (Lz * f + Rz * s) * maxSpeed;
      // face the way she walks
      const targetYaw = Math.atan2(wx, wz);
      let d = ((targetYaw - player.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      player.yaw += d * Math.min(1, dt * 10);
    }
    // accelerate smoothly
    const k = Math.min(1, dt * CONFIG.camera.walkAccel * 0.45);
    player.vel.x += (wx - player.vel.x) * k;
    player.vel.z += (wz - player.vel.z) * k;
    if (player.vel.lengthSq() < 0.0004) player.vel.set(0, 0, 0);
    if (player.vel.lengthSq() > 0) {
      // sub-step so fast frames do not tunnel through the deck edge
      const steps = Math.max(1, Math.ceil((player.vel.length() * dt) / 0.15));
      for (let i = 0; i < steps; i++) tryMove(player.vel.x * dt / steps, player.vel.z * dt / steps);
    }
    speed = Math.hypot(player.vel.x, player.vel.z);
    const info = surfaceInfo(player.pos.x, player.pos.z);
    player.feetY += (info.y - player.feetY) * Math.min(1, dt * 12);
  } else {
    player.vel.set(0, 0, 0);
    if (!cam.debug) {
      const info = surfaceInfo(player.pos.x, player.pos.z);
      player.feetY += (info.y - player.feetY) * Math.min(1, dt * 12);
    }
  }
  if (!cam.debug) {
    character.group.position.set(player.pos.x, player.feetY, player.pos.z);
    character.group.rotation.y = player.yaw;
  }
  character.update(dt, elapsed, speed);

  // --- Camera ---
  if (cam.debug) {
    camera.position.copy(cam.debug.pos);
    camera.lookAt(cam.debug.target);
  } else if (settings.cameraMode === 'walk') {
    const C = CONFIG.camera;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const Lx = cp * Math.sin(cam.yaw), Ly = sp, Lz = cp * Math.cos(cam.yaw);
    // over-the-shoulder target
    tmpTarget.set(player.pos.x, player.feetY + 1.42, player.pos.z);
    const Rx = -Math.cos(cam.yaw), Rz = Math.sin(cam.yaw);
    const lat = C.cameraLateral;
    tmpPos.set(
      tmpTarget.x + Rx * lat - Lx * C.cameraDistance,
      tmpTarget.y + C.cameraHeight - 1.42 - Ly * C.cameraDistance + 0.42,
      tmpTarget.z + Rz * lat - Lz * C.cameraDistance
    );
    // do not sink below the ground
    const gy = groundHeight(tmpPos.x, tmpPos.z) + 0.35;
    if (tmpPos.y < gy) tmpPos.y = gy;
    // soften the camera a little so walking feels calm
    if (!cam.snapped) { cam.pos.copy(tmpPos); cam.target.copy(tmpTarget); cam.snapped = true; }
    const smooth = 1 - Math.exp(-dt * 9);
    cam.pos.lerp(tmpPos, smooth);
    cam.target.lerp(tmpTarget, 1 - Math.exp(-dt * 12));
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target.x + Lx * 3.0, cam.target.y + Ly * 3.0 + 0.12, cam.target.z + Lz * 3.0);
  } else {
    // Relaxed look-around: slow orbit around the farmhouse and river view
    const R = CONFIG.camera.relax;
    if (settings.autoLookInRelax) cam.orbitAngle += settings.orbitSpeed * dt;
    const [cx, cy, cz] = R.orbitCenter;
    tmpPos.set(cx + Math.cos(cam.orbitAngle) * cam.orbitRadius, cam.orbitHeight, cz + Math.sin(cam.orbitAngle) * cam.orbitRadius);
    const gy = groundHeight(tmpPos.x, tmpPos.z) + 1.2;
    if (tmpPos.y < gy) tmpPos.y = gy;
    tmpTarget.set(cx + 14, cy + 2.2, cz + 2);
    if (!cam.snapped) { cam.pos.copy(tmpPos); cam.target.copy(tmpTarget); cam.snapped = true; }
    const smooth = 1 - Math.exp(-dt * 2.5);
    cam.pos.lerp(tmpPos, smooth);
    cam.target.lerp(tmpTarget, smooth);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target);
  }

  // --- Audio & HUD ---
  const mood = clamp(env.stars * 1.4, 0, 1);
  ambience.setMood(mood);
  if (settings.soundOn) ambience.update(elapsed);
  const label = (() => {
    if (timeName.includes('→')) {
      const [a, b] = timeName.split('→');
      return CONFIG.timePresets[a].label + ' to ' + CONFIG.timePresets[b].label;
    }
    return CONFIG.timePresets[timeName] ? CONFIG.timePresets[timeName].label : timeName;
  })();
  if (hudTime.textContent !== label) hudTime.textContent = label;

  renderer.render(scene, camera);

  if (!snapDone) {
    snapDone = true;
    const loading = document.getElementById('loading');
    if (loading) { loading.classList.add('fade'); setTimeout(() => loading.remove(), 1000); }
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
//  BOOT
// ---------------------------------------------------------------------------
(async function boot() {
  await loadSaved();
  phase = Math.max(0, TIME_BLEND_ORDER.indexOf(settings.timeOfDay));
  camera.fov = settings.fov; camera.updateProjectionMatrix();
  applyQuality();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  // Show phone controls only on touch screens (touch with no hover pointer).
  tch.enabled = window.matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && window.matchMedia('(hover: none)').matches);
  if (tch.enabled) {
    document.body.classList.add('touch');
    $('touch-ui').classList.remove('hidden');
    setupTouch();
  }
  refreshUI();
  updateHint();
  // If sound was left on, it will start on the first click or key press (browser rule).
  if (settings.soundOn) { ambience.volume = settings.volume; }
  // The browser copy has no 'Quit farm' button: a tab closes with its own X.
  if (!window.farmAPI) { const q = document.getElementById('menu-quit'); if (q) q.style.display = 'none'; }
  requestAnimationFrame(frame);
})();

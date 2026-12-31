// ============================================================================
//  RIVERSIDE RETREAT RELAXATION FARM - SETTINGS
//  Everything adjustable lives in this one file. Change a number, save, rebuild
//  (or run "npm start" for a quick test). The in-game menu (press M or Esc)
//  also changes these while you play.
// ============================================================================

export const CONFIG = {
  // ---- START STATE ---------------------------------------------------------
  start: {
    timeOfDay: 'golden',       // 'dawn' | 'golden' | 'dusk' | 'night'  (default look)
    dayCycleSpeed: 1.0,        // 0 = frozen time. 1 = one full day every 10 minutes.
    secondsPerFullDayAtSpeed1: 600, // day length in seconds when dayCycleSpeed = 1
    cameraMode: 'walk',        // 'walk' (walk around) | 'relax' (look-around)
    soundOn: true,             // gentle soundtrack + river + birds
    volume: 0.6,               // master volume 0..1
    fov: 58,                   // field of view in degrees
    quality: 'high',           // 'low' | 'medium' | 'high' (shadows and detail)
    autoLookInRelax: true,     // slow automatic camera drift in relax mode
  },

  // ---- TIME OF DAY PRESETS -------------------------------------------------
  // Sun elevation in degrees (0 = horizon, 90 = overhead), azimuth in degrees
  // (90 = east where the river and sunrise are, 270 = west behind sunflowers).
  // Colours are hex strings. Change freely.
  timePresets: {
    dawn: {
      label: 'Dawn',
      sunElevation: 9, sunAzimuth: 96,
      sunColor: 0xffc08a, sunIntensity: 1.5,
      hemiSky: 0xbccbff, hemiGround: 0x6e5342, hemiIntensity: 0.62,
      skyTop: 0x4f74bd, skyMid: 0xe8a898, skyHorizon: 0xffd9b0,
      fogColor: 0xe6c0a8, fogDensity: 0.0030,
      ambient: 0.28, exposure: 1.0, stars: 0.25,
      windowGlow: 0.9, waterTint: 0x7d98b4, fogAmount: 1.0,
      motes: 0.55, fireflies: 0.15, clouds: 0.55, sunGlow: 0.75,
    },
    day: {
      label: 'Clear day',
      sunElevation: 56, sunAzimuth: 70,
      sunColor: 0xfff1d8, sunIntensity: 2.0,
      hemiSky: 0xbfe0ff, hemiGround: 0x8a5a3a, hemiIntensity: 0.72,
      skyTop: 0x3f86d6, skyMid: 0xa6d2ee, skyHorizon: 0xf2c79a,   // soft warm horizon
      fogColor: 0xead9c2, fogDensity: 0.0015,
      ambient: 0.32, exposure: 1.0, stars: 0.0,
      windowGlow: 0.25, waterTint: 0x62a8bc, fogAmount: 0.6,
      motes: 0.12, fireflies: 0.0, clouds: 0.55, sunGlow: 0.45,
    },
    golden: {
      label: 'Golden hour',
      sunElevation: 12, sunAzimuth: 255,
      sunColor: 0xffc27a, sunIntensity: 2.35,
      hemiSky: 0xffe2c0, hemiGround: 0x80543a, hemiIntensity: 0.68,
      skyTop: 0x5c82c4, skyMid: 0xf0b184, skyHorizon: 0xffdca8,
      fogColor: 0xf2c592, fogDensity: 0.0024,
      ambient: 0.30, exposure: 1.0, stars: 0.0,
      windowGlow: 0.8, waterTint: 0x88a8b8, fogAmount: 1.0,
      motes: 0.85, fireflies: 0.1, clouds: 0.5, sunGlow: 1.0,
    },
    dusk: {
      label: 'Dusk',
      sunElevation: 2, sunAzimuth: 262,
      sunColor: 0xff8a58, sunIntensity: 1.25,
      hemiSky: 0xa58fd0, hemiGround: 0x4e3436, hemiIntensity: 0.5,
      skyTop: 0x2f3f80, skyMid: 0xc86e92, skyHorizon: 0xffa878,
      fogColor: 0xa67888, fogDensity: 0.0032,
      ambient: 0.26, exposure: 1.02, stars: 0.55,
      windowGlow: 1.05, waterTint: 0x8f7fa0, fogAmount: 1.0,
      motes: 0.6, fireflies: 0.8, clouds: 0.55, sunGlow: 0.8,
    },
    night: {
      label: 'Night',
      sunElevation: 38, sunAzimuth: 140,                        // moon
      sunColor: 0x9db4ff, sunIntensity: 0.55,
      hemiSky: 0x25305e, hemiGround: 0x141020, hemiIntensity: 0.42,
      skyTop: 0x060a1c, skyMid: 0x101a3c, skyHorizon: 0x23305c,
      fogColor: 0x0d1430, fogDensity: 0.0042,
      ambient: 0.22, exposure: 1.15, stars: 1.0,
      windowGlow: 1.25, waterTint: 0x26345e, fogAmount: 0.85,
      motes: 0.0, fireflies: 1.0, clouds: 0.3, sunGlow: 0.5,
    },
  },

  // Order of the time buttons in the menu. 'golden' is the reference "golden hour".
  timeOrder: ['dawn', 'day', 'golden', 'dusk', 'night'],

  // ---- CAMERA / CONTROLS ---------------------------------------------------
  camera: {
    walkSpeed: 4.2,            // metres per second walking
    walkAccel: 18,             // how quickly she gets up to speed
    lookSensitivity: 0.0024,   // mouse look in walk mode
    cameraDistance: 2.9,       // camera sits this far behind her
    cameraHeight: 2.15,        // camera height above her feet
    cameraLateral: 0.85,       // over-the-shoulder offset
    minPitch: -0.22, maxPitch: 0.95,  // look down / up limits (radians)
    relax: {
      orbitRadius: 34,         // how far the relax camera sits from its focus
      orbitHeight: 11,
      orbitSpeed: 0.045,       // slow drift, radians per second
      orbitCenter: [4, 2, 0],  // looks at the farmhouse and the river beyond
      minRadius: 10, maxRadius: 70,
      zoomSpeed: 0.0015, dragRotateSpeed: 0.005,
    },
  },

  // ---- WORLD LAYOUT (metres) ----------------------------------------------
  // East is +X (river), West is -X (sunflowers), North is -Z (horse paddock).
  world: {
    terrainWidth: 520, terrainDepth: 440, terrainSegments: 150,
    // River centre line: x = riverX + riverBend * sin(z * riverFreq)
    riverX: 104, riverBend: 16, riverFreq: 0.014, riverHalfWidth: 17,
    waterLevel: -1.55,
    riverFlowSpeed: 0.55,      // how fast the river texture drifts
    phaseSpeed: 1.0,           // global animation speed (animals, swings, leaves)
    sunflowerHeading: [0.75, 0.12, 0.62], // where flowers look (mostly east/up, toward morning sun)
  },

  // Layout of things. Tweaked by hand, easy to nudge.
  layout: {
    house: [0, 0, 0],                    // x, z, rotationY (front door faces +X, the river)
    shed: [12, 20, 0.15],
    woodpile: [18.6, 16.5, 0.15],
    chookPen: [27, -8, 0],
    veggieGarden: [15, -15, 0],
    jetty: [83, 6, 0.1],
    porchStart: [7.2, 2.4],              // where the character starts
    paddock: { minX: -34, maxX: 44, minZ: -118, maxZ: -42 },
    sunflowerField: { minX: -128, maxX: -42, minZ: -62, maxZ: 66 },
    hillRing: { radius: 250, count: 22, height: 30 },
  },

  // ---- CHARACTER -----------------------------------------------------------
  character: {
    scale: 1.0,
    hair: { strands: 46, length: 0.78, wave: 0.055, flow: 1.4 }, // flow = sway speed
    outfit: {
      hoodie: 0xf4f1ea, jeans: 0x4a5a78, boots: 0x6b4a2e,
      skin: 0xe6b08c, hairRoot: 0x5b2fb8, hairMid: 0x3f6fe0, hairTip: 0x59d4ff,
      eye: 0x2fb8a6,
    },
  },

  // ---- ANIMALS -------------------------------------------------------------
  animals: {
    horses: [
      { name: 'Chestnut', color: 0x9a4f26, mane: 0x2e1a10, path: 'paddockA', speed: 1.1 },
      { name: 'Grey', color: 0xbfc2c6, mane: 0x6d7178, path: 'paddockB', speed: 0.9 },
    ],
    kelpies: [
      { name: 'Kelp', color: 0x1c1a1c, tan: 0xb07a3a, speed: 5.2, radius: 7.5, center: [2, 12] },
      { name: 'Bluey', color: 0x3a3a40, tan: 0xc08a48, speed: 5.0, radius: 6.2, center: [2, 12] },
    ],
    goats: 3,
    chooks: 5,
    chookPenHalf: 3.2,
  },

  // ---- GRAPHICS DETAIL (scaled by the Picture quality menu) ----------------
  graphics: {
    grass: { low: 650, medium: 1700, high: 3400 },       // grass tufts in the yard
    dust: { low: 0, medium: 110, high: 190 },            // golden-hour dust motes
    fireflies: { low: 0, medium: 40, high: 70 },         // night fireflies
    birds: 7,                                            // birds circling high
  },

  // ---- AUDIO ---------------------------------------------------------------
  audio: {
    padVolume: 0.11, waterVolume: 0.10, windVolume: 0.05, birdVolume: 0.05, cricketVolume: 0.04,
    chordProgression: [
      [146.83, 220.0, 277.18, 329.63],   // D major-ish, warm
      [123.47, 185.0, 246.94, 293.66],   // B minor-ish
      [98.0, 146.83, 196.0, 246.94],     // G major-ish
      [110.0, 164.81, 220.0, 277.18],    // A major-ish
    ],
    chordSeconds: 9,
  },
};

// Time keys shown in the menu; the day cycle blends between neighbours.
export const TIME_BLEND_ORDER = ['dawn', 'day', 'golden', 'dusk', 'night'];

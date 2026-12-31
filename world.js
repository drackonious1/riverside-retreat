// Land, sky, lights, river and red dirt paths.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG } from './config.js';
import { clamp, lerp, smoothstep, noise2, colorLerp, makeRng } from './util.js';

const W = CONFIG.world;

// The river bends down the eastern side of the farm.
export function riverCenterX(z) {
  return W.riverX + W.riverBend * Math.sin(z * W.riverFreq);
}

// Height of the ground at any point (metres). Used by the terrain mesh,
// the character, the animals, paths and buildings.
export function groundHeight(x, z) {
  // Gentle rolling outback ground
  let h =
    0.35 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) +
    0.22 * Math.sin(x * 0.11 + z * 0.07) +
    0.12 * Math.sin(z * 0.15 - x * 0.05);

  // Distant ground rises toward the hills
  const r = Math.hypot(x * 0.85, z);
  const far = smoothstep(160, 270, r);
  h += far * (7 + 5 * Math.sin(x * 0.021 + z * 0.026));

  // Flat yard around the house and sheds
  const yard = 1 - smoothstep(26, 52, Math.hypot(x - 6, z - 4));
  h = lerp(h, 0.14 + 0.04 * Math.sin(x * 0.25) * Math.cos(z * 0.22), yard * 0.94);

  // Slightly flatter paddock and sunflower field
  const P = CONFIG.layout.paddock;
  const inPaddock = boxMask(x, z, P.minX, P.maxX, P.minZ, P.maxZ, 8);
  h = lerp(h, 0.35 + 0.25 * Math.sin(x * 0.06) * Math.cos(z * 0.05), inPaddock * 0.75);
  const F = CONFIG.layout.sunflowerField;
  const inField = boxMask(x, z, F.minX, F.maxX, F.minZ, F.maxZ, 10);
  h = lerp(h, 0.25 + 0.12 * Math.sin(x * 0.07 + z * 0.05), inField * 0.85);

  // River channel carved along the east
  const d = Math.abs(x - riverCenterX(z));
  const hw = W.riverHalfWidth;
  const depth = 4.7 * smoothstep(hw + 7, hw * 0.25, d);
  h -= depth;
  return h;
}

function boxMask(x, z, minX, maxX, minZ, maxZ, feather) {
  const dx = Math.min(x - minX, maxX - x);
  const dz = Math.min(z - minZ, maxZ - z);
  return smoothstep(-feather, feather * 0.4, Math.min(dx, dz));
}

// ---------------------------------------------------------------------------
export function createWorld(scene) {
  const rng = makeRng(20260714);

  // ---------------- Sky dome ----------------
  const skyUniforms = {
    uTop: { value: new THREE.Color(0x5a78b8) },
    uMid: { value: new THREE.Color(0xf3a86e) },
    uHorizon: { value: new THREE.Color(0xffd28a) },
    uSunColor: { value: new THREE.Color(0xffb056) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.2, 0.3) },
    uGlow: { value: 1.0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(720, 40, 24),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uTop, uMid, uHorizon, uSunColor, uSunDir;
        uniform float uGlow;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.20, h));
          col = mix(col, uTop, smoothstep(0.16, 0.72, h));
          if (h < 0.0) col = mix(uHorizon, uHorizon * 0.55, clamp(-h * 4.0, 0.0, 1.0));
          float s = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(s, 420.0) * 3.0 + pow(s, 16.0) * 0.42 + pow(s, 3.0) * 0.10) * uGlow;
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // ---------------- Stars ----------------
  const starCount = 1100;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const y = 0.04 + rng() * 0.96;
    const r = Math.sqrt(1 - y * y);
    starPos[i * 3] = Math.cos(theta) * r * 680;
    starPos[i * 3 + 1] = y * 680;
    starPos[i * 3 + 2] = Math.sin(theta) * r * 680;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfdf6e8, size: 1.9, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  // ---------------- Fog ----------------
  scene.fog = new THREE.FogExp2(0xf0b57c, 0.0026);

  // ---------------- Lights ----------------
  const sun = new THREE.DirectionalLight(0xffb056, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -85; sun.shadow.camera.right = 85;
  sun.shadow.camera.top = 85; sun.shadow.camera.bottom = -85;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 520;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.target.position.set(0, 0, -12);
  scene.add(sun); scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(0xffd7a8, 0x7a4630, 0.62);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambient);

  // ---------------- Terrain ----------------
  const seg = W.terrainSegments;
  const segZ = Math.round(seg * W.terrainDepth / W.terrainWidth);
  const geo = new THREE.PlaneGeometry(W.terrainWidth, W.terrainDepth, seg, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cDirt = new THREE.Color(0xa95e3d);
  const cDry = new THREE.Color(0xa9995c);
  const cGreen = new THREE.Color(0x6f8a4a);
  const cSand = new THREE.Color(0xe2c890);
  const cBed = new THREE.Color(0x6d5a42);
  const cField = new THREE.Color(0x8f5a3a);
  const tmp = new THREE.Color();
  const cPaddock = new THREE.Color(0xb3a463);
  const P = CONFIG.layout.paddock, F = CONFIG.layout.sunflowerField, hw = W.riverHalfWidth;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = groundHeight(x, z);
    pos.setY(i, y);

    // Base ground: red dirt with patches of dry and green grass
    const n1 = noise2(x * 0.045, z * 0.045);
    const n2 = noise2(x * 0.13 + 40, z * 0.13 - 12);
    tmp.copy(cDirt).lerp(cDry, clamp((n1 - 0.42) * 1.6, 0, 1) * 0.85);
    tmp.lerp(cGreen, clamp((n2 - 0.58) * 2.2, 0, 1) * 0.6);

    // Greener yard near the house and sheds
    const yard = 1 - smoothstep(18, 48, Math.hypot(x - 8, z - 3));
    tmp.lerp(cGreen, yard * 0.5);

    // Paddock: dry golden grass
    tmp.lerp(cPaddock, boxMask(x, z, P.minX, P.maxX, P.minZ, P.maxZ, 6) * 0.7);
    // Sunflower field: tilled reddish soil
    tmp.lerp(cField, boxMask(x, z, F.minX, F.maxX, F.minZ, F.maxZ, 6) * 0.75);

    // River bank sand, then dark river bed
    const d = Math.abs(x - riverCenterX(z));
    const sand = smoothstep(hw + 10, hw * 0.85, d);
    tmp.lerp(cSand, sand * 0.95);
    if (y < W.waterLevel + 0.15) tmp.lerp(cBed, clamp((W.waterLevel + 0.15 - y) * 0.9, 0, 1));

    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1.0, metalness: 0.0 }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // ---------------- River water ----------------
  const waterUniforms = {
    uTime: { value: 0 },
    uFlow: { value: W.riverFlowSpeed },
    uRiverX: { value: W.riverX }, uBend: { value: W.riverBend }, uFreq: { value: W.riverFreq }, uHalfW: { value: hw },
    uShallow: { value: new THREE.Color(0x8fb6b8) },
    uDeep: { value: new THREE.Color(0x3d7288) },
    uSky: { value: new THREE.Color(0xf3a86e) },
    uSunColor: { value: new THREE.Color(0xffb056) },
    uSparkle: { value: 0.8 },
  };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(120, W.terrainDepth - 10, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: waterUniforms, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */`
        uniform float uTime, uFlow, uRiverX, uBend, uFreq, uHalfW, uSparkle;
        uniform vec3 uShallow, uDeep, uSky, uSunColor;
        varying vec3 vWorld;
        void main() {
          float cx = uRiverX + uBend * sin(vWorld.z * uFreq);
          float dist = abs(vWorld.x - cx);
          float t = clamp((uHalfW + 4.0 - dist) / (uHalfW * 1.05), 0.0, 1.0);
          vec2 p = vec2(vWorld.x * 0.8, vWorld.z - uTime * uFlow * 4.0);
          float n = sin(p.x * 0.55 + sin(p.y * 0.28) * 1.6) * 0.5
                  + sin(p.y * 0.85 + p.x * 0.22 + 1.3) * 0.28
                  + sin((p.x + p.y) * 1.6) * 0.12
                  + sin(p.y * 0.12 - uTime * 0.4) * 0.25;
          vec3 col = mix(uShallow, uDeep, smoothstep(0.08, 0.62, t));
          col = mix(col, uSky, 0.34 + 0.14 * n);
          float sparkle = pow(max(0.0, n * 0.5 + 0.5), 7.0);
          col += uSunColor * sparkle * uSparkle * 0.42;
          float glint = pow(max(0.0, sin(p.x * 1.1 + p.y * 0.45) * sin(p.y * 0.27 - uTime * uFlow * 0.8)), 18.0);
          col += uSunColor * glint * 0.25 * uSparkle;
          float alpha = smoothstep(0.0, 0.16, t) * 0.94 + 0.06;
          gl_FragColor = vec4(col, alpha);
        }`,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(W.riverX + 4, W.waterLevel, 0);
  water.renderOrder = 1;
  scene.add(water);

  // ---------------- Distant hills ----------------
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x9a6a70, roughness: 1, flatShading: true });
  const hills = new THREE.Group();
  const H = CONFIG.layout.hillRing;
  const domeGeo = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < H.count; i++) {
    const ang = (i / H.count) * Math.PI * 2 + 0.12;
    // Leave the eastern river gap lower so the horizon feels wide and open.
    const deg = ((ang * 180 / Math.PI) % 360);
    const nearEast = deg < 26 || deg > 350;
    const rad = H.radius + (rng() - 0.5) * 60;
    const h = (nearEast ? 11 : 22) + rng() * 24;
    const w = (nearEast ? 65 : 75) + rng() * 65;
    const hill = new THREE.Mesh(domeGeo, hillMat);
    hill.position.set(Math.cos(ang) * rad, -5 - h * 0.12, Math.sin(ang) * rad);
    hill.scale.set(w, h, w * (0.55 + rng() * 0.35));
    hill.rotation.y = ang + Math.PI / 2 + (rng() - 0.5) * 0.5;
    hills.add(hill);
    // a softer second ridge line behind
    if (i % 2 === 0) {
      const h2 = h * 0.85 + rng() * 12;
      const hill2 = new THREE.Mesh(domeGeo, hillMat);
      hill2.position.set(Math.cos(ang + 0.08) * (rad + 85), -5 - h2 * 0.1, Math.sin(ang + 0.08) * (rad + 85));
      hill2.scale.set(w * 1.25, h2, w * 0.7);
      hill2.rotation.y = ang + Math.PI / 2 + (rng() - 0.5) * 0.4;
      hills.add(hill2);
    }
  }
  scene.add(hills);

  // ---------------- Red dirt paths ----------------
  const pathDefs = [
    // House front door to the river and jetty
    { pts: [[8.4, 2.6], [14, 3.4], [22, 4.2], [34, 5.2], [48, 4.6], [62, 6.2], [76, 6.6], [88, 6.4]], w: 2.2 },
    // North to the paddock gate
    { pts: [[0.5, -8.5], [-2, -18], [3, -28], [10, -38], [12, -44]], w: 1.9 },
    // South to the shed
    { pts: [[6.5, 9.0], [7.5, 14], [10.2, 17.4], [13.5, 19.4]], w: 1.7 },
    // Branch to the veggie garden and chook pen
    { pts: [[22, 4.2], [19, -2], [16, -7], [15, -11.5]], w: 1.4 },
    { pts: [[19, -2], [23, -5], [27, -8]], w: 1.3 },
    // West winding path through the sunflowers
    { pts: [[-6.5, 0.4], [-12, 2.5], [-20, 6], [-28, 2], [-36, 5], [-44, 4], [-52, 8], [-60, 4], [-68, 10], [-76, 5], [-84, 12], [-92, 6], [-100, 11], [-110, 4], [-120, 9], [-128, 6]], w: 2.4 },
    // A short loop back along the paddock fence
    { pts: [[-44, 4], [-42, -10], [-36, -24], [-26, -34], [10, -38]], w: 1.5 },
  ];
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xb25c36, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pathGroup = new THREE.Group();
  const pathSamples = [];
  for (const def of pathDefs) {
    const curve = new THREE.CatmullRomCurve3(def.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const len = curve.getLength();
    { // record centre line points so sunflowers and trees can keep off the paths
      const n = Math.ceil(len / 1.5);
      const pts = [];
      for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n); pts.push([p.x, p.z]); }
      pathSamples.push({ pts, half: def.w * 0.5 });
    }
    const steps = Math.max(8, Math.ceil(len / 1.6));
    const positions = [], indices = [], uvs = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x;
      const half = def.w * 0.5 * (0.85 + 0.15 * Math.sin(i * 1.7));
      for (const s of [-1, 1]) {
        const px = p.x + nx * half * s, pz = p.z + nz * half * s;
        positions.push(px, groundHeight(px, pz) + 0.07, pz);
        uvs.push(s * 0.5 + 0.5, t * len * 0.3);
      }
      if (i < steps) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, pathMat);
    m.receiveShadow = true;
    pathGroup.add(m);
  }
  scene.add(pathGroup);

  // ---------------- Environment application ----------------
  const sunDir = new THREE.Vector3();
  const cTmp = new THREE.Color();
  function applyEnvironment(env) {
    // Sun / moon direction from elevation + azimuth (azimuth 90 = east = +X)
    const el = THREE.MathUtils.degToRad(env.sunElevation);
    const az = THREE.MathUtils.degToRad(env.sunAzimuth);
    sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 200);
    sun.color.copy(env.sunColor);
    sun.intensity = env.sunIntensity;
    hemi.color.copy(env.hemiSky); hemi.groundColor.copy(env.hemiGround); hemi.intensity = env.hemiIntensity;
    ambient.intensity = env.ambient;
    scene.fog.color.copy(env.fogColor);
    scene.fog.density = env.fogDensity * env.fogAmount;

    skyUniforms.uTop.value.copy(env.skyTop);
    skyUniforms.uMid.value.copy(env.skyMid);
    skyUniforms.uHorizon.value.copy(env.skyHorizon);
    skyUniforms.uSunColor.value.copy(env.sunColor);
    skyUniforms.uSunDir.value.copy(sunDir);
    skyUniforms.uGlow.value = 1.0;

    starMat.opacity = env.stars;

    // Water tint follows the time of day
    waterUniforms.uShallow.value.copy(env.waterTint).lerp(env.skyHorizon, 0.45);
    waterUniforms.uDeep.value.copy(env.waterTint).multiplyScalar(0.8);
    waterUniforms.uSky.value.copy(env.skyMid);
    waterUniforms.uSunColor.value.copy(env.sunColor);
    waterUniforms.uSparkle.value = lerp(0.35, 1.0, clamp(env.sunIntensity / 2.4, 0, 1));

    // Hills sit between the haze and the sky colour
    colorLerp(env.fogColor, env.skyTop, 0.35, cTmp).multiplyScalar(0.82);
    hillMat.color.copy(cTmp);
  }

  function update(elapsed, dt) {
    waterUniforms.uTime.value = elapsed;
  }

  return { applyEnvironment, update, sun, hemi, ambient, skyUniforms, waterUniforms, terrain, hills, sunDir, pathSamples };
}

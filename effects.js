// Atmosphere extras: warm sun halo, drifting dust motes in the golden light,
// fireflies after dark and a few birds circling high. All light on a phone.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG } from './config.js';
import { glowTexture } from './textures.js';
import { makeRng } from './util.js';

const G = CONFIG.graphics;

export function createEffects(scene) {
  const glow = glowTexture();
  const rng = makeRng(9001);

  // ---------------- Sun / moon halo (soft bloom-like glow) ----------------
  const haloMat = new THREE.SpriteMaterial({
    map: glow, color: 0xffc47a, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(150);
  halo.renderOrder = -5;
  scene.add(halo);

  // ---------------- Dust motes (follow the camera) ----------------
  const maxDust = Math.max(G.dust.low, G.dust.medium, G.dust.high);
  const dustPos = new Float32Array(maxDust * 3);
  for (let i = 0; i < maxDust; i++) {
    dustPos[i * 3] = (rng() - 0.5) * 30;
    dustPos[i * 3 + 1] = 0.25 + rng() * 4.2;
    dustPos[i * 3 + 2] = (rng() - 0.5) * 30;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glow, color: 0xffe0a8, size: 0.11, sizeAttenuation: true,
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // ---------------- Fireflies (follow the camera, after dark) ----------------
  const maxFlies = Math.max(G.fireflies.low, G.fireflies.medium, G.fireflies.high);
  const flyPos = new Float32Array(maxFlies * 3);
  for (let i = 0; i < maxFlies; i++) {
    flyPos[i * 3] = (rng() - 0.5) * 44;
    flyPos[i * 3 + 1] = 0.4 + rng() * 2.6;
    flyPos[i * 3 + 2] = (rng() - 0.5) * 44;
  }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flyMat = new THREE.PointsMaterial({
    map: glow, color: 0xd6ff8a, size: 0.22, sizeAttenuation: true,
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const flies = new THREE.Points(flyGeo, flyMat);
  flies.frustumCulled = false;
  scene.add(flies);

  // ---------------- Birds: simple dark V shapes circling high ----------------
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2c2622, side: THREE.DoubleSide, fog: true });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.62, 0, 0.16, 0.2, 0, -0.16], 3));
  wingGeo.computeVertexNormals();
  const birds = [];
  const flockA = { cx: 26, cy: 30, cz: -8, r: 34, speed: 0.11 };
  const flockB = { cx: -34, cy: 24, cz: 24, r: 24, speed: -0.14 };
  for (let i = 0; i < G.birds; i++) {
    const g = new THREE.Group();
    const left = new THREE.Mesh(wingGeo, birdMat);
    const right = new THREE.Mesh(wingGeo, birdMat);
    right.scale.x = -1;
    g.add(left, right);
    const s = 0.9 + rng() * 0.5;
    g.scale.setScalar(s);
    scene.add(g);
    const flock = i < Math.ceil(G.birds * 0.6) ? flockA : flockB;
    birds.push({
      g, left, right, flock,
      theta: rng() * Math.PI * 2,
      offset: (rng() - 0.5) * 9,
      dr: (rng() - 0.5) * 6,
      dy: (rng() - 0.5) * 4,
      phase: rng() * 6,
      flap: 4.2 + rng() * 1.8,
    });
  }

  let quality = 'high';
  function setQuality(q) {
    quality = q;
    const dustN = G.dust[q] ?? G.dust.high;
    const flyN = G.fireflies[q] ?? G.fireflies.high;
    dustGeo.setDrawRange(0, dustN);
    flyGeo.setDrawRange(0, flyN);
    dust.visible = dustN > 0;
    flies.visible = flyN > 0 && q !== 'low';
    for (const b of birds) b.g.visible = q !== 'low';
  }

  const sunDir = new THREE.Vector3();
  function update(elapsed, dt, env, camera) {
    const el = THREE.MathUtils.degToRad(env.sunElevation), az = THREE.MathUtils.degToRad(env.sunAzimuth);
    sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
    // Halo sits far away in the sun (or moon) direction, from the camera.
    halo.position.copy(camera.position).addScaledVector(sunDir, 620);
    const night = env.stars > 0.6;
    haloMat.color.copy(env.sunColor);
    haloMat.opacity = (env.sunGlow ?? 0.8) * (night ? 0.4 : 0.8);
    if (halo.scale.x !== 0) halo.scale.setScalar(night ? 90 : 120 + 50 * (env.sunGlow ?? 0.8));

    // Dust drifts around the player.
    dust.position.set(camera.position.x, 0, camera.position.z);
    dust.rotation.y = elapsed * 0.018;
    dust.position.y = Math.sin(elapsed * 0.3) * 0.25;
    dustMat.opacity = (env.motes ?? 0) * 0.6;
    dustMat.size = 0.10 + 0.03 * Math.sin(elapsed * 0.7);
    if (dust.visible) dust.rotation.y = elapsed * 0.018;

    // Fireflies blink on and off after dark.
    flies.position.set(camera.position.x, 0, camera.position.z);
    flies.rotation.y = -elapsed * 0.025;
    const flick = 0.62 + 0.38 * Math.sin(elapsed * 2.1) * Math.sin(elapsed * 0.7 + 1.3);
    flyMat.opacity = (env.fireflies ?? 0) * 0.85 * flick;

    // Birds
    for (const b of birds) {
      const f = b.flock;
      b.theta += f.speed * dt * (0.9 + 0.15 * Math.sin(elapsed * 0.2 + b.phase));
      const r = f.r + b.dr;
      const x = f.cx + Math.cos(b.theta) * r;
      const z = f.cz + Math.sin(b.theta) * r + b.offset;
      const y = f.cy + b.dy + Math.sin(elapsed * 0.4 + b.phase) * 1.2;
      b.g.position.set(x, y, z);
      b.g.rotation.y = -b.theta + (f.speed > 0 ? 0 : Math.PI);
      const flap = Math.sin(elapsed * b.flap + b.phase) * 0.55;
      b.left.rotation.z = flap;
      b.right.rotation.z = -flap;
    }
  }

  return { update, setQuality, halo, dust, flies };
}

// Horses, kelpies, goats and chooks. All roam gently, with no pressure on anyone.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG } from './config.js';
import { makeRng, stdMat } from './util.js';
import { groundHeight } from './world.js';

const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

function makeHorse(color, maneColor) {
  const g = new THREE.Group();
  const coat = stdMat(color, { roughness: 0.85 });
  const mane = stdMat(maneColor, { roughness: 1 });
  const hoof = stdMat(0x2a2220, { roughness: 1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 6, 12), coat);
  body.rotation.x = Math.PI / 2; body.position.y = 1.12; body.castShadow = true;
  body.scale.set(1, 1, 0.9);
  g.add(body);
  // chest and rump fill
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.43, 12, 10), coat); rump.position.set(0, 1.12, -0.52); rump.castShadow = true; g.add(rump);
  // neck
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.65, 5, 10), coat);
  neck.position.set(0, 1.62, 0.62); neck.rotation.x = 0.72; neck.castShadow = true; g.add(neck);
  // head
  const head = new THREE.Group(); head.position.set(0, 2.12, 1.02); g.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.62), coat); skull.position.z = 0.1; skull.castShadow = true; head.add(skull);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.26), coat); muzzle.position.set(0, -0.05, 0.46); head.add(muzzle);
  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.3), stdMat(0xf0e9dd)); blaze.position.set(0, 0.13, 0.3); head.add(blaze);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 5), coat); ear.position.set(s * 0.11, 0.24, -0.06); ear.rotation.z = -s * 0.18; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 7, 6), stdMat(0x151010)); eye.position.set(s * 0.135, 0.06, 0.26); head.add(eye);
  }
  // mane along the neck
  for (let i = 0; i < 5; i++) {
    const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.16), mane);
    tuft.position.set(0, 1.36 + i * 0.17, 0.36 + i * 0.13); tuft.rotation.x = 0.6; tuft.castShadow = true; g.add(tuft);
  }
  const forelock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.2), mane); forelock.position.set(0, 0.2, 0.05); head.add(forelock);
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 1.32, -0.9); g.add(tail);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.85, 6), mane);
  tailMesh.position.y = -0.4; tailMesh.castShadow = true; tail.add(tailMesh);
  // legs
  const legs = [];
  for (const [lx, lz] of [[-0.22, 0.5], [0.22, 0.5], [-0.22, -0.52], [0.22, -0.52]]) {
    const leg = new THREE.Group(); leg.position.set(lx, 0.98, lz); g.add(leg);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.06, 0.98, 7), coat); upper.position.y = -0.49; upper.castShadow = true; leg.add(upper);
    const hooff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 7), hoof); hooff.position.y = -0.97; leg.add(hooff);
    legs.push(leg);
  }
  g.userData = { legs, tail, head, neck };
  return g;
}

function makeKelpie(color, tanColor) {
  const g = new THREE.Group();
  const coat = stdMat(color, { roughness: 0.9 });
  const tan = stdMat(tanColor, { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.36, 5, 10), coat);
  body.rotation.x = Math.PI / 2; body.position.y = 0.36; body.castShadow = true; g.add(body);
  // tan chest and socks like a real kelpie
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 7), tan); chest.position.set(0, 0.34, 0.19); chest.scale.set(0.9, 1.1, 0.7); g.add(chest);
  // neck + head
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 4, 8), coat); neck.position.set(0, 0.5, 0.24); neck.rotation.x = 0.6; g.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.32); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), coat); skull.scale.set(1, 0.95, 1.1); skull.castShadow = true; head.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.16), coat); snout.position.set(0, -0.025, 0.13); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), stdMat(0x141212)); nose.position.set(0, -0.015, 0.215); head.add(nose);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 5), coat); ear.position.set(s * 0.07, 0.105, -0.02); ear.rotation.z = -s * 0.25; ear.castShadow = true; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), stdMat(0x120f0f)); eye.position.set(s * 0.06, 0.025, 0.085); head.add(eye);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), tan); brow.position.set(s * 0.055, 0.052, 0.075); brow.scale.set(1, 0.5, 0.6); head.add(brow);
  }
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 0.42, -0.3); g.add(tail);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 6), coat); tailMesh.rotation.x = -2.0; tailMesh.position.set(0, 0.05, -0.13); tailMesh.castShadow = true; tail.add(tailMesh);
  // legs
  const legs = [];
  for (const [lx, lz] of [[-0.075, 0.18], [0.075, 0.18], [-0.075, -0.18], [0.075, -0.18]]) {
    const leg = new THREE.Group(); leg.position.set(lx, 0.29, lz); g.add(leg);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.29, 6), coat); limb.position.y = -0.145; limb.castShadow = true; leg.add(limb);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.09, 6), tan); sock.position.y = -0.26; leg.add(sock);
    legs.push(leg);
  }
  g.userData = { legs, tail, head };
  return g;
}

function makeGoat(color, seed) {
  const g = new THREE.Group();
  const rng = makeRng(seed * 31 + 5);
  const coat = stdMat(color, { roughness: 1, flatShading: true });
  const dark = stdMat(0x5a524a, { roughness: 1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.5, 5, 9), coat);
  body.rotation.x = Math.PI / 2; body.position.y = 0.55; body.castShadow = true; body.scale.set(1, 1, 0.92); g.add(body);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.2, 4, 8), coat); neck.position.set(0, 0.78, 0.3); neck.rotation.x = 0.55; g.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.97, 0.44); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.1, 9, 7), coat); skull.scale.set(1.05, 0.95, 1.15); skull.castShadow = true; head.add(skull);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 7, 6), coat); nose.position.set(0, -0.045, 0.12); nose.scale.set(1.15, 0.8, 0.9); head.add(nose);
  // horns and floppy ears
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 6), dark);
    horn.position.set(s * 0.055, 0.16, -0.01); horn.rotation.z = -s * 0.5; horn.rotation.x = -0.35; head.add(horn);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), coat);
    ear.scale.set(1.2, 0.35, 0.7); ear.position.set(s * 0.12, 0.03, -0.02); ear.rotation.z = -s * 0.4; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), stdMat(0x151212)); eye.position.set(s * 0.062, 0.025, 0.082); head.add(eye);
  }
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), stdMat(0xd8d0c0)); beard.position.set(0, -0.14, 0.1); beard.rotation.x = Math.PI; head.add(beard);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), coat); tail.position.set(0, 0.66, -0.4); tail.rotation.x = -2.2; g.add(tail);
  const legs = [];
  for (const [lx, lz] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.22], [0.1, -0.22]]) {
    const leg = new THREE.Group(); leg.position.set(lx, 0.46, lz); g.add(leg);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.45, 6), coat); limb.position.y = -0.225; limb.castShadow = true; leg.add(limb);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.06, 6), dark); hoof.position.y = -0.45; leg.add(hoof);
    legs.push(leg);
  }
  g.userData = { legs, head, rng };
  return g;
}

function makeChook(color, seed) {
  const g = new THREE.Group();
  const rng = makeRng(seed * 17 + 1);
  const coat = stdMat(color, { roughness: 0.95 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 9, 7), coat);
  body.scale.set(1, 0.95, 1.35); body.position.y = 0.26; body.castShadow = true; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.38, 0.13); g.add(head);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), coat); head.add(h);
  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), stdMat(0xd8352a)); comb.scale.set(0.6, 1, 1.3); comb.position.set(0, 0.065, 0); head.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 5), stdMat(0xe2a23a)); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.005, 0.075); head.add(beak);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.017, 5, 5), stdMat(0xd8352a)); wattle.position.set(0, -0.05, 0.045); head.add(wattle);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 5, 5), stdMat(0x141010)); eye.position.set(s * 0.045, 0.01, 0.04); head.add(eye);
  }
  // tail feathers
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 5), coat);
    f.position.set((i - 1) * 0.03, 0.36 + i * 0.01, -0.17); f.rotation.x = -2.5; g.add(f);
  }
  // legs
  const legs = new THREE.Group(); g.add(legs);
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 5), stdMat(0xd9a23a));
    l.position.set(s * 0.045, 0.115, 0); legs.add(l);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.09), stdMat(0xd9a23a)); foot.position.set(s * 0.045, 0.04, 0.02); g.add(foot);
  }
  g.userData = { head, legs, rng };
  return g;
}

// ---------------------------------------------------------------------------
export function createAnimals(scene) {
  const rng = makeRng(808);
  const A = CONFIG.animals;
  const P = CONFIG.layout.paddock;
  const list = { horses: [], kelpies: [], goats: [], chooks: [] };

  // ----- Horses (chestnut and grey) in the north paddock -----
  const horseTracks = [
    { cx: (P.minX + 8), cz: -82, rx: 18, rz: 15, dir: 1 },
    { cx: (P.maxX - 14), cz: -84, rx: 14, rz: 12, dir: -1 },
  ];
  A.horses.forEach((spec, i) => {
    const mesh = makeHorse(spec.color, spec.mane);
    scene.add(mesh);
    list.horses.push({ mesh, spec, track: horseTracks[i % horseTracks.length], theta: i * 2.2 + 0.6, yaw: 0, legPhase: 0 });
  });

  // ----- Kelpies chasing each other around the yard -----
  A.kelpies.forEach((spec, i) => {
    const mesh = makeKelpie(spec.color, spec.tan);
    scene.add(mesh);
    list.kelpies.push({ mesh, spec, theta: i * Math.PI, yaw: 0, legPhase: 0 });
  });

  // ----- Goats roaming near the shed -----
  const goatCols = [0xe9e2d2, 0x9c8470, 0xcfc4b0];
  for (let i = 0; i < A.goats; i++) {
    const mesh = makeGoat(goatCols[i % goatCols.length], i + 1);
    scene.add(mesh);
    const spawn = { x: 6 + rng() * 8, z: 10 + rng() * 8 };
    list.goats.push({ mesh, x: spawn.x, z: spawn.z, tx: spawn.x, tz: spawn.z, yaw: rng() * 6, wait: rng() * 3, legPhase: 0, moving: 0 });
  }

  // ----- Chooks in the pen near the veggie garden -----
  const chookCols = [0xf2ece0, 0x9c5a32, 0x3a302c, 0xe6d3b0, 0xb06a3a];
  const [penX, , penZ] = CONFIG.layout.chookPen;
  const half = A.chookPenHalf - 0.9;
  for (let i = 0; i < A.chooks; i++) {
    const mesh = makeChook(chookCols[i % chookCols.length], i + 1);
    scene.add(mesh);
    const x = penX + (rng() - 0.5) * half * 1.4, z = penZ + (rng() - 0.5) * half * 1.4;
    list.chooks.push({ mesh, x, z, tx: x, tz: z, yaw: rng() * 6, wait: rng() * 2, peck: rng() * 10, half });
  }

  function pickGoatTarget(g) {
    const cx = 10, cz = 15;
    for (let tries = 0; tries < 8; tries++) {
      const a = rng() * Math.PI * 2, r = 2 + rng() * 10;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      // keep clear of the shed footprint and the house deck
      if (Math.abs(x - 12) < 4.2 && Math.abs(z - 20) < 3.6) continue;
      if (x > -9 && x < 9 && z > -8 && z < 8) continue;
      g.tx = x; g.tz = z; return;
    }
  }

  function update(dt, elapsed) {
    const sp = CONFIG.world.phaseSpeed;

    // ---- Horses ----
    for (const h of list.horses) {
      const tr = h.track;
      // slow grazing pauses
      const graze = Math.sin(elapsed * 0.11 + h.theta) > 0.55 ? 0.0 : 1.0;
      const speed = h.spec.speed * sp * graze;
      const r = (tr.rx + tr.rz) / 2;
      h.theta += (speed / r) * tr.dir * dt;
      const x = tr.cx + Math.cos(h.theta) * tr.rx;
      const z = tr.cz + Math.sin(h.theta) * tr.rz;
      const dx = -Math.sin(h.theta) * tr.rx * tr.dir, dz = Math.cos(h.theta) * tr.rz * tr.dir;
      h.yaw = lerpAngle(h.yaw, Math.atan2(dx, dz), Math.min(1, dt * 2.2));
      h.mesh.position.set(x, groundHeight(x, z), z);
      h.mesh.rotation.y = h.yaw;
      h.legPhase += dt * speed * 2.4;
      const sw = Math.sin(h.legPhase) * 0.4 * (graze ? 1 : 0.1);
      const u = h.mesh.userData;
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.tail.rotation.x = Math.sin(elapsed * 1.3 + h.theta) * 0.2;
      u.tail.rotation.z = Math.sin(elapsed * 0.9) * 0.25;
      u.head.rotation.x = graze ? 0.55 + Math.sin(elapsed * 0.8) * 0.08 : Math.sin(elapsed * 0.6 + h.theta) * 0.06;
    }

    // ---- Kelpies ----
    for (const [i, k] of list.kelpies.entries()) {
      const spec = k.spec;
      const [cx, cz] = spec.center;
      const chase = 0.75 + 0.35 * Math.sin(elapsed * 0.5 + i * 1.7);
      const speed = spec.speed * sp * chase;
      k.theta += (speed / spec.radius) * dt * (i === 0 ? 1 : 1.04);
      // slightly wobbly rings so they weave around each other
      const wob = Math.sin(k.theta * 2 + i) * 1.1;
      const rx = spec.radius + wob, rz = spec.radius * 0.82 + Math.cos(k.theta * 3 + i) * 0.9;
      const x = cx + Math.cos(k.theta) * rx;
      const z = cz + Math.sin(k.theta) * rz;
      const dx = -Math.sin(k.theta) * rx, dz = Math.cos(k.theta) * rz;
      k.yaw = lerpAngle(k.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
      k.mesh.position.set(x, groundHeight(x, z), z);
      k.mesh.rotation.y = k.yaw;
      k.legPhase += dt * (speed * 3.4 + 4);
      const sw = Math.sin(k.legPhase) * 0.85;
      const u = k.mesh.userData;
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      k.mesh.position.y += Math.abs(Math.sin(k.legPhase)) * 0.05;
      k.mesh.rotation.x = Math.sin(k.legPhase * 0.5) * 0.06;
      u.tail.rotation.y = Math.sin(elapsed * 9 + i) * 0.5;
      u.head.rotation.x = Math.sin(elapsed * 3 + i) * 0.05;
    }

    // ---- Goats ----
    for (const [i, g] of list.goats.entries()) {
      const m = g.mesh;
      if (g.wait > 0) {
        g.wait -= dt;
        g.moving += (0 - g.moving) * Math.min(1, dt * 5);
        if (g.wait <= 0) pickGoatTarget(g);
      } else {
        const dx = g.tx - g.x, dz = g.tz - g.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) { g.wait = 2 + rng() * 5; }
        else {
          const speed = 0.85 * sp;
          const step = Math.min(dist, speed * dt);
          g.x += (dx / dist) * step; g.z += (dz / dist) * step;
          const targetYaw = Math.atan2(dx, dz);
          // face where it is heading, or graze sideways while waiting
          g.yaw = lerpAngle(g.yaw, targetYaw, Math.min(1, dt * 3.2));
          g.moving += (1 - g.moving) * Math.min(1, dt * 5);
          g.legPhase += dt * speed * 5;
        }
      }
      m.position.set(g.x, groundHeight(g.x, g.z), g.z);
      m.rotation.y = g.yaw;
      const u = m.userData;
      const sw = Math.sin(g.legPhase) * 0.45 * g.moving;
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.head.rotation.x = g.wait > 0 ? 0.45 + Math.sin(elapsed * 1.6 + i) * 0.12 : Math.sin(elapsed * 1.1 + i) * 0.06;
      u.head.rotation.y = Math.sin(elapsed * 0.5 + i * 2) * 0.2;
    }

    // ---- Chooks ----
    for (const [i, c] of list.chooks.entries()) {
      const m = c.mesh;
      if (c.wait > 0) {
        c.wait -= dt;
        if (c.wait <= 0) {
          c.tx = penX + (rng() - 0.5) * c.half * 2;
          c.tz = penZ + (rng() - 0.5) * c.half * 2;
        }
      } else {
        const dx = c.tx - c.x, dz = c.tz - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.15) c.wait = 0.8 + rng() * 2.4;
        else {
          const speed = 0.65 * sp;
          const step = Math.min(dist, speed * dt);
          c.x += (dx / dist) * step; c.z += (dz / dist) * step;
          c.yaw = lerpAngle(c.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
          m.position.x += 0; // keep
          c.legsPhase = (c.legsPhase || 0) + dt * 9;
        }
      }
      const walking = c.wait <= 0;
      m.position.set(c.x, groundHeight(c.x, c.z), c.z);
      m.rotation.y = c.yaw;
      const u = m.userData;
      // head bobs down to peck when waiting, bobs forward when walking
      const peck = c.wait > 0 ? Math.max(0, Math.sin(elapsed * 5 + i * 2)) * 0.9 : 0;
      u.head.rotation.x = peck + (walking ? Math.sin(elapsed * 10 + i) * 0.18 : 0);
      m.position.y += peck > 0.05 ? -0.02 : 0;
    }
  }

  return { update, list };
}

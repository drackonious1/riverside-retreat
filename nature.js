// Gum trees, sunflowers, fences, river rocks and the rickety wooden jetty.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG } from './config.js';
import { makeRng, stdMat, box, cyl, addWindSway } from './util.js';
import { groundHeight, riverCenterX } from './world.js';
import { barkTexture, rockTexture, petalTexture, centreTexture, plankTexture, corrugatedTexture } from './textures.js';

const W = CONFIG.world;

// ---------------------------------------------------------------------------
//  GUM TREES
// ---------------------------------------------------------------------------
const barkTex = barkTexture();
const gumTrunkMat = stdMat(0xffffff, { map: barkTex, roughness: 0.92 });
const gumTrunkDark = stdMat(0xd9cfc0, { map: barkTex, roughness: 0.94 });
const gumLeafMats = [0x6f8048, 0x7d8c54, 0x5f7442, 0x8a955c].map((c) => stdMat(c, { roughness: 1, flatShading: true }));

export function makeGumTree(rng, scale = 1) {
  const g = new THREE.Group();
  const trunkH = (5.5 + rng() * 3.5) * scale;
  const lean = (rng() - 0.5) * 0.22;
  const trunk = cyl(0.16 * scale, 0.38 * scale, trunkH, rng() > 0.5 ? gumTrunkMat : gumTrunkDark, 7);
  trunk.position.y = trunkH / 2;
  trunk.rotation.z = lean;
  g.add(trunk);

  // A few crooked limbs
  const limbs = 2 + Math.floor(rng() * 2);
  for (let i = 0; i < limbs; i++) {
    const lh = (2.2 + rng() * 1.8) * scale;
    const limb = cyl(0.07 * scale, 0.14 * scale, lh, gumTrunkMat, 6);
    const ang = rng() * Math.PI * 2;
    limb.position.set(Math.cos(ang) * 0.7 * scale, trunkH * (0.72 + rng() * 0.22), Math.sin(ang) * 0.7 * scale);
    limb.rotation.z = Math.cos(ang) * (0.5 + rng() * 0.4);
    limb.rotation.x = Math.sin(ang) * (0.5 + rng() * 0.4);
    g.add(limb);
  }

  // Drooping clumps of olive gum leaves in two tiers so the canopy feels fuller
  const clumps = 8 + Math.floor(rng() * 5);
  for (let i = 0; i < clumps; i++) {
    const a = (i / clumps) * Math.PI * 2 + rng() * 0.6;
    const r = (0.4 + rng() * 1.6) * scale;
    const s = (0.85 + rng() * 0.85) * scale;
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), gumLeafMats[Math.floor(rng() * gumLeafMats.length)]);
    blob.position.set(Math.cos(a) * r, trunkH * (0.84 + rng() * 0.30) - Math.abs(Math.cos(a)) * 0.2 * scale, Math.sin(a) * r);
    blob.scale.set(s * 1.15, s * 0.58, s * 1.15);
    blob.castShadow = true; blob.receiveShadow = false;
    g.add(blob);
  }
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), gumLeafMats[0]);
  crown.position.y = trunkH * 1.08;
  crown.scale.set(1.55 * scale, 0.72 * scale, 1.55 * scale);
  crown.castShadow = true;
  g.add(crown);
  // a lighter sun-touched top clump
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), gumLeafMats[3]);
  top.position.set(0.3 * scale, trunkH * 1.2, -0.2 * scale);
  top.scale.set(1.0 * scale, 0.5 * scale, 1.0 * scale);
  top.castShadow = true;
  g.add(top);
  return g;
}

// ---------------------------------------------------------------------------
//  FENCES (instanced posts + rails)
// ---------------------------------------------------------------------------
class FenceBuilder {
  constructor() { this.segments = []; this.posts = []; }
  line(ax, az, bx, bz, opts = {}) {
    const spacing = opts.spacing || 2.5;
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.posts.push([ax + (bx - ax) * t, az + (bz - az) * t, opts.height || 1.15, opts.postW || 0.11]);
    }
    if (!opts.noRail) {
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        this.segments.push({
          ax: ax + (bx - ax) * t0, az: az + (bz - az) * t0,
          bx: ax + (bx - ax) * t1, bz: az + (bz - az) * t1,
          heights: opts.railHeights || [0.45, 0.9], thickness: opts.railT || 0.075,
        });
      }
    }
  }
  rect(minX, maxX, minZ, maxZ, opts = {}) {
    this.line(minX, minZ, maxX, minZ, opts);
    this.line(maxX, minZ, maxX, maxZ, opts);
    this.line(maxX, maxZ, minX, maxZ, opts);
    this.line(minX, maxZ, minX, minZ, opts);
  }
  build(scene, color = 0x8b7458) {
    const mat = stdMat(color, { roughness: 1 });
    // posts
    const postGeo = new THREE.BoxGeometry(1, 1, 1);
    const postMesh = new THREE.InstancedMesh(postGeo, mat, this.posts.length);
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const s = new THREE.Vector3(); const p = new THREE.Vector3();
    this.posts.forEach(([x, z, h, w], i) => {
      p.set(x, groundHeight(x, z) + h / 2, z);
      s.set(w, h, w);
      m.compose(p, q, s);
      postMesh.setMatrixAt(i, m);
    });
    postMesh.castShadow = true; postMesh.receiveShadow = true;
    scene.add(postMesh);

    // rails
    if (this.segments.length) {
      const railGeo = new THREE.BoxGeometry(1, 1, 1);
      let count = 0;
      for (const seg of this.segments) count += seg.heights.length;
      const railMesh = new THREE.InstancedMesh(railGeo, mat, count);
      let idx = 0;
      const dir = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0); const right = new THREE.Vector3();
      const basis = new THREE.Matrix4();
      for (const seg of this.segments) {
        const len = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
        dir.set(seg.bx - seg.ax, 0, seg.bz - seg.az).normalize();
        right.crossVectors(up, dir).normalize();
        for (const h of seg.heights) {
          const ay = groundHeight(seg.ax, seg.az) + h;
          const by = groundHeight(seg.bx, seg.bz) + h;
          const midY = (ay + by) / 2;
          dir.y = (by - ay) / len; dir.normalize();
          right.crossVectors(up, dir).normalize();
          const newUp = new THREE.Vector3().crossVectors(dir, right).normalize();
          basis.makeBasis(dir, newUp, right);
          q.setFromRotationMatrix(basis);
          p.set((seg.ax + seg.bx) / 2, midY, (seg.az + seg.bz) / 2);
          s.set(len + 0.08, seg.thickness, seg.thickness * 1.3);
          m.compose(p, q, s);
          railMesh.setMatrixAt(idx++, m);
        }
      }
      railMesh.castShadow = true; railMesh.receiveShadow = true;
      scene.add(railMesh);
    }
  }
}

// ---------------------------------------------------------------------------
//  JETTY
// ---------------------------------------------------------------------------
export function makeJetty() {
  const g = new THREE.Group();
  const rng = makeRng(99);
  const deckTex = plankTexture('#8c6d4a', '#4a3420', 5, true);
  deckTex.repeat.set(5, 1);
  const deckMat = stdMat(0xc09a6c, { map: deckTex, roughness: 0.95 });
  const postMat = stdMat(0x6d5940, { roughness: 1 });

  const length = 14.5;
  const startY = 0.22;
  const endY = CONFIG.world.waterLevel + 0.62;
  // Individual planks, each a little crooked and worn: rickety on purpose.
  for (let x = 0.2; x < length; x += 0.38) {
    const t = x / length;
    const y = startY + (endY - startY) * t + Math.sin(x * 0.9) * 0.02;
    const plank = box(0.32, 0.055, 1.55 + (rng() - 0.5) * 0.18, deckMat, true, true);
    plank.position.set(x, y + (rng() - 0.5) * 0.03, (rng() - 0.5) * 0.08);
    plank.rotation.y = (rng() - 0.5) * 0.06;
    plank.rotation.z = (rng() - 0.5) * 0.05;
    g.add(plank);
  }
  // Side stringers
  for (const z of [-0.62, 0.62]) {
    const beam = box(length, 0.12, 0.1, postMat, true, true);
    beam.position.set(length / 2, (startY + endY) / 2 - 0.1, z);
    beam.rotation.z = Math.atan2(endY - startY, length);
    g.add(beam);
  }
  // Posts down into the water and mud
  for (const x of [0.6, 4.8, 8.6, 12.2, 14.2]) {
    const t = x / length;
    const deckY = startY + (endY - startY) * t;
    for (const z of [-0.74, 0.74]) {
      const post = cyl(0.075, 0.085, 3.6, postMat, 7);
      post.position.set(x + (rng() - 0.5) * 0.08, deckY - 1.35, z);
      post.rotation.z = (rng() - 0.5) * 0.06;
      g.add(post);
      // stub of post above deck
      const stub = cyl(0.075, 0.075, 0.5, postMat, 7);
      stub.position.set(x, deckY + 0.22, z);
      g.add(stub);
    }
  }
  // A crooked hand rail along one side only, and an old rope post at the end
  const railA = box(5.6, 0.08, 0.08, postMat);
  railA.position.set(3.0, startY + 0.85 - 0.22, 0.74); railA.rotation.z = -0.03;
  g.add(railA);
  const railB = box(4.4, 0.08, 0.08, postMat);
  railB.position.set(8.2, (startY + endY) / 2 + 0.72, 0.74); railB.rotation.z = -0.1; railB.rotation.x = 0.08;
  g.add(railB);
  const ropePost = cyl(0.06, 0.07, 1.15, postMat, 7);
  ropePost.position.set(length - 0.3, endY + 0.45, -0.68); ropePost.rotation.z = 0.12;
  g.add(ropePost);

  // A tin bucket and a fishing rod leaning on the end post
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 10, 1, true), stdMat(0xa9b6bd, { side: THREE.DoubleSide, metalness: 0.1, roughness: 0.6 }));
  bucket.position.set(length - 1.0, endY + 0.2, 0.35); bucket.castShadow = true;
  g.add(bucket);
  const rod = new THREE.Group();
  const rodMat = stdMat(0x5a4632);
  const rodShaft = cyl(0.012, 0.022, 2.6, rodMat, 6);
  rodShaft.position.y = 1.3;
  rod.add(rodShaft);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 2.2, 4), new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.55 }));
  line.position.set(0.02, 1.45, 1.0); line.rotation.x = 0.9;
  rod.add(line);
  rod.position.set(length - 1.2, endY + 0.06, -0.5);
  rod.rotation.z = -0.35; rod.rotation.x = 0.25;
  g.add(rod);

  const [jx, jz, jr] = CONFIG.layout.jetty;
  g.position.set(jx, 0, jz);
  g.rotation.y = jr;
  return g;
}

// ---------------------------------------------------------------------------
//  CREATE ALL NATURE
// ---------------------------------------------------------------------------
export function createNature(scene, pathSamples) {
  const rng = makeRng(4242);
  const P = CONFIG.layout.paddock;
  const F = CONFIG.layout.sunflowerField;

  // ---------------- Fences ----------------
  const fence = new FenceBuilder();
  // Horse paddock perimeter, with a gap for the gate on the south side near the path
  const gateX0 = 8.5, gateX1 = 13.5;
  fence.line(P.minX, P.maxZ, gateX0, P.maxZ);
  fence.line(gateX1, P.maxZ, P.maxX, P.maxZ);
  fence.line(P.maxX, P.maxZ, P.maxX, P.minZ);
  fence.line(P.maxX, P.minZ, P.minX, P.minZ);
  fence.line(P.minX, P.minZ, P.minX, P.maxZ);
  // Gate posts (taller) and a swung-open gate
  fence.posts.push([gateX0, P.maxZ, 1.45, 0.16], [gateX1, P.maxZ, 1.45, 0.16]);
  // Sunflower field border fence (east edge and north edge)
  fence.line(F.maxX, F.minZ, F.maxX, F.maxZ, { spacing: 2.8 });
  fence.line(F.maxX, F.minZ, F.minX, F.minZ, { spacing: 2.8 });
  // Chook pen fence is built with the chook pen in buildings.js
  fence.build(scene, 0x9a8464);

  // Open paddock gate (two rails swung out)
  const gateMat = stdMat(0x8f7757);
  const gate = new THREE.Group();
  for (const h of [0.35, 0.75, 1.15]) { const r = box(4.6, 0.08, 0.06, gateMat); r.position.set(2.3, h, 0); gate.add(r); }
  const brace = box(4.8, 0.07, 0.06, gateMat); brace.rotation.z = 0.33; brace.position.set(2.3, 0.75, 0.02); gate.add(brace);
  gate.position.set(gateX1, groundHeight(gateX1, P.maxZ), P.maxZ);
  gate.rotation.y = 1.15;
  scene.add(gate);

  // ---------------- Gum trees ----------------
  const treeSpots = [];
  // Big shade gums along the west (house side) river bank
  const riverZ = [-175, -148, -118, -86, -52, -24, 22, 40, 62, 86, 112, 140, 172];
  for (const z of riverZ) {
    const x = riverCenterX(z) - W.riverHalfWidth - 4 - rng() * 7;
    treeSpots.push([x, z, 1.55 + rng() * 0.75]);
  }
  // A few on the far (rocky) bank
  for (const z of [-130, -70, -8, 58, 120]) {
    treeSpots.push([riverCenterX(z) + W.riverHalfWidth + 7 + rng() * 8, z, 1.2 + rng() * 0.6]);
  }
  // Yard trees and scattered farm gums (kept clear of buildings and paths)
  const handPlaced = [
    [-17, -12, 1.5], [-24, 16, 1.35], [22, 34, 1.45], [36, 28, 1.25], [-10, 38, 1.3],
    [40, -26, 1.2], [52, -16, 1.35], [56, 26, 1.3], [46, 40, 1.2], [-34, 48, 1.4],
    [-46, -40, 1.3], [6, -135, 1.3], [-30, -128, 1.1], [28, -126, 1.35], [52, -86, 1.4],
    [60, -52, 1.5], [-58, -70, 1.25], [-138, -80, 1.2], [-140, 70, 1.3], [-70, 84, 1.4],
    [-24, 66, 1.15], [26, 68, 1.35], [62, 70, 1.5], [64, 120, 1.45], [-60, 130, 1.35],
    [10, 96, 1.25], [-120, 120, 1.3], [100, -160, 1.5], [96, 160, 1.5], [-90, -140, 1.3],
  ];
  for (const s of handPlaced) treeSpots.push(s);
  // Natural bush buffer around the outer edges
  for (let i = 0; i < 26; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 160 + rng() * 55;
    const x = Math.cos(ang) * rad * 1.05, z = Math.sin(ang) * rad;
    // keep out of the river channel and sunflower field
    if (Math.abs(x - riverCenterX(z)) < W.riverHalfWidth + 6) continue;
    if (x > F.minX - 4 && x < F.maxX + 4 && z > F.minZ - 4 && z < F.maxZ + 4) continue;
    treeSpots.push([x, z, 1.0 + rng() * 0.7]);
  }
  const treesGroup = new THREE.Group();
  for (const [x, z, s] of treeSpots) {
    const t = makeGumTree(rng, s);
    t.position.set(x, groundHeight(x, z) - 0.08, z);
    t.rotation.y = rng() * Math.PI * 2;
    treesGroup.add(t);
  }
  scene.add(treesGroup);

  // ---------------- Sunflower field ----------------
  const stems = [], petals = [], centres = [];
  const heading = new THREE.Vector3(...W.sunflowerHeading).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const spacing = 1.85;
  const nearPath = (x, z, pad) => {
    if (!pathSamples) return false;
    for (const p of pathSamples) {
      for (const [px, pz] of p.pts) {
        if (Math.abs(px - x) < p.half + pad && Math.abs(pz - z) < p.half + pad) {
          if (Math.hypot(px - x, pz - z) < p.half + pad) return true;
        }
      }
    }
    return false;
  };
  for (let x = F.minX + 1.5; x < F.maxX - 1.0; x += spacing) {
    for (let z = F.minZ + 1.5; z < F.maxZ - 1.0; z += spacing) {
      const ix = x + (rng() - 0.5) * 1.25;
      const iz = z + (rng() - 0.5) * 1.25;
      if (nearPath(ix, iz, 0.9)) continue;
      // keep a soft clearing right at the field entrance so the path opens up
      if (ix > F.maxX - 3 && Math.abs(iz - 4) < 2.5) continue;
      const gy = groundHeight(ix, iz);
      const h = 1.4 + rng() * 0.65;
      stems.push([ix, gy, iz, h, rng() * 0.12, rng() * Math.PI]);
      const s = 0.85 + rng() * 0.45;
      petals.push([ix, gy + h, iz, s, (rng() - 0.5) * 0.25, (rng() - 0.5) * 0.25]);
    }
  }
  const dummy = new THREE.Object3D();
  // wind uniforms drive the sway on stems and flower heads
  const windTime = { value: 0 };
  const stemGeo = new THREE.CylinderGeometry(0.024, 0.04, 1, 5);
  stemGeo.translate(0, 0.5, 0);
  const stemMat = addWindSway(stdMat(0x5f7d3a), windTime, { amp: 0.085 });
  const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, stems.length);
  stems.forEach(([x, gy, z, h, lean, rot], i) => {
    dummy.position.set(x, gy - 0.05, z);
    dummy.rotation.set(lean, rot, lean * 0.7);
    dummy.scale.set(1, h + 0.05, 1);
    dummy.updateMatrix();
    stemMesh.setMatrixAt(i, dummy.matrix);
  });
  stemMesh.castShadow = false; stemMesh.receiveShadow = true;
  scene.add(stemMesh);

  // Petal discs and brown centres, facing the morning sun (east, slightly up)
  const petalGeo = new THREE.CircleGeometry(0.43, 14);
  const petalMat = addWindSway(stdMat(0xffcc22, { roughness: 0.85, side: THREE.DoubleSide, map: petalTexture(), emissive: 0x4a3000, emissiveIntensity: 0.35 }), windTime, { amp: 0.085, rigid: true });
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petals.length);
  const centreGeo = new THREE.CircleGeometry(0.18, 12);
  const centreMat = addWindSway(stdMat(0x4a2c14, { roughness: 1, side: THREE.DoubleSide, map: centreTexture() }), windTime, { amp: 0.085, rigid: true });
  const centreMesh = new THREE.InstancedMesh(centreGeo, centreMat, petals.length);
  const q = new THREE.Quaternion();
  const normal = new THREE.Vector3();
  petals.forEach(([x, y, z, s, jx, jz], i) => {
    // CircleGeometry faces +Z; turn it to face the heading direction
    normal.copy(heading);
    normal.x += jx * 0.6; normal.z += jz * 0.6; normal.y += (rng() - 0.5) * 0.25;
    normal.normalize();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    dummy.position.set(x, y, z); dummy.quaternion.copy(q); dummy.scale.setScalar(s);
    dummy.updateMatrix(); petalMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x + normal.x * 0.02, y + normal.y * 0.02, z + normal.z * 0.02); dummy.quaternion.copy(q); dummy.scale.setScalar(s);
    dummy.updateMatrix(); centreMesh.setMatrixAt(i, dummy.matrix);
  });
  petalMesh.castShadow = false; centreMesh.castShadow = false;
  scene.add(petalMesh, centreMesh);

  // A simple scarecrow-free sign post at the field entrance
  // (kept plain: the farm stays calm and uncluttered)

  // ---------------- River rocks (rocky outcrops) ----------------
  const rockMat = stdMat(0xbdb2a6, { map: rockTexture(), roughness: 1, flatShading: true });
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockList = [];
  // Rocky side: far (east) bank outcrops
  for (const z of [-150, -122, -96, -64, -38, -10, 24, 52, 78, 104, 136, 164]) {
    const cx = riverCenterX(z) + W.riverHalfWidth - 2.5;
    const n = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      rockList.push([cx + rng() * 7, z + (rng() - 0.5) * 9, 0.5 + rng() * 1.5, rng() * 3, rng() * 3, rng() * 3]);
    }
  }
  // A few on the house-side sandy bank to break it up
  for (const z of [-100, -44, 18, 46, 96, 150]) {
    const cx = riverCenterX(z) - W.riverHalfWidth - 1.0;
    const n = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < n; i++) {
      rockList.push([cx - rng() * 3, z + (rng() - 0.5) * 6, 0.25 + rng() * 0.55, rng() * 3, rng() * 3, rng() * 3]);
    }
  }
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockList.length);
  rockList.forEach(([x, z, s, rx, ry, rz], i) => {
    dummy.position.set(x, Math.max(groundHeight(x, z), W.waterLevel - 0.5) + s * 0.35, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(s * 1.3, s * 0.75, s);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
  });
  rockMesh.castShadow = true; rockMesh.receiveShadow = true;
  scene.add(rockMesh);

  // ---------------- Jetty ----------------
  const jetty = makeJetty();
  scene.add(jetty);

  // ---------------- Grass tufts (wind-swayed, quality scaled) ----------------
  const G = CONFIG.graphics;
  const maxGrass = Math.max(G.grass.low, G.grass.medium, G.grass.high);
  const grass = buildGrassTufts(rng, maxGrass, pathSamples, windTime);
  scene.add(grass.mesh);

  function update(elapsed, dt) {
    windTime.value = elapsed;
  }

  function setQuality(q) {
    const n = G.grass[q] ?? G.grass.high;
    grass.mesh.count = Math.min(n, grass.placed);
  }

  return { treesGroup, jetty, sunflowerCount: petals.length, update, setQuality, grass };
}

// ---------------------------------------------------------------------------
//  GRASS TUFTS: little clumps of tapered blades, instanced and bent by wind
// ---------------------------------------------------------------------------
function makeTuftGeometry() {
  const positions = [], colors = [], indices = [];
  const rng = makeRng(1717);
  const blades = 6;
  let vBase = 0;
  for (let b = 0; b < blades; b++) {
    const ang = (b / blades) * Math.PI * 2 + rng() * 0.5;
    const ox = Math.cos(ang) * (0.03 + rng() * 0.06), oz = Math.sin(ang) * (0.03 + rng() * 0.06);
    const h = 0.24 + rng() * 0.22;
    const w = 0.028 + rng() * 0.012;
    const lean = 0.10 + rng() * 0.14;
    const lx = Math.cos(ang) * lean, lz = Math.sin(ang) * lean;
    // perpendicular across the blade
    const px = Math.sin(ang) * w, pz = -Math.cos(ang) * w;
    // 3 levels: base, middle, tip
    const colsAt = [[0.26, 0.33, 0.16], [0.44, 0.52, 0.24], [0.66, 0.72, 0.38]];
    const row = [
      [ox - px, 0, oz - pz, ox + px, 0, oz + pz],
      [ox + lx * 0.45 - px * 0.65, h * 0.55, oz + lz * 0.45 - pz * 0.65, ox + lx * 0.45 + px * 0.65, h * 0.55, oz + lz * 0.45 + pz * 0.65],
    ];
    for (let r = 0; r < 2; r++) {
      const [x0, y0, z0, x1, y1, z1] = row[r];
      positions.push(x0, y0, z0, x1, y1, z1);
      const c = colsAt[r];
      colors.push(c[0], c[1], c[2], c[0], c[1], c[2]);
    }
    // tip point
    positions.push(ox + lx, h, oz + lz);
    const ct = colsAt[2];
    colors.push(ct[0], ct[1], ct[2]);
    // two triangles per blade (left column: 0,2, right: 1,3, tip: 4)
    indices.push(vBase, vBase + 1, vBase + 2, vBase + 1, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
    vBase += 5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGrassTufts(rng, maxCount, pathSamples, windTime) {
  const geo = makeTuftGeometry();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  addWindSway(mat, windTime, { amp: 0.22 });
  const mesh = new THREE.InstancedMesh(geo, mat, maxCount);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;

  const nearPath = (x, z, pad) => {
    if (!pathSamples) return false;
    for (const p of pathSamples) {
      for (const [px, pz] of p.pts) {
        if (Math.abs(px - x) < p.half + pad && Math.abs(pz - z) < p.half + pad && Math.hypot(px - x, pz - z) < p.half + pad) return true;
      }
    }
    return false;
  };
  const blocked = (x, z) => {
    if (Math.abs(x) < 9.6 && Math.abs(z) < 8.4) return true;              // house and deck
    if (x > 8.5 && x < 15.5 && z > 16.8 && z < 23.5) return true;         // shed
    if (x > 22 && x < 32 && z > -13 && z < -3) return true;               // chook pen
    if (x > 11 && x < 19 && z > -19 && z < -11) return true;              // veggie garden
    if (x > 79 && x < 99 && Math.abs(z - 6) < 3.5) return true;           // jetty
    if (x > 60 && x < 100 && Math.abs(z) < 1) return true;
    return false;
  };

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const green = new THREE.Color(0x9db468), dry = new THREE.Color(0xe0c682), dark = new THREE.Color(0x7d9650);
  let placed = 0, tries = 0;
  while (placed < maxCount && tries < maxCount * 8) {
    tries++;
    // cluster grass near the yard, river bank, paths and paddock edge
    const x = -78 + rng() * 182, z = -64 + rng() * 138;
    const gy = groundHeight(x, z);
    if (gy < CONFIG.world.waterLevel + 0.25) continue;
    if (blocked(x, z)) continue;
    if (nearPath(x, z, 0.15)) continue;
    // more grass in greener spots
    const n = noiseTuft(x, z);
    if (n < 0.32 && rng() > 0.25) continue;
    const s = 0.8 + rng() * 1.3;
    dummy.position.set(x, gy - 0.02, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.8 + rng() * 0.6), s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    // mix green and dry golden clumps
    const t = rng();
    if (t < 0.5) col.copy(green).lerp(dry, rng() * 0.5);
    else if (t < 0.8) col.copy(dry).lerp(dark, rng() * 0.4);
    else col.copy(dark);
    mesh.setColorAt(placed, col);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return { mesh, placed };
}

function noiseTuft(x, z) {
  const v = Math.sin(x * 0.09 + 1.7) * Math.cos(z * 0.07 - 0.4) + Math.sin(x * 0.31 + z * 0.23) * 0.5;
  return (v + 1.5) / 3;
}

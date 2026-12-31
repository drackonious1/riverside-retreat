// Farmhouse, porch, shed, woodpile, chook pen and veggie garden.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG } from './config.js';
import { stdMat, box, cyl, makeRng } from './util.js';
import { weatherboardTexture, corrugatedTexture, plankTexture, timberTexture, glowTexture } from './textures.js';
import { groundHeight } from './world.js';

const DECK_Y = 0.45;

// ---------- shared materials ----------
const wbTex = weatherboardTexture('#ecdfc4', '#b8a580');
const corrTex = corrugatedTexture(11, '#9da4a8');
const corrRoofMat = stdMat(0xc4cbcf, { map: corrTex, roughness: 0.62, metalness: 0.0 });
const creamTrim = stdMat(0xf4ecd9, { roughness: 0.85 });
const timberTex = timberTexture();
timberTex.repeat.set(2, 2);
const timberMat = stdMat(0xb99c7c, { map: timberTex, roughness: 0.95 });
const timberDark = stdMat(0x5b4632, { roughness: 1 });
const wallMat = stdMat(0xffffff, { map: wbTex, roughness: 0.9 });
const doorMat = stdMat(0x1d4633, { roughness: 0.7 });

function makeWindow(w, h, glassMat) {
  const g = new THREE.Group();
  const t = 0.09, d = 0.1;
  const top = box(w + t * 2, t, d, creamTrim, false, false); top.position.y = h / 2 + t / 2; g.add(top);
  const bot = box(w + t * 2, t, d, creamTrim, false, false); bot.position.y = -h / 2 - t / 2; g.add(bot);
  const l = box(t, h, d, creamTrim, false, false); l.position.x = -w / 2 - t / 2; g.add(l);
  const r = box(t, h, d, creamTrim, false, false); r.position.x = w / 2 + t / 2; g.add(r);
  const mid = box(0.05, h, d * 0.8, creamTrim, false, false); g.add(mid);
  const cross = box(w, 0.05, d * 0.8, creamTrim, false, false); g.add(cross);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
  glass.position.z = 0.02;
  g.add(glass);
  return g;
}

// ---------- farmhouse ----------
function buildHouse(glassMat) {
  const g = new THREE.Group();
  const HX = 5.5, HZ = 4.25, WALL_H = 3.0;
  const wallTop = DECK_Y + WALL_H; // 3.45

  // Weatherboard body
  const body = box(HX * 2, WALL_H, HZ * 2, wallMat);
  body.position.y = DECK_Y + WALL_H / 2;
  g.add(body);

  // Gable roof: ridge runs north-south, slopes east and west
  const ridgeH = 1.95, eaveX = HX + 1.0;
  const slopeLen = Math.hypot(eaveX, ridgeH) + 0.15;
  const slopeAng = Math.atan2(ridgeH, eaveX);
  for (const side of [-1, 1]) {
    const panel = box(slopeLen, 0.1, HZ * 2 + 1.4, corrRoofMat);
    panel.position.set(side * eaveX / 2, wallTop + ridgeH / 2 - 0.02, 0);
    panel.rotation.z = -side * slopeAng;
    g.add(panel);
  }
  // Ridge cap
  const ridge = box(0.34, 0.12, HZ * 2 + 1.5, stdMat(0x9aa2a8, { roughness: 0.65, metalness: 0.0 }));
  ridge.position.set(0, wallTop + ridgeH + 0.03, 0);
  g.add(ridge);
  // Gable end triangles
  const triShape = new THREE.Shape();
  triShape.moveTo(-HX, 0); triShape.lineTo(HX, 0); triShape.lineTo(0, ridgeH); triShape.closePath();
  for (const zs of [-1, 1]) {
    const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(triShape, { depth: 0.14, bevelEnabled: false }), wallMat);
    tri.position.set(0, wallTop, zs * HZ - (zs > 0 ? 0.0 : 0.14));
    tri.castShadow = true; tri.receiveShadow = true;
    g.add(tri);
  }
  // Chimney
  const chim = box(0.75, 1.9, 0.75, stdMat(0x8f5c48, { roughness: 1 }));
  chim.position.set(0.5, wallTop + 1.55, 2.2);
  g.add(chim);
  const chimCap = box(0.92, 0.12, 0.92, corrRoofMat); chimCap.position.set(0.5, wallTop + 2.52, 2.2); g.add(chimCap);

  // ----- Wrap-around veranda deck -----
  const VX = 8.1, VZ = 6.85, VW = 2.6;
  const deckTex = plankTexture('#8d6d4a', '#4a3420', 6, false);
  deckTex.repeat.set(7, 5);
  const deckMat = stdMat(0xa07d55, { map: deckTex, roughness: 0.95 });
  const deck = box(VX * 2, 0.12, VZ * 2, deckMat);
  deck.position.y = DECK_Y - 0.06;
  g.add(deck);
  // Dark skirt under the deck so it sits solidly on the ground
  const skirt = box(VX * 2 - 0.5, 0.42, VZ * 2 - 0.5, timberDark);
  skirt.position.y = DECK_Y - 0.12 - 0.21;
  g.add(skirt);

  // Veranda roof ring: slopes gently down and away from the house on all four sides
  const outerX = 8.55, outerZ = 7.3;
  const innerY = wallTop - 0.08, outerY = 2.68;
  const vAng = Math.atan2(innerY - outerY, outerX - HX);
  const eLen = Math.hypot(outerX - HX, innerY - outerY) + 0.15;
  for (const side of [-1, 1]) {
    const panel = box(eLen, 0.075, outerZ * 2 + 0.2, corrRoofMat);
    panel.position.set(side * (HX + (outerX - HX) / 2), (innerY + outerY) / 2 + 0.03, 0);
    panel.rotation.z = -side * vAng;
    g.add(panel);
  }
  const nLen = Math.hypot(outerZ - HZ, innerY - outerY) + 0.1;
  const nAng = Math.atan2(innerY - outerY, outerZ - HZ);
  for (const side of [-1, 1]) {
    const panel = box(HX * 2 + 0.5, 0.075, nLen, corrRoofMat);
    panel.position.set(0, (innerY + outerY) / 2 + 0.06, side * (HZ + (outerZ - HZ) / 2));
    panel.rotation.x = side * nAng;
    g.add(panel);
  }

  // Veranda posts along the outer edge
  const postX = 7.95, postZ = 6.7, postTop = 2.76;
  const postSpots = [];
  for (let i = 0; i <= 6; i++) {
    const z = -postZ + (i / 6) * postZ * 2;
    postSpots.push([postX, z], [-postX, z]);
  }
  for (let i = 1; i < 5; i++) {
    const x = -postX + (i / 5) * postX * 2;
    postSpots.push([x, postZ], [x, -postZ]);
  }
  for (const [px, pz] of postSpots) {
    if (px > 7.8 && Math.abs(pz) < 1.4) continue; // gap at the front steps
    const post = box(0.14, postTop - DECK_Y, 0.14, creamTrim);
    post.position.set(px, DECK_Y + (postTop - DECK_Y) / 2, pz);
    g.add(post);
    // small bracket under the roof
    const br = box(0.22, 0.1, 0.22, creamTrim);
    br.position.set(px, postTop - 0.02, pz);
    g.add(br);
  }
  // Fascia beams under the veranda roof edge
  const fasciaE = box(0.12, 0.16, postZ * 2 + 0.3, creamTrim); fasciaE.position.set(postX, postTop + 0.02, 0); g.add(fasciaE);
  for (const s of [-1, 1]) {
    const f = box(postX * 2, 0.16, 0.12, creamTrim); f.position.set(0, postTop + 0.02, s * postZ); g.add(f);
  }

  // Front steps down to the path (east side, z = 0)
  for (let i = 0; i < 3; i++) {
    const st = box(0.42, 0.1, 2.4, deckMat);
    st.position.set(VX + 0.2 + i * 0.4, (DECK_Y - 0.04) - (i + 1) * 0.13, 0);
    g.add(st);
  }

  // ----- Front door: dark green with a screen door slightly open -----
  const doorX = HX + 0.03;
  const door = box(0.09, 2.08, 0.98, doorMat);
  door.position.set(doorX, DECK_Y + 1.04, 0);
  g.add(door);
  // door panels (raised trim) and brass handle
  for (const [py, ph] of [[DECK_Y + 1.45, 0.78], [DECK_Y + 0.55, 0.7]]) {
    const pnl = box(0.03, ph, 0.7, stdMat(0x173a2a, { roughness: 0.65 }));
    pnl.position.set(doorX + 0.05, py, 0); g.add(pnl);
  }
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), stdMat(0xe0b45a, { metalness: 0.2, roughness: 0.4 }));
  handle.position.set(doorX + 0.1, DECK_Y + 1.02, 0.36); g.add(handle);
  // Door frame
  const frameL = box(0.16, 2.3, 0.12, creamTrim); frameL.position.set(HX + 0.05, DECK_Y + 1.15, -0.56); g.add(frameL);
  const frameR = frameL.clone(); frameR.position.z = 0.56; g.add(frameR);
  const frameT = box(0.16, 0.14, 1.24, creamTrim); frameT.position.set(HX + 0.05, DECK_Y + 2.22, 0); g.add(frameT);

  // Screen door, hinged at z = -0.5, swung open a little toward the porch
  const screen = new THREE.Group();
  const sd = 0.05;
  const top = box(sd, 0.07, 0.96, stdMat(0xd8d2c2, { roughness: 0.8 })); top.position.set(0, 0.98, 0.48); screen.add(top);
  const bot = top.clone(); bot.position.y = -0.96; screen.add(bot);
  const lft = box(sd, 1.98, 0.07, stdMat(0xd8d2c2, { roughness: 0.8 })); lft.position.set(0, 0.01, 0.035); screen.add(lft);
  const rgt = lft.clone(); rgt.position.z = 0.925; screen.add(rgt);
  const half = box(sd, 1.9, 0.035, stdMat(0xd8d2c2, { roughness: 0.8 })); half.position.set(0, 0.01, 0.48); screen.add(half);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.82), new THREE.MeshStandardMaterial({ color: 0x9aa39c, transparent: true, opacity: 0.22, roughness: 1, side: THREE.DoubleSide }));
  mesh.rotation.y = Math.PI / 2; mesh.position.set(0, 0.01, 0.48); screen.add(mesh);
  screen.position.set(HX + 0.13, DECK_Y + 1.02, -0.5);
  screen.rotation.y = -0.34;
  g.add(screen);

  // ----- Windows -----
  const win1 = makeWindow(1.75, 1.3, glassMat); // kitchen window facing the river
  win1.rotation.y = Math.PI / 2; win1.position.set(HX + 0.04, DECK_Y + 1.75, -2.55); g.add(win1);
  const win2 = makeWindow(1.15, 1.3, glassMat);
  win2.rotation.y = Math.PI / 2; win2.position.set(HX + 0.04, DECK_Y + 1.75, 2.55); g.add(win2);
  const winN = makeWindow(1.5, 1.2, glassMat);
  winN.position.set(0.6, DECK_Y + 1.7, -HZ - 0.04); winN.rotation.y = Math.PI; g.add(winN);
  const winS = makeWindow(1.5, 1.2, glassMat);
  winS.position.set(-1.2, DECK_Y + 1.7, HZ + 0.04); g.add(winS);
  const winW = makeWindow(1.5, 1.2, glassMat);
  winW.rotation.y = -Math.PI / 2; winW.position.set(-HX - 0.04, DECK_Y + 1.7, 0.5); g.add(winW);

  // ----- PORCH ITEMS on the east veranda (facing the river) -----
  const anim = {};

  // Swing seat (north end of the east veranda)
  {
    const pivot = new THREE.Group();
    pivot.position.set(7.15, 2.74, -3.5);
    const ropeMat = stdMat(0x4a4038, { roughness: 1 });
    for (const dz of [-0.6, 0.6]) {
      const rope = cyl(0.018, 0.018, 1.45, ropeMat, 5);
      rope.position.set(0, -0.725, dz); pivot.add(rope);
    }
    const seat = box(0.55, 0.07, 1.55, stdMat(0x9a744e, { roughness: 0.9 })); seat.position.set(0, -1.45, 0); pivot.add(seat);
    const back = box(0.07, 0.6, 1.55, stdMat(0x9a744e, { roughness: 0.9 })); back.position.set(-0.28, -1.15, 0); back.rotation.z = -0.15; pivot.add(back);
    const cushion = box(0.46, 0.07, 1.35, stdMat(0xe8d9bd, { roughness: 1 })); cushion.position.set(0.02, -1.4, 0); pivot.add(cushion);
    g.add(pivot);
    anim.swing = pivot;
  }

  // Hanging rattan chair (south end of the east veranda)
  {
    const pivot = new THREE.Group();
    pivot.position.set(7.05, 2.74, 3.95);
    const rope = cyl(0.02, 0.02, 0.85, stdMat(0x4a4038, { roughness: 1 }), 5); rope.position.y = -0.425; pivot.add(rope);
    const chair = new THREE.Group();
    const basket = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 8, 20, Math.PI * 1.55), stdMat(0xb98d5a, { roughness: 0.9 }));
    basket.rotation.z = Math.PI * 0.225; basket.rotation.y = Math.PI / 2; basket.position.y = -0.34; basket.castShadow = true;
    chair.add(basket);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), stdMat(0xb98d5a, { roughness: 0.9, side: THREE.DoubleSide }));
    shell.scale.set(0.95, 1.05, 0.95); shell.position.y = -0.4; shell.castShadow = true;
    chair.add(shell);
    const cush = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 9), stdMat(0xf1e4cb, { roughness: 1 }));
    cush.scale.set(0.95, 0.7, 0.95); cush.position.set(0.03, -0.56, 0); chair.add(cush);
    const backCush = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), stdMat(0xf1e4cb, { roughness: 1 }));
    backCush.scale.set(0.8, 0.95, 0.35); backCush.position.set(-0.2, -0.3, 0); chair.add(backCush);
    chair.position.y = -0.85;
    pivot.add(chair);
    g.add(pivot);
    anim.hangingChair = pivot;
  }

  // Old wooden table with a mug and a small posy
  {
    const table = new THREE.Group();
    table.position.set(6.85, DECK_Y, 1.95);
    const top = box(0.62, 0.06, 1.1, stdMat(0x8a6a48, { roughness: 0.95 })); top.position.y = 0.74; table.add(top);
    for (const [dx, dz] of [[-0.24, -0.45], [0.24, -0.45], [-0.24, 0.45], [0.24, 0.45]]) {
      const leg = box(0.07, 0.72, 0.07, timberMat); leg.position.set(dx, 0.36, dz); table.add(leg);
    }
    const mug = cyl(0.05, 0.045, 0.1, stdMat(0xe9e1d0), 10); mug.position.set(0.05, 0.82, 0.28); table.add(mug);
    const jar = cyl(0.05, 0.06, 0.15, stdMat(0x7fa3b0, { roughness: 0.3 }), 10); jar.position.set(-0.08, 0.845, -0.22); table.add(jar);
    for (let i = 0; i < 5; i++) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.035, 7, 6), stdMat(i % 2 ? 0xe9d36a : 0xe98c6a));
      bloom.position.set(-0.08 + Math.cos(i * 1.3) * 0.05, 0.97 + (i % 2) * 0.03, -0.22 + Math.sin(i * 1.3) * 0.05);
      table.add(bloom);
    }
    g.add(table);
  }

  // Potted geraniums and succulents along the porch edge
  const potMat = stdMat(0xb5603a, { roughness: 0.95 });
  const potMat2 = stdMat(0xd9cdb6, { roughness: 0.9 });
  const leafMat = stdMat(0x4f7a3e, { roughness: 1, flatShading: true });
  const succulentMat = stdMat(0x8fb39a, { roughness: 0.9, flatShading: true });
  const flowerCols = [0xe0453a, 0xf06a7a, 0xe8452e];
  function pottedGeranium(x, z, s = 1, seed = 1) {
    const p = new THREE.Group();
    const pot = cyl(0.2 * s, 0.14 * s, 0.32 * s, potMat, 10); pot.position.y = 0.16 * s; p.add(pot);
    const rim = cyl(0.22 * s, 0.22 * s, 0.05 * s, potMat, 10); rim.position.y = 0.31 * s; p.add(rim);
    const rng = makeRng(seed * 77 + 3);
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 * s, 0), leafMat);
      leaf.position.set((rng() - 0.5) * 0.24 * s, (0.4 + rng() * 0.14) * s, (rng() - 0.5) * 0.24 * s);
      leaf.scale.y = 0.7; leaf.castShadow = true; p.add(leaf);
    }
    const fm = stdMat(flowerCols[seed % flowerCols.length], { roughness: 0.8, emissive: 0x3a0805, emissiveIntensity: 0.35 });
    for (let i = 0; i < 4; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 8, 6), fm);
      fl.position.set((rng() - 0.5) * 0.28 * s, (0.53 + rng() * 0.1) * s, (rng() - 0.5) * 0.28 * s);
      fl.castShadow = true; p.add(fl);
    }
    p.position.set(x, DECK_Y, z);
    g.add(p);
  }
  function pottedSucculent(x, z, s = 1) {
    const p = new THREE.Group();
    const pot = cyl(0.16 * s, 0.12 * s, 0.2 * s, potMat2, 10); pot.position.y = 0.1 * s; p.add(pot);
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05 * s, 0.16 * s, 6), succulentMat);
      const a = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.07 * s, 0.24 * s, Math.sin(a) * 0.07 * s);
      leaf.rotation.z = -Math.cos(a) * 0.7; leaf.rotation.x = Math.sin(a) * 0.7;
      p.add(leaf);
    }
    const centreLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.16 * s, 6), succulentMat);
    centreLeaf.position.y = 0.3 * s; p.add(centreLeaf);
    p.position.set(x, DECK_Y, z);
    g.add(p);
  }
  pottedGeranium(7.72, -5.9, 1.0, 1);
  pottedGeranium(7.72, -1.65, 0.9, 2);
  pottedGeranium(7.72, 1.2, 0.95, 3);
  pottedSucculent(7.75, 5.75, 1.0);
  pottedSucculent(7.35, 5.95, 0.8);
  pottedGeranium(7.72, 4.9, 0.85, 4);
  pottedSucculent(-7.7, 4.6, 1.0);
  pottedGeranium(-7.7, -4.4, 0.9, 5);

  // Wind chimes hanging from the veranda eave
  anim.chimes = [];
  function chime(x, y, z, phase) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const topDisk = cyl(0.09, 0.09, 0.025, timberMat, 10); pivot.add(topDisk);
    const str = cyl(0.006, 0.006, 0.1, stdMat(0x4a4038), 4); str.position.y = -0.05; pivot.add(str);
    const tubeMat = stdMat(0xd9dde2, { metalness: 0.35, roughness: 0.35 });
    const lens = [0.28, 0.4, 0.34, 0.46, 0.31];
    lens.forEach((len, i) => {
      const a = (i / lens.length) * Math.PI * 2;
      const tube = cyl(0.011, 0.011, len, tubeMat, 6);
      tube.position.set(Math.cos(a) * 0.06, -0.12 - len / 2, Math.sin(a) * 0.06);
      pivot.add(tube);
    });
    const clapper = cyl(0.02, 0.02, 0.1, timberMat, 8); clapper.position.y = -0.42; pivot.add(clapper);
    pivot.userData.phase = phase;
    g.add(pivot);
    anim.chimes.push(pivot);
  }
  chime(7.62, 2.66, -2.15, 0);
  chime(7.62, 2.66, 0.75, 1.7);

  // Warm porch lantern (comes on at golden hour, dusk and night)
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb45a, emissiveIntensity: 1.0, roughness: 0.4 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampMat);
  lamp.position.set(5.9, DECK_Y + 2.25, 0.72);
  g.add(lamp);
  const lampCap = cyl(0.1, 0.06, 0.07, stdMat(0x3a3430), 8); lampCap.position.set(5.9, DECK_Y + 2.35, 0.72); g.add(lampCap);
  const lampWire = cyl(0.008, 0.008, 0.4, stdMat(0x2a2622), 4); lampWire.position.set(5.9, DECK_Y + 2.56, 0.72); g.add(lampWire);
  const lanternLight = new THREE.PointLight(0xffbe72, 5, 11, 2);
  lanternLight.position.set(6.1, DECK_Y + 2.2, 0.6);
  g.add(lanternLight);

  // A doormat and a pair of muddy boots by the door
  const mat = box(0.7, 0.03, 1.0, stdMat(0x8a6a4a, { roughness: 1 }), false, true); mat.position.set(HX + 0.65, DECK_Y + 0.015, 0); g.add(mat);
  for (const dz of [-0.72, -0.45]) {
    const boot = box(0.14, 0.28, 0.12, stdMat(0x5a4632, { roughness: 1 })); boot.position.set(HX + 0.42, DECK_Y + 0.14, dz); g.add(boot);
  }

  // ----- Warm fairy lights strung along the veranda eave -----
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffa64d, emissiveIntensity: 1.2, roughness: 0.4 });
  const bulbGeo = new THREE.SphereGeometry(0.038, 7, 6);
  const bulbSpots = [];
  for (let z = -6.2; z <= 6.2; z += 0.42) {
    if (Math.abs(z) < 1.35) continue; // gap over the steps
    bulbSpots.push([8.12, 2.6 - Math.abs(Math.sin(z * 1.3)) * 0.05, z]);
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = 5.2 + i * 0.3;
      bulbSpots.push([sx * x, 2.6 - Math.abs(Math.sin(x * 1.3)) * 0.05, sx > 0 ? -6.86 : 6.86]);
    }
  }
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbSpots.length);
  const bm = new THREE.Matrix4();
  bulbSpots.forEach(([x, y, z], i) => { bm.makeTranslation(x, y, z); bulbMesh.setMatrixAt(i, bm); });
  bulbMesh.castShadow = false;
  g.add(bulbMesh);

  // Soft glow halos over the windows (warm at dusk and night)
  const glowTex = glowTexture();
  anim.glowSprites = [];
  const glowAt = (x, y, z, sx, sy) => {
    const m = new THREE.SpriteMaterial({ map: glowTex, color: 0xffb45a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z); s.scale.set(sx, sy, 1); s.renderOrder = 2;
    g.add(s);
    anim.glowSprites.push(m);
  };
  glowAt(HX + 0.22, DECK_Y + 1.75, -2.55, 3.4, 2.8);
  glowAt(HX + 0.22, DECK_Y + 1.75, 2.55, 2.6, 2.6);
  glowAt(6.05, DECK_Y + 2.25, 0.72, 1.2, 1.2);

  // ----- A few extra porch props: hanging basket, watering can, stacked pots -----
  {
    const hb = new THREE.Group();
    hb.position.set(7.25, 2.66, -0.95);
    const hbRope = cyl(0.012, 0.012, 0.5, stdMat(0x4a4038), 4); hbRope.position.y = -0.25; hb.add(hbRope);
    const hbBasket = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 1.9, Math.PI * 0.55, Math.PI * 0.45), stdMat(0xa87c4c, { roughness: 0.95, side: THREE.DoubleSide }));
    hbBasket.position.y = -0.56; hb.add(hbBasket);
    const hbRng = makeRng(71);
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), leafMat);
      leaf.position.set((hbRng() - 0.5) * 0.34, -0.42 + hbRng() * 0.1, (hbRng() - 0.5) * 0.34);
      hb.add(leaf);
    }
    for (let i = 0; i < 7; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), stdMat(i % 2 ? 0xf06a7a : 0xe98c6a, { roughness: 0.85 }));
      fl.position.set((hbRng() - 0.5) * 0.38, -0.34 + hbRng() * 0.14, (hbRng() - 0.5) * 0.38);
      hb.add(fl);
    }
    g.add(hb);
    anim.hangingBasket = hb;

    // watering can by the pots
    const can = new THREE.Group();
    can.position.set(7.4, DECK_Y, -5.35);
    const canBody = cyl(0.1, 0.115, 0.24, stdMat(0x7f9aa6, { roughness: 0.5, metalness: 0.15 }), 12); canBody.position.y = 0.12; can.add(canBody);
    const canSpout = cyl(0.02, 0.035, 0.26, stdMat(0x7f9aa6, { roughness: 0.5, metalness: 0.15 }), 8);
    canSpout.position.set(0.16, 0.17, 0.02); canSpout.rotation.z = -0.85; can.add(canSpout);
    const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 6, 12, Math.PI), stdMat(0x7f9aa6, { roughness: 0.5, metalness: 0.15 }));
    canHandle.position.set(-0.03, 0.22, 0); canHandle.rotation.y = Math.PI / 2; can.add(canHandle);
    g.add(can);

    // two stacked terracotta pots
    for (let i = 0; i < 2; i++) {
      const p = cyl(0.15 - i * 0.03, 0.11, 0.22, potMat, 10);
      p.position.set(7.5, DECK_Y + 0.11 + i * 0.14, 5.25);
      g.add(p);
    }
  }

  anim.lampMat = lampMat;
  anim.lanternLight = lanternLight;
  anim.bulbMat = bulbMat;
  return { group: g, anim };
}

// ---------- timber shed ----------
function buildShed() {
  const g = new THREE.Group();
  const tex = plankTexture('#8b6e50', '#3e2c1c', 9, true);
  tex.repeat.set(2, 1);
  const wallMat = stdMat(0x8b6e50, { map: tex, roughness: 1 });
  const W = 5, H = 2.7, D = 4;
  const floorY = 0.22;
  // floor
  const floor = box(W, 0.14, D, timberDark); floor.position.y = floorY; g.add(floor);
  // back and side walls
  const back = box(W, H, 0.14, wallMat); back.position.set(0, floorY + H / 2, -D / 2 + 0.07); g.add(back);
  for (const s of [-1, 1]) {
    const side = box(0.14, H, D, wallMat); side.position.set(s * (W / 2 - 0.07), floorY + H / 2, 0); g.add(side);
  }
  // front wall with an open doorway in the middle
  const doorW = 1.7, doorH = 2.0;
  for (const s of [-1, 1]) {
    const segW = (W - doorW) / 2;
    const seg = box(segW, H, 0.14, wallMat);
    seg.position.set(s * (doorW / 2 + segW / 2), floorY + H / 2, D / 2 - 0.07);
    g.add(seg);
  }
  const lintel = box(doorW, H - doorH, 0.14, wallMat);
  lintel.position.set(0, floorY + doorH + (H - doorH) / 2, D / 2 - 0.07); g.add(lintel);
  // door frame
  for (const s of [-1, 1]) { const j = box(0.1, doorH, 0.2, timberMat); j.position.set(s * (doorW / 2 + 0.03), floorY + doorH / 2, D / 2 - 0.05); g.add(j); }
  const jt = box(doorW + 0.24, 0.12, 0.2, timberMat); jt.position.set(0, floorY + doorH + 0.05, D / 2 - 0.05); g.add(jt);

  // Gable roof: ridge along X, slopes north and south
  const rise = 1.0, halfD = D / 2 + 0.55;
  const slope = Math.hypot(halfD, rise) + 0.1;
  const ang = Math.atan2(rise, halfD);
  for (const s of [-1, 1]) {
    const panel = box(W + 0.9, 0.08, slope, corrRoofMat);
    panel.position.set(0, floorY + H + rise / 2, s * halfD / 2);
    panel.rotation.x = s * ang;
    g.add(panel);
  }
  const triShape = new THREE.Shape();
  triShape.moveTo(-D / 2, 0); triShape.lineTo(D / 2, 0); triShape.lineTo(0, rise); triShape.closePath();
  for (const xs of [-1, 1]) {
    const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(triShape, { depth: 0.12, bevelEnabled: false }), wallMat);
    tri.rotation.y = Math.PI / 2;
    tri.position.set(xs * (W / 2) - (xs > 0 ? 0 : 0.0), floorY + H, xs > 0 ? D / 2 : -D / 2);
    if (xs < 0) tri.position.z = D / 2;
    tri.castShadow = true;
    g.add(tri);
  }
  // Inside: old workbench, tools, fishing rods and a tin of paint
  const bench = box(W - 1.0, 0.08, 0.6, stdMat(0x8a6844)); bench.position.set(-0.3, floorY + 0.85, -D / 2 + 0.42); g.add(bench);
  for (const dx of [-1.6, 1.0]) { const leg = box(0.08, 0.8, 0.5, timberMat); leg.position.set(dx, floorY + 0.42, -D / 2 + 0.42); g.add(leg); }
  const toolbox = box(0.55, 0.24, 0.28, stdMat(0x9c3f2e, { roughness: 0.6, metalness: 0.0 })); toolbox.position.set(-0.7, floorY + 1.02, -D / 2 + 0.42); g.add(toolbox);
  const can = cyl(0.12, 0.12, 0.3, stdMat(0x8d9aa2, { metalness: 0.1, roughness: 0.5 }), 10); can.position.set(0.55, floorY + 1.04, -D / 2 + 0.42); g.add(can);
  // fishing rods leaning in the corner
  for (let i = 0; i < 3; i++) {
    const rod = cyl(0.014, 0.024, 2.3, stdMat(0x5a4632), 6);
    rod.position.set(W / 2 - 0.35 - i * 0.08, floorY + 1.2, -D / 2 + 0.5 + i * 0.1);
    rod.rotation.x = -0.28; rod.rotation.z = 0.16 + i * 0.03;
    g.add(rod);
  }
  // hang a coil of rope on the side wall
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 14), stdMat(0xc9b48a));
  rope.position.set(-W / 2 + 0.16, floorY + 1.7, 0.6); rope.rotation.y = Math.PI / 2; g.add(rope);

  // ----- Props around the shed: rain barrel, crates, hay bale, bucket -----
  {
    const steel = stdMat(0x8e9499, { roughness: 0.55, metalness: 0.2 });
    const barrel = new THREE.Group();
    barrel.position.set(W / 2 + 0.75, floorY, -0.4);
    const bBody = cyl(0.3, 0.27, 0.82, stdMat(0x6f5a44, { map: plankTexture('#7a6248', '#3a2a1a', 8, true), roughness: 0.95 }), 14); bBody.position.y = 0.41; barrel.add(bBody);
    for (const by of [0.16, 0.66]) {
      const band = cyl(0.305, 0.305, 0.045, steel, 14, false); band.position.y = by; barrel.add(band);
    }
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.26, 14), stdMat(0x3f5868, { roughness: 0.15, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.79; barrel.add(water);
    g.add(barrel);

    const crateMat = stdMat(0xa88a62, { map: plankTexture('#9a7c56', '#3e2c1c', 4, false), roughness: 0.95 });
    const c1 = box(0.62, 0.42, 0.46, crateMat); c1.position.set(2.4, floorY + 0.21, D / 2 + 0.55); c1.rotation.y = 0.25; g.add(c1);
    const c2 = box(0.5, 0.34, 0.4, crateMat); c2.position.set(2.45, floorY + 0.59, D / 2 + 0.52); c2.rotation.y = -0.2; g.add(c2);
    const c3 = box(0.55, 0.38, 0.44, crateMat); c3.position.set(3.05, floorY + 0.19, D / 2 + 0.35); c3.rotation.y = 0.7; g.add(c3);

    const hayMat = stdMat(0xd9b968, { roughness: 1 });
    for (const [hx, hz, hy] of [[-3.2, D / 2 + 0.5, 0], [-3.25, D / 2 + 0.52, 0.52]]) {
      const hay = box(0.95, 0.5, 0.52, hayMat); hay.position.set(hx, floorY + 0.25 + hy, hz); hay.rotation.y = 0.08; g.add(hay);
      const twine = box(0.97, 0.02, 0.54, stdMat(0xb08a5a)); twine.position.set(hx, floorY + 0.25 + hy, hz); twine.rotation.y = 0.08; g.add(twine);
    }
    const bucket2 = cyl(0.15, 0.11, 0.26, steel, 10); bucket2.position.set(1.75, floorY + 0.13, D / 2 + 0.75); g.add(bucket2);
  }

  const [x, z, r] = CONFIG.layout.shed;
  g.position.set(x, groundHeight(x, z) - 0.02, z);
  g.rotation.y = r;
  return g;
}

// ---------- woodpile by the shed ----------
function buildWoodpile() {
  const g = new THREE.Group();
  const rng = makeRng(31);
  const logMat = stdMat(0xa47a4c, { roughness: 1 });
  const barkMat = stdMat(0x7d5c3c, { roughness: 1 });
  const logGeo = new THREE.CylinderGeometry(0.085, 0.085, 1.25, 7);
  const rows = [10, 9, 8, 7, 5];
  let y = 0.1;
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      const log = new THREE.Mesh(logGeo, rng() > 0.5 ? logMat : barkMat);
      log.rotation.x = Math.PI / 2;
      log.position.set((i - (n - 1) / 2) * 0.185 + (r % 2) * 0.06, y, (rng() - 0.5) * 0.06);
      log.rotation.z = rng() * 3;
      log.castShadow = true; log.receiveShadow = true;
      g.add(log);
    }
    y += 0.165;
  });
  // two stakes holding the pile
  for (const dx of [-1.0, 1.0]) {
    const stake = box(0.08, 1.15, 0.08, timberMat); stake.position.set(dx, 0.55, 0.0); g.add(stake);
  }
  // a little tin roof over the pile to keep it dry
  const roof = box(2.6, 0.06, 1.5, corrRoofMat); roof.position.set(0, 1.42, 0); roof.rotation.x = 0.12; g.add(roof);
  const [x, z, r] = CONFIG.layout.woodpile;
  g.position.set(x, groundHeight(x, z), z);
  g.rotation.y = r;
  return g;
}

// ---------- chook pen ----------
function buildChookPen() {
  const g = new THREE.Group();
  const half = CONFIG.animals.chookPenHalf;
  const woodMat = stdMat(0x9a8464, { roughness: 1 });
  // posts and rails around the square
  const side = half * 2;
  for (const [ax, az, bx, bz] of [[-half, -half, half, -half], [half, -half, half, half], [half, half, -half, half], [-half, half, -half, -half]]) {
    const n = Math.round(side / 1.6);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      const post = box(0.09, 1.2, 0.09, woodMat); post.position.set(px, 0.6, pz); g.add(post);
    }
    const len = side;
    const horiz = Math.abs(bx - ax) > Math.abs(bz - az);
    for (const h of [0.3, 0.65, 1.0]) {
      const rail = horiz ? box(len, 0.07, 0.06, woodMat) : box(0.06, 0.07, len, woodMat);
      rail.position.set((ax + bx) / 2, h, (az + bz) / 2);
      g.add(rail);
    }
    // wire mesh panel (very light, just to read as a pen)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.95), new THREE.MeshStandardMaterial({ color: 0x9aa39c, transparent: true, opacity: 0.18, roughness: 1, side: THREE.DoubleSide }));
    mesh.position.set((ax + bx) / 2, 0.65, (az + bz) / 2);
    if (!horiz) mesh.rotation.y = Math.PI / 2;
    g.add(mesh);
  }
  // little hutch in the back corner
  const hutch = new THREE.Group();
  const body = box(1.7, 0.95, 1.15, stdMat(0x9b7b55, { map: plankTexture('#9b7b55', '#4a3420', 5, true), roughness: 1 }));
  body.position.y = 0.62; hutch.add(body);
  const hroof = box(2.0, 0.07, 1.45, corrRoofMat); hroof.position.y = 1.2; hroof.rotation.x = 0.16; hutch.add(hroof);
  for (const dx of [-0.65, 0.65]) { const leg = box(0.1, 0.2, 0.95, timberMat); leg.position.set(dx, 0.1, 0); hutch.add(leg); }
  // dark pop hole and ramp
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), stdMat(0x1b1410));
  hole.position.set(0, 0.55, 0.581); hutch.add(hole);
  const ramp = box(0.36, 0.04, 0.9, timberMat); ramp.position.set(0, 0.33, 1.0); ramp.rotation.x = 0.85; hutch.add(ramp);
  hutch.position.set(-half + 1.25, 0, -half + 0.95);
  g.add(hutch);
  // feed trough
  const trough = cyl(0.22, 0.2, 0.55, stdMat(0x8d9aa2, { metalness: 0.1, roughness: 0.6 }), 10);
  trough.rotation.z = Math.PI / 2; trough.position.set(1.2, 0.22, 1.5); g.add(trough);

  const [x, z, r] = CONFIG.layout.chookPen;
  g.position.set(x, groundHeight(x, z), z);
  g.rotation.y = r;
  return g;
}

// ---------- veggie garden ----------
function buildVeggieGarden() {
  const g = new THREE.Group();
  const rng = makeRng(55);
  const bedMat = stdMat(0x9a7a52, { map: plankTexture('#9a7a52', '#4a3420', 3, false), roughness: 1 });
  const soil = stdMat(0x4a3324, { roughness: 1 });
  const leafCols = [0x4e8a3c, 0x6aa84a, 0x3f7034, 0x7db556];
  const beds = [[0, -1.75], [0, 0], [0, 1.75]];
  beds.forEach(([bx, bz], bi) => {
    const bed = box(3.0, 0.34, 1.15, bedMat); bed.position.set(bx, 0.17, bz); g.add(bed);
    const dirt = box(2.82, 0.05, 0.98, soil); dirt.position.set(bx, 0.35, bz); g.add(dirt);
    for (let i = 0; i < 7; i++) {
      const px = bx - 1.15 + i * 0.38, pz = bz + (rng() - 0.5) * 0.25;
      if (bi === 1) {
        // tomato-ish stakes with little red fruit
        const stake = cyl(0.015, 0.015, 0.9, timberMat, 5); stake.position.set(px, 0.8, pz); g.add(stake);
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), stdMat(leafCols[i % 4], { flatShading: true }));
        bush.position.set(px, 0.76, pz); bush.scale.y = 1.25; bush.castShadow = true; g.add(bush);
        for (let f = 0; f < 2; f++) {
          const tom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), stdMat(0xd94a32));
          tom.position.set(px + (rng() - 0.5) * 0.28, 0.68 + rng() * 0.22, pz + (rng() > 0.5 ? 0.19 : -0.19)); g.add(tom);
        }
      } else {
        // leafy greens / cabbages
        const leafy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + rng() * 0.07, 0), stdMat(leafCols[(i + bi) % 4], { flatShading: true }));
        leafy.position.set(px, 0.46, pz); leafy.scale.y = 0.7; leafy.castShadow = true; g.add(leafy);
      }
    }
  });
  // small rustic fence around the garden
  const woodMat = stdMat(0x9a8464, { roughness: 1 });
  const hx = 2.1, hz = 2.9;
  const corners = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    const n = 3;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const post = box(0.08, 0.75, 0.08, woodMat);
      post.position.set(ax + (bx - ax) * t, 0.37, az + (bz - az) * t); g.add(post);
    }
    const horiz = Math.abs(bx - ax) > Math.abs(bz - az);
    const rail = horiz ? box(Math.abs(bx - ax), 0.06, 0.05, woodMat) : box(0.05, 0.06, Math.abs(bz - az), woodMat);
    rail.position.set((ax + bx) / 2, 0.58, (az + bz) / 2); g.add(rail);
  }
  const [x, z, r] = CONFIG.layout.veggieGarden;
  g.position.set(x, groundHeight(x, z), z);
  g.rotation.y = r;
  return g;
}

// ---------- create all buildings ----------
export function createBuildings(scene) {
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2c3a44, roughness: 0.25, metalness: 0.05,
    emissive: 0xffb45a, emissiveIntensity: 0.6,
  });

  const house = buildHouse(glassMat);
  const [hx, hz, hr] = CONFIG.layout.house;
  house.group.position.set(hx, groundHeight(hx, hz) - 0.14, hz);
  house.group.rotation.y = hr;
  scene.add(house.group);

  // Porch deck height in world space (so the character stands on the deck)
  const houseBaseY = house.group.position.y;
  const deckWorldY = houseBaseY + DECK_Y;

  const shed = buildShed(); scene.add(shed);
  const woodpile = buildWoodpile(); scene.add(woodpile);
  const chookPen = buildChookPen(); scene.add(chookPen);
  const veggieGarden = buildVeggieGarden(); scene.add(veggieGarden);

  const anim = house.anim;
  function update(elapsed, dt, env) {
    const t = elapsed;
    if (anim.swing) anim.swing.rotation.x = Math.sin(t * 1.05) * 0.055;
    if (anim.hangingChair) {
      anim.hangingChair.rotation.x = Math.sin(t * 0.72 + 1.0) * 0.05;
      anim.hangingChair.rotation.z = Math.sin(t * 0.53) * 0.025;
    }
    for (const c of anim.chimes) {
      const p = c.userData.phase;
      c.rotation.z = Math.sin(t * 1.7 + p) * 0.085 + Math.sin(t * 0.9 + p) * 0.03;
      c.rotation.x = Math.sin(t * 1.3 + p * 2) * 0.05;
    }
    // Windows, fairy lights and the porch lantern glow warm as the light drops
    const glow = env.windowGlow;
    glassMat.emissiveIntensity = glow * 1.45;
    anim.lampMat.emissiveIntensity = 0.3 + glow * 2.2;
    anim.lanternLight.intensity = glow * 9;
    if (anim.bulbMat) anim.bulbMat.emissiveIntensity = Math.max(0.1, glow * 2.6 - 0.5);
    if (anim.glowSprites) for (const m of anim.glowSprites) m.opacity = clamp01((glow - 0.35) * 0.45);
    if (anim.hangingBasket) {
      anim.hangingBasket.rotation.z = Math.sin(t * 0.8 + 0.6) * 0.04;
      anim.hangingBasket.rotation.x = Math.sin(t * 0.63) * 0.03;
    }
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  return { house: house.group, shed, woodpile, chookPen, veggieGarden, deckWorldY, glassMat, update };
}

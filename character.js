// The farm woman: cream-white hoodie, jeans, long wavy blue-purple ombre hair,
// green-blue eyes and a warm smile. Built from simple shapes so it stays light.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CONFIG } from './config.js';
import { shadowBlobTexture } from './textures.js';

const C = CONFIG.character.outfit;

export class Character {
  constructor(scene) {
    const o = CONFIG.character.outfit;
    this.group = new THREE.Group();
    this.rig = new THREE.Group();      // bobs up and down as she walks
    this.group.add(this.rig);

    const hoodieMat = new THREE.MeshStandardMaterial({ color: o.hoodie, roughness: 0.88, emissive: 0x2a2620, emissiveIntensity: 0.12 });
    const hoodieDark = new THREE.MeshStandardMaterial({ color: 0xe2ddd2, roughness: 0.95 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: o.jeans, roughness: 0.95 });
    const bootMat = new THREE.MeshStandardMaterial({ color: o.boots, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: o.skin, roughness: 0.72 });

    // soft round shadow under her feet, keeps her grounded in every light
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 20),
      new THREE.MeshBasicMaterial({ map: shadowBlobTexture(), transparent: true, opacity: 0.5, depthWrite: false, color: 0x1a1410 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.02;
    blob.renderOrder = 1;
    this.group.add(blob);

    // ----- Legs -----
    this.legs = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.095, 0.86, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.78, 10), jeansMat);
      thigh.position.y = -0.39; thigh.castShadow = true;
      leg.add(thigh);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.27), bootMat);
      boot.position.set(0, -0.80, 0.04); boot.castShadow = true;
      leg.add(boot);
      this.rig.add(leg);
      this.legs.push(leg);
    }

    // ----- Hoodie torso -----
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.38, 6, 14), hoodieMat);
    torso.position.y = 1.14; torso.scale.set(1.06, 1, 0.82); torso.castShadow = true;
    this.rig.add(torso);
    // hoodie hem
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.12, 14), hoodieDark);
    hem.position.y = 0.93; hem.scale.z = 0.82; this.rig.add(hem);
    // kangaroo pocket
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.13, 0.07), hoodieDark);
    pocket.position.set(0, 1.0, 0.16); this.rig.add(pocket);
    // hood resting behind the neck
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), hoodieMat);
    hood.position.set(0, 1.42, -0.12); hood.scale.set(1.25, 0.72, 0.85); hood.castShadow = true;
    this.rig.add(hood);
    // drawstrings
    for (const sx of [-0.055, 0.055]) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 5), hoodieDark);
      str.position.set(sx, 1.3, 0.168); str.rotation.x = -0.1; this.rig.add(str);
    }

    // ----- Arms -----
    this.arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.255, 1.38, 0);
      arm.rotation.z = side * 0.14;
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.4, 5, 10), hoodieMat);
      sleeve.position.y = -0.27; sleeve.castShadow = true;
      arm.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.07, 10), hoodieDark);
      cuff.position.y = -0.52; arm.add(cuff);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
      hand.position.y = -0.585; hand.scale.set(0.85, 1.1, 0.7); hand.castShadow = true;
      arm.add(hand);
      this.rig.add(arm);
      this.arms.push(arm);
    }

    // ----- Neck + head -----
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.12, 10), skinMat);
    neck.position.y = 1.52; this.rig.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 1.63, 0);
    this.head = head;
    this.rig.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), skinMat);
    skull.scale.set(0.95, 1.06, 0.98); skull.castShadow = true;
    head.add(skull);

    // Ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), skinMat);
      ear.position.set(side * 0.108, -0.005, 0.0); ear.scale.set(0.5, 1, 0.8);
      head.add(ear);
    }

    // Eyes: green-blue irises, warm and bright
    const eyeMat = new THREE.MeshStandardMaterial({ color: o.eye, roughness: 0.25, emissive: o.eye, emissiveIntensity: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.3 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x141014, roughness: 0.2 });
    for (const side of [-1, 1]) {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.0235, 12, 10), whiteMat);
      white.position.set(side * 0.043, 0.014, 0.092); white.scale.set(1, 0.82, 0.55);
      head.add(white);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 12, 10), eyeMat);
      iris.position.set(side * 0.043, 0.013, 0.103); iris.scale.set(1, 1, 0.55);
      head.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), blackMat);
      pupil.position.set(side * 0.043, 0.013, 0.109); pupil.scale.set(1, 1, 0.6);
      head.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.position.set(side * 0.043 + 0.005, 0.019, 0.114);
      head.add(glint);
      // upper lash line
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.007, 0.01), blackMat);
      lash.position.set(side * 0.043, 0.036, 0.103); lash.rotation.z = -side * 0.12;
      head.add(lash);
      // brow
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.012), new THREE.MeshStandardMaterial({ color: 0x3a2a5a, roughness: 0.9 }));
      brow.position.set(side * 0.045, 0.058, 0.1); brow.rotation.z = -side * 0.16;
      head.add(brow);
      // soft rosy cheek
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe08a7a, roughness: 0.9, transparent: true, opacity: 0.35 }));
      cheek.position.set(side * 0.07, -0.02, 0.085); cheek.scale.set(1, 0.65, 0.4);
      head.add(cheek);
    }
    // Nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), skinMat);
    nose.position.set(0, -0.012, 0.112); nose.scale.set(0.85, 1, 1);
    head.add(nose);
    // Warm smile
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.0065, 6, 16, Math.PI * 0.78),
      new THREE.MeshStandardMaterial({ color: 0x9a4038, roughness: 0.6 })
    );
    smile.position.set(0, -0.032, 0.1);
    smile.rotation.z = Math.PI + Math.PI * 0.11;
    head.add(smile);

    // ----- Hair: cap + long wavy blue-purple ombre strands -----
    const rootCol = new THREE.Color(o.hairRoot);
    const midCol = new THREE.Color(o.hairMid);
    const tipCol = new THREE.Color(o.hairTip);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.5, metalness: 0.08 });
    const capGeo = new THREE.SphereGeometry(0.123, 20, 16);
    {
      // ombre on the hair cap: purple at the crown, blue lower down
      const cp = capGeo.attributes.position;
      const cc = new Float32Array(cp.count * 3);
      const c0 = new THREE.Color(o.hairRoot), c1 = new THREE.Color(o.hairMid), cT = new THREE.Color();
      for (let v = 0; v < cp.count; v++) {
        const t = Math.min(1, Math.max(0, (0.06 - cp.getY(v)) / 0.16));
        cT.copy(c0).lerp(c1, t);
        cc[v * 3] = cT.r; cc[v * 3 + 1] = cT.g; cc[v * 3 + 2] = cT.b;
      }
      capGeo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    }
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, 0.026, -0.022);
    cap.scale.set(1.06, 1.02, 1.06);
    cap.castShadow = true;
    head.add(cap);

    this.hairGroup = new THREE.Group();
    head.add(this.hairGroup);

    // Wavy ombre strand material (vertex colours from purple roots to blue tips)
    const strandMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08 });
    const H = CONFIG.character.hair;
    const rng = (() => { let s = 987654321; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    const cTmp = new THREE.Color();
    for (let i = 0; i < H.strands; i++) {
      // spread around the back and sides, leaving the whole face clear
      const span = Math.PI * 2 - 2.3; // 2.3 rad open at the front
      const ang = Math.PI + ((i / (H.strands - 1)) - 0.5) * span + (rng() - 0.5) * 0.1;
      const sx = Math.sin(ang), sz = Math.cos(ang);
      const rootR = 0.105 + rng() * 0.02;
      const len = H.length * (0.72 + rng() * 0.32) * (Math.abs(ang) > 1.9 ? 1 : 0.86);
      // root sits high on the scalp; long strands start from the sides and back
      const rootY = 0.06 + rng() * 0.03 - Math.abs(sx) * 0.02;
      const pts = [];
      const segs = 6;
      const wave = H.wave * (0.7 + rng() * 0.6);
      const phase = rng() * Math.PI * 2;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const y = rootY - t * len;
        const out = rootR + 0.055 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) + 0.03 * t;
        const wx = Math.sin(t * 6.0 + phase + i) * wave * (0.25 + t);
        const wz = Math.cos(t * 5.2 + phase * 1.3 + i * 0.7) * wave * (0.25 + t);
        pts.push(new THREE.Vector3(sx * out + wx, y, sz * out + wz - 0.02 * t));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = 0.021 + rng() * 0.011;
      const geo = new THREE.TubeGeometry(curve, 16, radius, 5, false);
      // vertex colours: purple at the roots → blue mid → bright blue-cyan tips
      const pos = geo.attributes.position;
      const colAttr = new Float32Array(pos.count * 3);
      for (let v = 0; v < pos.count; v++) {
        const y = pos.getY(v);
        const t = Math.min(1, Math.max(0, (rootY - y) / len));
        if (t < 0.45) cTmp.copy(rootCol).lerp(midCol, t / 0.45);
        else cTmp.copy(midCol).lerp(tipCol, (t - 0.45) / 0.55);
        colAttr[v * 3] = cTmp.r; colAttr[v * 3 + 1] = cTmp.g; colAttr[v * 3 + 2] = cTmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colAttr, 3));
      const mesh = new THREE.Mesh(geo, strandMat);
      mesh.castShadow = true;
      this.hairGroup.add(mesh);
    }
    // soft side-swept fringe: short strands that frame the face and stop above the brows
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const k = (i % 3) / 2;
      const x0 = side * (0.085 + k * 0.035);
      const pts = [
        new THREE.Vector3(x0 * 0.75, 0.12, 0.005),
        new THREE.Vector3(x0, 0.088, 0.072),
        new THREE.Vector3(x0 * 1.1, 0.06, 0.09),
        new THREE.Vector3(x0 * 1.16, 0.036, 0.088),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 8, 0.015, 5, false);
      const c0 = new THREE.Color(o.hairRoot).lerp(new THREE.Color(o.hairMid), 0.5 + k * 0.3);
      const cols = new Float32Array(geo.attributes.position.count * 3);
      for (let v = 0; v < geo.attributes.position.count; v++) { cols[v * 3] = c0.r; cols[v * 3 + 1] = c0.g; cols[v * 3 + 2] = c0.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const mesh = new THREE.Mesh(geo, strandMat);
      mesh.castShadow = true;
      this.hairGroup.add(mesh);
    }
    // wispy strands that fall beside the face, in front of the shoulders
    for (const side of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        const pts = [
          new THREE.Vector3(side * 0.1, 0.04, 0.03),
          new THREE.Vector3(side * 0.135, -0.1, 0.055),
          new THREE.Vector3(side * 0.15 + Math.sin(j * 2) * 0.02, -0.3, 0.085),
          new THREE.Vector3(side * 0.155, -0.52, 0.075),
          new THREE.Vector3(side * 0.165, -0.7, 0.06),
        ];
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 14, 0.018 + j * 0.004, 5, false);
        const cols = new Float32Array(geo.attributes.position.count * 3);
        const root = new THREE.Color(o.hairRoot).lerp(new THREE.Color(o.hairMid), 0.7);
        const tip = new THREE.Color(o.hairTip);
        const pos = geo.attributes.position;
        for (let v = 0; v < pos.count; v++) {
          const t = Math.min(1, Math.max(0, (0.04 - pos.getY(v)) / 0.74));
          cTmp.copy(root).lerp(tip, t);
          cols[v * 3] = cTmp.r; cols[v * 3 + 1] = cTmp.g; cols[v * 3 + 2] = cTmp.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        const mesh = new THREE.Mesh(geo, strandMat);
        mesh.castShadow = true;
        this.hairGroup.add(mesh);
      }
    }

    this.group.scale.setScalar(CONFIG.character.scale);
    scene.add(this.group);

    this.phase = 0;
    this.moveBlend = 0;
    this.time = 0;
  }

  // speed: metres per second (0 = standing still)
  update(dt, elapsed, speed) {
    this.time = elapsed;
    const moving = speed > 0.15 ? 1 : 0;
    this.moveBlend += (moving - this.moveBlend) * Math.min(1, dt * 8);
    const m = this.moveBlend;
    this.phase += dt * (2.2 + speed * 1.65) * (moving ? 1 : 0);

    const swing = Math.sin(this.phase) * 0.52 * m;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.x = -swing * 0.75;
    this.arms[1].rotation.x = swing * 0.75;
    // gentle arm sway when idle
    const idleSway = Math.sin(elapsed * 1.1) * 0.025 * (1 - m);
    this.arms[0].rotation.z = -0.14 - idleSway;
    this.arms[1].rotation.z = 0.14 + idleSway;
    // bob while walking, slow breathing while standing
    this.rig.position.y = Math.abs(Math.sin(this.phase)) * 0.035 * m + Math.sin(elapsed * 1.4) * 0.006 * (1 - m);
    this.head.rotation.z = Math.sin(elapsed * 0.5) * 0.025;
    this.head.rotation.x = Math.sin(elapsed * 0.37 + 1) * 0.02 - m * 0.04;
    // hair flows gently (a bit more when walking)
    const flow = CONFIG.character.hair.flow;
    this.hairGroup.rotation.x = Math.sin(elapsed * flow * 0.6) * 0.035 + Math.sin(this.phase * 0.5) * 0.03 * m;
    this.hairGroup.rotation.z = Math.sin(elapsed * flow * 0.45 + 0.7) * 0.03;
  }
}

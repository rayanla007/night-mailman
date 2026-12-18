// Drawn-style characters for the POV series: real proportions, sculpted head (jaw, ears, nose, brows),
// hair shells, clothes per outfit, hands with thumbs. Same API as the old makePerson.
import * as THREE from 'three';
import { toon, flat, add } from './pov.js';

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sph = (r, sx = 1, sy = 1, sz = 1, s = 22) => { const g = new THREE.SphereGeometry(r, s, Math.round(s * 0.75)); g.scale(sx, sy, sz); return g; };
const cap = (r, len, s = 14) => new THREE.CapsuleGeometry(r, len, 5, s);
function limbG(r0, r1, len, seg = 16) {
  const g = new THREE.CapsuleGeometry(1, len, 6, seg); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = Math.max(0, Math.min(1, (len / 2 - y) / len)); const r = r0 + (r1 - r0) * k; p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); p.setY(i, y > len / 2 ? len / 2 + (y - len / 2) * r0 : y < -len / 2 ? -len / 2 + (y + len / 2) * r1 : y); }
  g.translate(0, -len / 2, 0); g.computeVertexNormals(); return g;
}
function torsoG(w, d, h, bot, prof) {
  const g = new THREE.CapsuleGeometry(1, 3, 10, 24); const p = g.attributes.position;
  const L = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, a] = pts[i - 1], [t1, b] = pts[i]; const k = (t - t0) / (t1 - t0); const e = k * k * (3 - 2 * k); return a + (b - a) * e; } return pts[pts.length - 1][1]; };
  const WP = prof || [[0, 0.98], [0.25, 0.86], [0.62, 1.02], [0.86, 1.06], [1, 0.95]], DP = [[0, 0.95], [0.25, 0.88], [0.6, 1.05], [0.85, 0.95], [1, 0.9]];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 1.5) y = 1.5 + (y - 1.5) * 0.42; else if (y < -1.5) y = -1.5 + (y + 1.5) * 0.3; const t = (y + 1.8) / 3.42; p.setXYZ(i, x * w * L(WP, t), bot + t * h, z * d * L(DP, t) * (z > 0 ? 1 : 0.92)); }
  g.computeVertexNormals(); return g;
}
// head: unit dir -> point
function headPt(v, R, kid) {
  let x = v.x * R * 0.9, y = v.y * R * 1.1, z = v.z * R;
  const low = sstep(0.0, -1.0, v.y); x *= 1 - (kid ? 0.14 : 0.2) * low; z *= 1 - 0.08 * low * Math.max(0, -v.z);
  z += R * 0.06 * Math.max(0, v.z) * sstep(-0.2, -0.75, v.y) * sstep(-1, -0.7, v.y) ; // chin
  z -= R * 0.06 * Math.max(0, -v.z) * sstep(0.2, 0.9, v.y) * -1; // back of skull
  return new THREE.Vector3(x, y, z);
}
function shaped(fn, seg = 40) { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const q = fn(v); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }

const FACE = { // browY, browTilt(inner up +), mouthOpen, smile, eyeScale
  neutral: [0, 0, 0.1, 0.1, 1], scared: [0.035, 0.45, 0.45, -0.4, 1.15], angry: [-0.025, -0.5, 0.2, -0.5, 0.9], shout: [0.005, -0.35, 1, -0.2, 1],
  happy: [0.02, 0.05, 0.35, 1, 0.95], shocked: [0.045, 0.3, 0.9, -0.3, 1.22], worried: [0.025, 0.55, 0.15, -0.6, 1.05],
};

export function makePerson(o = {}) {
  const opt = Object.assign({ skin: '#e8b48c', hair: '#2a1d16', hairStyle: 'short', top: '#2b2d38', pants: '#22242e', shoes: '#15151a', scale: 1, kid: false, mustache: false, outfit: 'casual' }, o);
  const kid = opt.kid;
  const root = new THREE.Group(); const body = new THREE.Group(); body.scale.setScalar(opt.scale); root.add(body);
  const J = {}; const piv = (n, p, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); J[n] = g; return g; };
  const skC = new THREE.Color(opt.skin);
  const mS = toon(opt.skin), mSd = toon(skC.clone().multiplyScalar(0.82).getStyle()), mT = toon(opt.top), mP = toon(opt.pants), mH = toon(opt.hair), mShoe = toon(opt.shoes);
  const THIGH = kid ? 0.33 : 0.44, SHIN = kid ? 0.32 : 0.42, HIPY = THIGH + SHIN + 0.07, TOR = kid ? 0.42 : 0.52, TW = kid ? 0.14 : 0.17, TD = kid ? 0.09 : 0.105;
  const hips = piv('hips', body, 0, HIPY);
  add(hips, sph(0.15, kid ? 0.9 : 1.08, 0.55, 0.72), mP);
  if (opt.outfit !== 'hoodie') add(hips, new THREE.TorusGeometry(TW * 0.92, 0.014, 6, 28), toon('#2a2220'), 0, 0.05, 0, { ink: 0.5 }).rotation.x = Math.PI / 2;
  const waist = piv('waist', hips, 0, 0.05);
  const BOT = opt.outfit === 'suit' || opt.outfit === 'hoodie' ? -0.12 : -0.05;
  add(waist, torsoG(TW, TD, TOR - BOT + 0.02, BOT), mT);
  const fz = TD * 1.05;
  // ---- outfit details ----
  if (opt.outfit === 'suit') {
    const vs = new THREE.Shape(); vs.moveTo(-0.055, 0); vs.lineTo(0.055, 0); vs.lineTo(0, -0.22); vs.closePath();
    const v = add(waist, new THREE.ShapeGeometry(vs), flat('#f2f2f2'), 0, TOR - 0.005, fz + 0.004, { ink: false }); v.rotation.x = -0.28;
    const tie = add(waist, new THREE.CylinderGeometry(0.014, 0.024, 0.2, 4, 1), toon('#141418'), 0, TOR - 0.12, fz + 0.016, { ink: 0.5 }); tie.rotation.set(-0.28, Math.PI / 4, 0); tie.scale.set(1, 1, 0.35);
    for (const sx of [-1, 1]) { const l = add(waist, new THREE.BoxGeometry(0.05, 0.24, 0.012), mT, sx * 0.045, TOR - 0.12, fz + 0.012); l.rotation.set(-0.28, 0, sx * 0.32); }
    add(waist, sph(0.009, 1, 1, 0.5), toon('#2a2a30'), 0, 0.13, fz - 0.003, { ink: 0.5 });
  } else if (opt.outfit === 'hoodie') {
    const hood = add(waist, new THREE.TorusGeometry(0.085, 0.045, 10, 22), mT, 0, TOR + 0.0, -0.035); hood.rotation.x = Math.PI / 2 - 0.35; hood.scale.set(1.15, 1, 1);
    for (const sx of [-1, 1]) add(waist, cap(0.006, 0.1), flat('#f4f4f4'), sx * 0.03, TOR - 0.09, fz + 0.008, { ink: 0.4 });
    add(waist, new THREE.BoxGeometry(0.2, 0.1, 0.02), mT, 0, 0.06, fz - 0.006, { ink: 1 });
    add(hips, new THREE.TorusGeometry(TW * 0.98, 0.022, 6, 24), mT, 0, 0.02, 0, { ink: 0.7 }).rotation.x = Math.PI / 2;
  } else if (opt.outfit === 'uniform') {
    for (let k = 0; k < 3; k++) add(waist, sph(0.009, 1, 1, 0.5), toon('#e8c050'), 0.03, 0.1 + k * 0.1, fz - 0.002 - k * 0.002, { ink: 0.4 });
    add(waist, new THREE.BoxGeometry(0.05, 0.016, 0.006), toon('#e8c050'), -0.07, TOR - 0.15, fz - 0.004, { ink: 0.4 });
  } else {
    add(waist, new THREE.TorusGeometry(0.065, 0.016, 8, 22), mT, 0, TOR - 0.01, 0.0, { ink: 0.6 }).rotation.x = Math.PI / 2 - 0.2;
  }
  // ---- neck + head ----
  const neck = piv('neck', waist, 0, TOR - 0.01);
  add(neck, limbG(0.045, 0.05, 0.08), mS, 0, 0.085, -0.005, { ink: false });
  if (opt.outfit === 'suit' || opt.outfit === 'uniform') add(neck, new THREE.CylinderGeometry(0.055, 0.062, 0.04, 20, 1, true), toon(opt.outfit === 'suit' ? '#f2f2f2' : '#f4efe6', { side: THREE.DoubleSide }), 0, 0.0, 0.004, { ink: 0.5 }).rotation.x = -0.2;
  const head = piv('head', neck, 0, 0.14, 0.012);
  const HR = kid ? 0.128 : 0.118;
  add(head, shaped(v => headPt(v, HR, kid)), mS);
  for (const sx of [-1, 1]) { const ear = add(head, sph(0.026, 0.45, 1.0, 0.75), mS, sx * HR * 0.9, -HR * 0.05, -HR * 0.08); ear.rotation.y = sx * 0.3; add(ear, sph(0.012, 0.5, 0.8, 0.6), mSd, sx * 0.004, 0, 0.004, { ink: false }); }
  // nose
  const nose = add(head, cap(HR * 0.08, HR * 0.22), mS, 0, -HR * 0.08, HR * 0.98, { ink: 0.8 }); nose.rotation.x = 0.5;
  add(head, sph(HR * 0.11, 1.15, 0.9, 1), mS, 0, -HR * 0.2, HR * 1.02, { ink: 0.8 });
  // eyes
  const eyes = [], pupils = [], lids = [];
  const whiteM = flat('#ffffff'), pupilM = flat('#111015'), closedM = flat('#1a1418');
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * HR * 0.34, HR * 0.15, HR * 0.86); head.add(eg);
    const e = add(eg, sph(HR * 0.22, 0.85, 1.12, 0.45), whiteM, 0, 0, 0, { ink: 0.8 });
    const p = add(eg, sph(HR * 0.095, 1, 1.1, 0.5), pupilM, 0, -HR * 0.02, HR * 0.075, { ink: false }); p.userData.noEdge = true;
    const lid = add(eg, new THREE.SphereGeometry(HR * 0.235, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mS, 0, 0, 0, { ink: 0.6 }); lid.scale.set(0.87, 1.14, 0.5);
    eyes.push(e); pupils.push(p); lids.push(lid);
  }
  const brows = [-1, 1].map(sx => { const b = add(head, cap(HR * 0.05, HR * 0.3, 8), flat(opt.browColor || opt.hair === '#c8a060' ? '#8a6a3a' : '#1e1612'), sx * HR * 0.36, HR * 0.47, HR * 0.86, { ink: false }); b.rotation.z = Math.PI / 2; b.userData.sx = sx; return b; });
  // mouth
  const mouthG = new THREE.Group(); mouthG.position.set(0, -HR * 0.46, HR * 0.88); head.add(mouthG);
  const mouth = add(mouthG, sph(HR * 0.2, 1.35, 0.55, 0.3), flat('#4a1418'), 0, 0, 0, { ink: 0.7 });
  const teeth = add(mouthG, sph(HR * 0.16, 1.35, 0.22, 0.25), flat('#ffffff'), 0, HR * 0.05, HR * 0.03, { ink: false });
  const tongue = add(mouthG, sph(HR * 0.11, 1.3, 0.45, 0.25), flat('#d8505a'), 0, -HR * 0.05, HR * 0.025, { ink: false });
  if (opt.mustache) add(head, cap(HR * 0.07, HR * 0.45, 8), toon(opt.hair), 0, -HR * 0.3, HR * 0.95, { ink: 0.6 }).rotation.z = Math.PI / 2;
  // hair shell
  const hairline = { short: [0.5, 0.05, -0.45], long: [0.48, -0.1, -0.7], bun: [0.5, 0.0, -0.5], curly: [0.42, 0.05, -0.4], ponytail: [0.5, 0.0, -0.5] }[opt.hairStyle];
  if (hairline) {
    const [front, side, back] = hairline;
    const vol = opt.hairStyle === 'curly' ? 0.03 : opt.hairStyle === 'short' ? 0.012 : 0.016;
    const g = shaped(v => { const zf = v.z; const thr = zf > 0 ? side + (front - side) * zf : side + (back - side) * -zf; const p = headPt(v, HR, kid); const n = p.clone().normalize();
      if (v.y < thr) return p.multiplyScalar(0.9); const k = sstep(thr, thr + 0.12, v.y); return p.addScaledVector(n, (0.006 + vol * sstep(0.0, 1.0, v.y)) * k + 0.002); }, 44);
    add(head, g, mH);
    if (opt.hairStyle === 'short' || opt.hairStyle === 'curly') add(head, sph(HR * 0.5, 1.4, 0.45, 0.6), mH, HR * 0.15, HR * 0.78, HR * 0.55).rotation.z = -0.25;
    if (opt.hairStyle === 'long') { add(head, cap(HR * 0.82, HR * 0.9), mH, 0, -HR * 0.55, -HR * 0.38).scale.set(1.1, 1, 0.55); for (const sx of [-1, 1]) add(head, cap(HR * 0.2, HR * 0.9), mH, sx * HR * 0.85, -HR * 0.45, HR * 0.1).rotation.z = sx * 0.1; }
    if (opt.hairStyle === 'bun') add(head, sph(HR * 0.42), mH, 0, HR * 0.75, -HR * 0.7);
    if (opt.hairStyle === 'ponytail') { add(head, sph(HR * 0.15), mH, 0, HR * 0.4, -HR * 1.0); add(head, cap(HR * 0.22, HR * 0.9), mH, 0, -HR * 0.2, -HR * 1.1).rotation.x = 0.25; }
    if (opt.hairStyle === 'curly') for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + (i % 5) * 0.12; const v = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.9 - 0.05); v.y = Math.sqrt(Math.max(0.05, 1 - v.x * v.x - v.z * v.z)); v.normalize(); const p = headPt(v, HR, kid).multiplyScalar(1.12); add(head, sph(HR * 0.17), mH, p.x, p.y, p.z, { ink: 0.6 }); }
  }
  if (opt.earpiece) { add(head, sph(0.01), flat('#d8d8e0'), -HR * 0.92, -HR * 0.05, 0, { ink: 0.4 }); const coil = add(head, new THREE.CylinderGeometry(0.003, 0.003, 0.18, 5), flat('#d8d8e0'), -HR * 0.92, -HR * 0.8, -0.03, { ink: false }); coil.rotation.x = 0.2; }
  // ---- arms ----
  const UA = kid ? 0.22 : 0.28, FA = kid ? 0.2 : 0.25;
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const sh = piv('shoulder' + n, waist, sx * (TW - 0.025), TOR - 0.06);
    add(sh, sph(0.055, 1, 0.95, 1), mT, 0, -0.005, 0);
    add(sh, limbG(0.05, 0.043, UA - 0.02), mT, 0, -0.01, 0);
    const el = piv('elbow' + n, sh, 0, -UA);
    add(el, limbG(0.043, 0.036, FA - 0.03), mT, 0, 0, 0);
    const wr = piv('wrist' + n, el, 0, -FA);
    add(wr, sph(0.032, 0.8, 1.1, 0.48), mS, 0, -0.035, 0, { ink: 0.8 });
    const fg = add(wr, sph(0.03, 0.85, 0.9, 0.42), mS, 0, -0.072, 0.004, { ink: 0.6 });
    const th = add(wr, cap(0.011, 0.03, 8), mS, sx * -0.028, -0.04, 0.012, { ink: 0.6 }); th.rotation.set(0.4, 0, sx * 0.55);
  }
  // ---- legs ----
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const hp = piv('hip' + n, hips, sx * (kid ? 0.07 : 0.09), -0.02);
    add(hp, limbG(kid ? 0.062 : 0.075, kid ? 0.05 : 0.058, THIGH), mP, 0, 0, 0);
    const kn = piv('knee' + n, hp, 0, -THIGH);
    add(kn, limbG(kid ? 0.05 : 0.058, kid ? 0.042 : 0.046, SHIN - 0.01), mP, 0, 0, 0);
    const an = piv('ankle' + n, kn, 0, -SHIN);
    add(an, sph(0.05, 0.95, 0.62, 1.85), mShoe, 0, -0.03, 0.04);
    add(an, sph(0.052, 1.0, 0.16, 1.9), toon(opt.sole || '#e8e4dc'), 0, -0.055, 0.04, { ink: 0.6 });
  }
  let state = { face: 'neutral', look: [0, 0], open: 0, asleep: false };
  function apply() {
    const f = FACE[state.face] || FACE.neutral;
    eyes.forEach(e => { e.scale.set(1, f[4], 1); e.material = state.asleep ? closedM : whiteM; });
    lids.forEach(l => { l.rotation.x = state.asleep ? 0.05 : -0.55 - (f[4] - 1) * 1.6; l.visible = true; });
    pupils.forEach(p => { p.visible = !state.asleep; p.position.x = state.look[0] * HR * 0.08; p.position.y = -HR * 0.02 + state.look[1] * HR * 0.09; p.scale.setScalar(f[4] > 1.1 ? 0.78 : 1); });
    brows.forEach(b => { const sx = b.userData.sx; b.position.y = HR * 0.47 + f[0] * HR * 2.2; b.rotation.z = Math.PI / 2 - sx * f[1] * 0.6; });
    const open = state.asleep ? 0.05 : Math.max(state.open, f[2] * 0.5);
    mouth.scale.set(1 + 0.25 * Math.max(0, f[3]) - 0.15 * open, 0.3 + open * 1.7, 1);
    teeth.visible = open > 0.25; tongue.visible = open > 0.45; tongue.position.y = -HR * 0.05 - open * HR * 0.08;
    mouthG.rotation.z = 0; mouthG.position.y = -HR * 0.46 - open * HR * 0.05;
  }
  apply();
  const SITY = 0.55 - HIPY;
  return {
    group: root, J, body, head,
    face(n) { state.face = n; apply(); }, look(x, y) { state.look = [x, y]; apply(); }, talk(k) { state.open = k; apply(); }, sleep(b) { state.asleep = b; apply(); },
    pose(p = {}) { for (const g of Object.values(J)) g.rotation.set(0, 0, 0); hips.position.y = HIPY + (p.hipsY || 0); for (const [k, v] of Object.entries(p)) if (J[k] && Array.isArray(v)) J[k].rotation.set(...v); },
    sit() { this.pose({ hipsY: SITY, hipL: [-1.5, 0, 0.05], hipR: [-1.5, 0, -0.05], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderL: [-0.3, 0, 0.1], shoulderR: [-0.3, 0, -0.1], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0] }); },
    walk(t, sp = 7) { const s = Math.sin(t * sp); this.pose({ hipL: [s * 0.45, 0, 0], hipR: [-s * 0.45, 0, 0], kneeL: [Math.max(0, -s) * 0.7, 0, 0], kneeR: [Math.max(0, s) * 0.7, 0, 0], shoulderL: [-s * 0.4, 0, 0.08], shoulderR: [s * 0.4, 0, -0.08], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipsY: Math.abs(Math.cos(t * sp)) * 0.025 }); },
    SITY,
  };
}

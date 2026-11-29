// Realistic-proportion clay figurines (the "sculpted figurine" look): sculpted head with
// nose / brow ridge / cheekbones / jaw, glossy iris eyes with lids, tube lips, sculpted hair,
// slim teen body in blazer/shirt/tie. Same API + joint names as makeClayKid.
import * as THREE from 'three';
import { clay, crestTex } from './clay.js';

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (v, c, s) => { const dx = v.x - c[0], dy = v.y - c[1], dz = v.z - c[2]; return Math.exp(-(dx * dx + dy * dy + dz * dz) / (s * s)); };
const nrm = (a) => { const l = Math.hypot(...a); return a.map(x => x / l); };

// head shape: unit direction -> point (metres, head centre origin, facing +z)
const HW = 0.08, HH = 0.104, HD = 0.1;
function headShape(v, o = {}) {
  let x = v.x * HW, y = v.y * HH, z = v.z * HD;
  // jaw taper + chin
  const low = sstep(0.05, -0.95, v.y);
  x *= 1 - 0.16 * low * (1 - 0.2 * Math.max(0, v.z)) - 0.12 * Math.pow(low, 3);
  y *= 1 - 0.06 * low;
  z *= 1 - 0.12 * low * Math.max(0, -v.z);
  // cranium bulge at the back/top, flatter temples
  z -= 0.012 * sstep(0.0, 0.7, v.y) * Math.max(0, -v.z);
  x *= 1 - 0.06 * sstep(0.2, 0.6, v.y) * (1 - Math.abs(v.z));
  // face flattening (front plane), then features
  const front = Math.max(0, v.z);
  z -= 0.012 * front * front * (1 - Math.abs(v.y));
  const brow = gauss(v, [0, 0.33, 0.94], 0.33) * 0.008 + gauss(v, [0.32, 0.3, 0.88], 0.22) * 0.004 + gauss(v, [-0.32, 0.3, 0.88], 0.22) * 0.004;
  const sockets = (gauss(v, [0.34, 0.16, 0.92], 0.17) + gauss(v, [-0.34, 0.16, 0.92], 0.17)) * -0.007;
  const cheek = (gauss(v, [0.58, -0.08, 0.78], 0.25) + gauss(v, [-0.58, -0.08, 0.78], 0.25)) * 0.006 * (o.cheek ?? 1);
  const muzzle = gauss(v, [0, -0.38, 0.93], 0.3) * 0.009;
  const chin = gauss(v, [0, -0.78, 0.6], 0.38) * 0.006 * (o.chin ?? 1);
  const jaw = (gauss(v, [0.6, -0.6, 0.45], 0.3) + gauss(v, [-0.6, -0.6, 0.45], 0.3)) * 0.006;
  const mouthRecess = gauss(v, [0, -0.4, 0.92], 0.09) * -0.002;
  const d = brow + sockets + cheek + muzzle + chin + jaw + mouthRecess;
  const n = new THREE.Vector3(x / (HW * HW), y / (HH * HH), z / (HD * HD)).normalize();
  return new THREE.Vector3(x, y, z).addScaledVector(n, d);
}
function shapedSphere(fn, seg = 96) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const q = fn(v, i); p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); return g;
}
// point on head surface for a unit-ish direction (dx, dy) on the face, plus push along the normal
function hp(dx, dy, push = 0, dz) { const d = nrm([dx, dy, dz ?? Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy))]); const v = new THREE.Vector3(...d); const p = headShape(v); const q = headShape(new THREE.Vector3(...nrm([d[0], d[1], d[2] + 0.02]))); return p.addScaledVector(v, push); }

// eye texture: equirect, iris centred on +z (u = 0.25)
const eyeTexCache = {};
function eyeTex(iris = '#4a2c18') {
  if (eyeTexCache[iris]) return eyeTexCache[iris];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#f4efe8'; x.fillRect(0, 0, 512, 256);
  const g0 = x.createRadialGradient(128, 128, 10, 128, 128, 200); g0.addColorStop(0, 'rgba(0,0,0,0)'); g0.addColorStop(1, 'rgba(200,120,110,0.35)'); x.fillStyle = g0; x.fillRect(0, 0, 512, 256);
  const R = 0.5 / (2 * Math.PI) * 512; // iris angular radius 0.5 rad
  const gi = x.createRadialGradient(128, 128, R * 0.2, 128, 128, R); gi.addColorStop(0, new THREE.Color(iris).offsetHSL(0, 0, 0.12).getStyle()); gi.addColorStop(0.75, iris); gi.addColorStop(1, '#140c08');
  x.fillStyle = gi; x.beginPath(); x.arc(128, 128, R, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,230,190,0.18)'; x.lineWidth = 1.5; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; x.beginPath(); x.moveTo(128 + Math.cos(a) * R * 0.42, 128 + Math.sin(a) * R * 0.42); x.lineTo(128 + Math.cos(a) * R * 0.9, 128 + Math.sin(a) * R * 0.9); x.stroke(); }
  x.fillStyle = '#060404'; x.beginPath(); x.arc(128, 128, R * 0.4, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; eyeTexCache[iris] = t; return t;
}

const FACES = {
  neutral: { lid: 0.36, brow: 0, browIn: 0, mw: 1, mo: 0, smile: 0.1 },
  smile: { lid: 0.26, brow: 0.002, browIn: 0.05, mw: 1.18, mo: 0.25, smile: 1, low: 0.18 },
  smirk: { lid: 0.24, brow: 0.001, browIn: -0.12, mw: 1.05, mo: 0, smile: 0.7, side: 1, low: 0.1 },
  surprised: { lid: 0.6, brow: 0.008, browIn: 0.12, mw: 0.8, mo: 0.55, smile: 0 },
  shocked: { lid: 0.68, brow: 0.01, browIn: 0.25, mw: 0.9, mo: 0.95, smile: -0.4 },
  annoyed: { lid: 0.14, brow: -0.004, browIn: -0.45, mw: 0.92, mo: 0, smile: -0.5 },
  worried: { lid: 0.42, brow: 0.004, browIn: 0.5, mw: 0.92, mo: 0.08, smile: -0.6 },
  sheepish: { lid: 0.28, brow: 0.003, browIn: 0.4, mw: 1.05, mo: 0.05, smile: 0.55, side: -1, low: 0.1 },
  stern: { lid: 0.2, brow: -0.003, browIn: -0.32, mw: 1, mo: 0, smile: -0.25 },
  dazed: { lid: 0.08, brow: 0.003, browIn: 0.25, mw: 0.85, mo: 0.35, smile: -0.1, cross: 1 },
};

function addM(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
const sphG = (r, sx = 1, sy = 1, sz = 1, seg = 24) => { const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)); g.scale(sx, sy, sz); return g; };
const capG = (r, len, seg = 18) => new THREE.CapsuleGeometry(r, len, 6, seg);
// tapered limb: capsule whose radius goes r0 (top) -> r1 (bottom), hanging down from origin
function limbG(r0, r1, len, seg = 20) {
  const g = new THREE.CapsuleGeometry(1, len, 8, seg); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = Math.max(0, Math.min(1, (len / 2 - y) / len)); const r = r0 + (r1 - r0) * k; p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); p.setY(i, y > len / 2 ? len / 2 + (y - len / 2) * r0 : y < -len / 2 ? -len / 2 + (y + len / 2) * r1 : y); }
  g.translate(0, -len / 2, 0); g.computeVertexNormals(); return g;
}
// torso: deformed capsule, wider chest/shoulders, narrower waist, flattened front/back
function torsoG(w, d, h, o = {}) {
  const g = new THREE.CapsuleGeometry(1, 1, 10, 28); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const yn = Math.max(-1, Math.min(1, y / 1.5)); // -1 bottom .. 1 top
    const chest = 1 + 0.16 * Math.exp(-Math.pow((yn - 0.45) / 0.35, 2)) - 0.1 * Math.exp(-Math.pow((yn + 0.15) / 0.35, 2)) + (o.belly || 0) * Math.exp(-Math.pow((yn + 0.2) / 0.4, 2));
    const top = yn > 0.7 ? 1 - (yn - 0.7) * 0.9 : 1;
    p.setXYZ(i, x * w * chest * top, (y / 1.5) * h / 2, z * d * (1 + 0.1 * Math.exp(-Math.pow((yn - 0.35) / 0.3, 2))) * top * (z > 0 ? 1.05 : 0.95));
  }
  g.computeVertexNormals(); return g;
}
function torsoG2(w, d, h, bot) {
  const g = new THREE.CapsuleGeometry(1, 3, 12, 32); const p = g.attributes.position;
  const lerpT = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, a] = pts[i - 1], [t1, b] = pts[i]; const k = (t - t0) / (t1 - t0); const e = k * k * (3 - 2 * k); return a + (b - a) * e; } return pts[pts.length - 1][1]; };
  const WP = [[0, 0.98], [0.22, 0.88], [0.62, 1.04], [0.86, 1.07], [1, 1.0]], DP = [[0, 0.95], [0.22, 0.9], [0.6, 1.07], [0.85, 0.95], [1, 0.9]];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 1.5) y = 1.5 + (y - 1.5) * 0.42; else if (y < -1.5) y = -1.5 + (y + 1.5) * 0.25;
    const t = (y + 1.75) / 3.38;
    p.setXYZ(i, x * w * lerpT(WP, t), bot + t * h, z * d * lerpT(DP, t) * (z > 0 ? 1.0 : 0.93));
  }
  g.computeVertexNormals(); return g;
}
const skinMat = (c, o = {}) => clay(c, { roughness: 0.58, bumpScale: 0.25, ...o });

export function makeRealKid(o = {}) {
  const opt = Object.assign({ name: 'Kid', skin: '#b07a52', hair: 'short', hairColor: '#1b1410', iris: '#3a2214', scale: 1, outfit: 'uniform', tall: 1, build: 1, beard: 0, tipColor: '#d8a24a', lipColor: null }, o);
  const root = new THREE.Group(); root.name = opt.name;
  const body = new THREE.Group(); body.scale.setScalar(opt.scale); root.add(body);
  const J = {}; const pivot = (n, parent, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[n] = g; return g; };
  const skinC = new THREE.Color(opt.skin);
  const mSkin = skinMat(opt.skin), mSkinD = skinMat(skinC.clone().multiplyScalar(0.82).getStyle()), mLip = skinMat(opt.lipColor || skinC.clone().lerp(new THREE.Color('#7a2a2a'), 0.28).multiplyScalar(0.85).getStyle(), { roughness: 0.45 });
  const coach = opt.outfit === 'tracksuit', pe = opt.outfit === 'pe';
  const mBlazer = clay(coach ? '#c8302a' : '#1c2552', { roughness: 0.85 }), mShirt = clay('#f3f1ec', { roughness: 0.8 }), mPants = clay(coach ? '#c8302a' : '#5d626e', { roughness: 0.85 }),
    mShoe = clay(coach ? '#f2f2f2' : '#141418', { roughness: coach ? 0.7 : 0.35 }), mTie = clay('#e8552e', { roughness: 0.6 }), mStripe = clay('#ffffff'), mSole = clay('#e8e4dc');
  const mTop = coach ? mBlazer : pe ? mShirt : mBlazer;
  const T = opt.tall, B = opt.build;
  const THIGH = 0.41 * T, SHIN = 0.4 * T, HIPY = THIGH + SHIN + 0.075;
  const hips = pivot('hips', body, 0, HIPY);
  addM(hips, sphG(0.15, 1.08 * B, 0.55, 0.74), mPants, 0, 0.0, 0);
  const waist = pivot('waist', hips, 0, 0.06);
  const TOR = 0.5 * T, TW = 0.165 * B, TD = 0.108 * B, BOT = pe ? -0.04 : -0.14;
  const fz = TD * 1.07; // front surface z at the chest
  addM(waist, torsoG2(TW, TD, TOR - BOT + 0.02, BOT), mTop);
  if (!pe && !coach) {
    // shirt V + tie + lapel edges + buttons + crest
    const vs = new THREE.Shape(); vs.moveTo(-0.062, 0); vs.lineTo(0.062, 0); vs.lineTo(0, -0.2); vs.closePath();
    const v = addM(waist, new THREE.ShapeGeometry(vs), mShirt, 0, TOR - 0.015, fz + 0.002); v.rotation.x = -0.32; v.castShadow = false;
    for (const sx of [-1, 1]) { const e = addM(waist, new THREE.BoxGeometry(0.014, 0.22, 0.008), mBlazer, sx * 0.034, TOR - 0.115, fz + 0.012); e.rotation.set(-0.3, 0, sx * 0.3); }
    const tie = addM(waist, new THREE.CylinderGeometry(0.014, 0.024, 0.19, 4, 1), mTie, 0, TOR - 0.12, fz + 0.012); tie.rotation.set(-0.3, Math.PI / 4, 0); tie.scale.set(1, 1, 0.35);
    addM(waist, sphG(0.016, 1, 0.8, 0.6), mTie, 0, TOR - 0.022, fz - 0.012);
    for (let k = 0; k < 2; k++) addM(waist, sphG(0.008, 1, 1, 0.5), clay('#0c1030'), 0, 0.1 + k * 0.075, fz - 0.004 - k * 0.002);
    const crest = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshStandardMaterial({ map: crestTex(256), transparent: true, roughness: 0.7 })); crest.position.set(-0.085, TOR - 0.16, fz - 0.004); crest.rotation.set(-0.2, -0.32, 0); waist.add(crest);
    const pocket = addM(waist, new THREE.BoxGeometry(0.07, 0.008, 0.01), mBlazer, 0.085, 0.07, fz - 0.012); pocket.rotation.y = 0.35;
  } else if (coach) {
    for (const sx of [-1, 1]) { const st = addM(waist, new THREE.BoxGeometry(0.012, 0.3, 0.012), mStripe, sx * (TW + 0.002), TOR / 2 + 0.02, 0.0); }
    addM(waist, new THREE.BoxGeometry(0.006, TOR * 0.85, 0.006), clay('#e8e8e8', { metalness: 0.6, roughness: 0.3 }), 0, TOR * 0.45, fz + 0.001).rotation.x = -0.12;
    addM(waist, new THREE.CylinderGeometry(0.068, 0.078, 0.05, 24, 1, true), clay('#c8302a', { roughness: 0.85, side: THREE.DoubleSide }), 0, TOR + 0.01, 0.0);
    const wh = addM(waist, capG(0.01, 0.026), clay('#c8cdd8', { metalness: 0.7, roughness: 0.25 }), 0.03, TOR - 0.2, fz + 0.01); wh.rotation.z = Math.PI / 2;
    const cord = addM(waist, new THREE.TorusGeometry(0.06, 0.0025, 6, 30, Math.PI), clay('#1a1a1a'), 0.0, TOR - 0.14, fz - 0.01); cord.rotation.set(-0.3, 0, Math.PI);
  } else {
    const tie = addM(waist, new THREE.CylinderGeometry(0.014, 0.024, 0.26, 4, 1), mTie, 0, TOR - 0.15, fz + 0.008); tie.rotation.set(-0.25, Math.PI / 4, 0); tie.scale.set(1, 1, 0.35);
    addM(waist, sphG(0.016, 1, 0.8, 0.6), mTie, 0, TOR - 0.022, fz - 0.012);
  }
  // neck + head
  const neck = pivot('neck', waist, 0, TOR - 0.01);
  addM(neck, limbG(0.047, 0.05, 0.08), mSkin, 0, 0.085, -0.005);
  if (!coach) { const col = addM(neck, new THREE.CylinderGeometry(0.058, 0.066, 0.045, 24, 1, true), clay('#f3f1ec', { roughness: 0.8, side: THREE.DoubleSide }), 0, -0.005, 0.004); col.rotation.x = -0.22; }
  const head = new THREE.Group(); head.position.set(0, 0.125, 0.012); neck.add(head); J.head = head;
  const HS = 1.28; // figurine heads are a little large
  const H = new THREE.Group(); H.scale.setScalar(HS); head.add(H);
  // vertex colours: cheeks, sockets, stubble
  const headGeo = shapedSphere(v => headShape(v, { chin: opt.chin, cheek: opt.cheek }));
  { const p = headGeo.attributes.position, n = p.count, col = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color();
    const red = new THREE.Color('#c0503c'), dark = skinC.clone().multiplyScalar(0.7), stub = new THREE.Color(opt.hairColor);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize(); c.setRGB(1, 1, 1);
      const ck = gauss(v, [0.55, -0.15, 0.8], 0.3) + gauss(v, [-0.55, -0.15, 0.8], 0.3);
      let r = 1, g = 1, b = 1; r -= 0.0; g -= 0.07 * ck; b -= 0.07 * ck;
      const so = gauss(v, [0.34, 0.14, 0.92], 0.16) + gauss(v, [-0.34, 0.14, 0.92], 0.16); r -= 0.12 * so; g -= 0.14 * so; b -= 0.12 * so;
      if (opt.beard) { const bd = sstep(-0.1, -0.45, v.y) * sstep(0.1, 0.5, v.z + 0.4) * (1 - gauss(v, [0, -0.4, 0.92], 0.12)); const k = bd * opt.beard; const sc = new THREE.Color(opt.hairColor); r = r * (1 - k) + k * sc.r / Math.max(0.05, skinC.r); g = g * (1 - k) + k * sc.g / Math.max(0.05, skinC.g); b = b * (1 - k) + k * sc.b / Math.max(0.05, skinC.b); }
      col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; }
    headGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  addM(H, headGeo, skinMat(opt.skin, { vertexColors: true }));
  // ears
  for (const sx of [-1, 1]) { const ear = addM(H, sphG(0.017, 0.5, 1.45, 1.05), mSkin, sx * 0.077, 0.008, -0.004); ear.rotation.y = sx * 0.4; addM(ear, sphG(0.009, 0.4, 1.2, 0.8), mSkinD, sx * 0.004, 0, 0.002); }
  // nose: bridge + tip + wings
  const nb = hp(0, 0.05, -0.001), nt = hp(0, -0.2, 0.0);
  const bridge = addM(H, capG(0.0068, 0.03), mSkin, 0, (nb.y + nt.y) / 2 + 0.004, nb.z + 0.003); bridge.rotation.x = 0.36;
  addM(H, sphG(0.0105, 1.1, 0.95, 1), mSkin, 0, nt.y + 0.003, nt.z + 0.0095);
  for (const sx of [-1, 1]) addM(H, sphG(0.0078 * (opt.noseW || 1), 1.0, 0.85, 0.9), mSkin, sx * 0.0105 * (opt.noseW || 1), nt.y - 0.0005, nt.z + 0.004);
  addM(H, sphG(0.009, 1.4, 0.45, 0.6), mSkinD, 0, nt.y - 0.0045, nt.z + 0.005);
  // eyes
  const eyes = [], lidsU = [], lidsL = [], brows = [];
  const mEye = new THREE.MeshStandardMaterial({ map: eyeTex(opt.iris), roughness: 0.12, metalness: 0 });
  const ER = 0.0135;
  for (const sx of [-1, 1]) {
    const ep = hp(sx * 0.335, 0.15, -ER * 0.62);
    const eg = new THREE.Group(); eg.position.copy(ep); H.add(eg);
    const eye = addM(eg, new THREE.SphereGeometry(ER, 32, 24), mEye); eye.castShadow = false;
    const mkLid = (upper) => { const g = new THREE.Group(); eg.add(g); const m = addM(g, new THREE.SphereGeometry(ER * 1.12, 28, 12, 0, Math.PI * 2, upper ? 0 : Math.PI / 2, Math.PI / 2), upper ? mSkin : mSkin); m.castShadow = false;
      const rim = addM(g, new THREE.TorusGeometry(ER * 1.1, ER * 0.13, 6, 28, Math.PI), upper ? clay('#1a100c', { roughness: 0.6 }) : mSkinD); rim.rotation.set(Math.PI / 2, 0, upper ? Math.PI : 0); rim.castShadow = false; return g; };
    const lu = mkLid(true), ll = mkLid(false);
    const bp = hp(sx * 0.34, 0.34, 0.002);
    const brow = new THREE.Group(); brow.position.copy(bp); H.add(brow);
    const bm = addM(brow, capG(0.0042, 0.03, 8), clay(opt.browColor || opt.hairColor, { roughness: 0.9 }), 0, 0, 0); bm.rotation.z = Math.PI / 2; bm.scale.set(1.1, 1, 0.7);
    eyes.push(eye); lidsU.push(lu); lidsL.push(ll); brows.push({ g: brow, sx, base: bp.clone() });
  }
  // mouth: dark interior + teeth + lips (tubes rebuilt on change)
  const mc = hp(0, -0.42, 0.001);
  const mouth = new THREE.Group(); mouth.position.copy(mc); H.add(mouth);
  const mouthIn = addM(mouth, sphG(0.016, 1.4, 0.6, 0.35), clay('#2a0c10', { roughness: 0.7 }), 0, 0, -0.001); mouthIn.castShadow = false;
  const teeth = addM(mouth, sphG(0.013, 1.45, 0.32, 0.3), clay('#f4f0e4', { roughness: 0.35 }), 0, 0.003, 0.0005); teeth.castShadow = false;
  const lipU = addM(mouth, new THREE.BufferGeometry(), mLip), lipL = addM(mouth, new THREE.BufferGeometry(), mLip); lipU.castShadow = lipL.castShadow = false;
  let lipKey = '';
  function buildLips(mw, open, smile, side) {
    const key = [mw, open, smile, side].map(v => v.toFixed(3)).join(); if (key === lipKey) return; lipKey = key;
    const w = 0.021 * mw, cy = smile * 0.004, sk = side * 0.003;
    const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const zc = (x) => -Math.pow(x / 0.03, 2) * 0.012;
    const up = curve([[-w, cy - sk, zc(w)], [-w * 0.5, 0.0035 + open * 0.004, 0.003], [0, 0.0025 + open * 0.004, 0.0035], [w * 0.5, 0.0035 + open * 0.004, 0.003], [w, cy + sk, zc(w)]]);
    const lo = curve([[-w, cy - sk, zc(w)], [-w * 0.5, -0.004 - open * 0.016, 0.0025], [0, -0.0048 - open * 0.018, 0.0032], [w * 0.5, -0.004 - open * 0.016, 0.0025], [w, cy + sk, zc(w)]]);
    lipU.geometry.dispose(); lipL.geometry.dispose();
    lipU.geometry = new THREE.TubeGeometry(up, 24, 0.0032, 8); lipL.geometry = new THREE.TubeGeometry(lo, 24, 0.0042, 8);
    mouthIn.scale.set(mw * 1.0, 0.25 + open * 1.6, 1); mouthIn.position.y = -open * 0.007;
    teeth.visible = open > 0.12; teeth.scale.set(mw, 1, 1); teeth.position.y = 0.003;
  }
  // hair
  const mHair = clay(opt.hairColor, { roughness: 0.9, bumpScale: 1.2 });
  let HL = opt.hairline ?? 0.42; const hairRegion = (v, fade = 0) => { const thr = HL - 0.95 * Math.max(0, Math.min(1, (0.62 - v.z) / 1.45)) + fade; return v.y - thr; };
  const hairShell = (thick, top, fadeAmt = 0, mat = mHair, fringe = 0) => {
    const g = shapedSphere(v => { const r = hairRegion(v); const p = headShape(v); const n = p.clone().normalize();
      if (r < 0) return p.multiplyScalar(0.93);
      const k = sstep(0, 0.12, r); const tk = thick + top * sstep(0.2, 1, v.y) + fringe * gauss(v, [0, 0.55, 0.85], 0.35);
      return p.addScaledVector(n, tk * k + 0.0015); }, 80);
    return addM(H, g, mat);
  };
  if (opt.hair === 'buzz') { HL = 0.56; } if (opt.hair === 'buzz') hairShell(0.0018, 0.0015, 0, clay(opt.hairColor, { roughness: 1, bumpScale: 2 }));
  else if (opt.hair === 'short') { hairShell(0.004, 0.012, 0, mHair, 0.004); }
  else if (opt.hair === 'curls') {
    hairShell(0.003, 0.016, 0, mHair, 0.008);
    const cg = new THREE.TorusGeometry(0.0085, 0.0042, 6, 12);
    for (let i = 0; i < 130; i++) { const a = (i * 2.399963) % (Math.PI * 2), rr = Math.sqrt((i + 0.5) / 130); const v = new THREE.Vector3(Math.cos(a) * rr * 0.85, 0, Math.sin(a) * rr * 0.85); v.y = Math.sqrt(Math.max(0, 1 - v.x * v.x - v.z * v.z)); v.normalize();
      if (hairRegion(v) < 0.08 || v.y < 0.25) continue; const p = headShape(v); const n = p.clone().normalize(); const lift = 0.006 + 0.016 * sstep(0.2, 1, v.y) + 0.008 * gauss(v, [0, 0.55, 0.85], 0.35);
      const m = addM(H, cg, mHair); m.position.copy(p).addScaledVector(n, lift + 0.002); m.lookAt(m.position.clone().add(n)); m.rotation.z += i; m.castShadow = i % 3 === 0; }
  } else if (opt.hair === 'twists') {
    hairShell(0.004, 0.006, 0, mHair);
    const mTip = clay(opt.tipColor, { roughness: 0.85, bumpScale: 1.2 });
    for (let i = 0; i < 110; i++) { const a = (i * 2.399963) % (Math.PI * 2), rr = Math.sqrt((i + 0.5) / 110); const v = new THREE.Vector3(Math.cos(a) * rr * 0.95, 0, Math.sin(a) * rr * 0.95); v.y = Math.sqrt(Math.max(0, 1 - v.x * v.x - v.z * v.z)); v.normalize();
      if (hairRegion(v) < 0.05) continue; const p = headShape(v); const n = p.clone().normalize();
      const len = 0.028 + 0.014 * ((i * 7) % 5) / 5; const tw = new THREE.Group(); tw.position.copy(p).addScaledVector(n, -0.002); H.add(tw);
      const dir = n.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, -0.15 - 0.6 * (1 - v.y), 0)).add(new THREE.Vector3(v.x, 0, v.z).multiplyScalar(0.6)).normalize(); tw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      addM(tw, capG(0.0058, len * 0.6, 8), mHair, 0, len * 0.3, 0); addM(tw, capG(0.0062, len * 0.3, 8), i % 3 ? mTip : mHair, 0, len * 0.78, 0); }
  } else if (opt.hair === 'locs') {
    hairShell(0.004, 0.006, 0, mHair);
    for (let i = 0; i < 60; i++) { const a = (i * 2.399963) % (Math.PI * 2), rr = Math.sqrt((i + 0.5) / 60); const v = new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr * 0.9 - 0.1); v.y = Math.sqrt(Math.max(0, 1 - v.x * v.x - v.z * v.z)); v.normalize();
      if (hairRegion(v) < 0.05) continue; const p = headShape(v); const n = p.clone().normalize(); const tw = new THREE.Group(); tw.position.copy(p); H.add(tw);
      const out = new THREE.Vector3(n.x, 0, n.z).normalize(); const len = 0.14 + 0.06 * ((i * 3) % 4) / 4;
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), out.clone().multiplyScalar(0.03).add(new THREE.Vector3(0, 0.01, 0)), out.clone().multiplyScalar(0.05).add(new THREE.Vector3(0, -len * 0.5, 0)), out.clone().multiplyScalar(0.055).add(new THREE.Vector3(0, -len, 0))]);
      addM(tw, new THREE.TubeGeometry(curve, 12, 0.0055, 6), i % 4 ? mHair : clay(opt.tipColor, { roughness: 0.85 })); }
  } else if (opt.hair === 'cap') {
    const capM = clay('#1c2552', { roughness: 0.85 });
    addM(H, shapedSphere(v => { const p = headShape(v); const n = p.clone().normalize(); const r = v.y - 0.22 + 0.25 * Math.max(0, v.z) * 0; if (r < 0) return p.multiplyScalar(0.93); return p.addScaledVector(n, 0.007 + 0.004 * sstep(0.3, 1, v.y)); }, 64), capM);
    const bill = addM(H, sphG(0.058, 1.0, 0.09, 0.9), capM, 0, hp(0, 0.42).y + 0.008, hp(0, 0.42).z + 0.042); bill.rotation.x = -0.12;
    addM(H, sphG(0.006), capM, 0, 0.113, -0.01);
    hairShell(0.003, 0, 0, mHair);
  }
  if (opt.mustache) { const ms = addM(H, capG(0.006, 0.034, 8), clay(opt.hairColor, { roughness: 0.95, bumpScale: 1.5 }), 0, mc.y + 0.013, mc.z + 0.004); ms.rotation.z = Math.PI / 2; ms.scale.set(1, 1, 0.8); }
  // arms
  const hands = [];
  const SH = 0.205 * B;
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const sh = pivot('shoulder' + n, waist, sx * (TW - 0.03), TOR - 0.065);
    addM(sh, sphG(0.056, 1, 0.95, 1), mTop, 0, -0.005, 0);
    addM(sh, limbG(0.052, 0.045, 0.24 * T), mTop, 0, -0.01, 0);
    const el = pivot('elbow' + n, sh, 0, -0.27 * T);
    addM(el, limbG(0.046, 0.04, 0.2 * T), mTop, 0, 0, 0);
    if (!coach && !pe) addM(el, limbG(0.037, 0.036, 0.02), mShirt, 0, -0.205 * T, 0);
    const wr = pivot('wrist' + n, el, 0, -0.245 * T);
    const hand = new THREE.Group(); wr.add(hand);
    const palm = addM(hand, sphG(0.033, 0.75, 1.15, 0.45), mSkin, 0, -0.035, 0);
    const parts = [palm];
    for (let f = 0; f < 4; f++) { const fx = (f - 1.5) * 0.0105; const fg = addM(hand, capG(0.0062, 0.032 - Math.abs(f - 1.4) * 0.004, 8), mSkin, fx, -0.082, 0.004); fg.rotation.x = 0.25; parts.push(fg); }
    const th = addM(hand, capG(0.0072, 0.026, 8), mSkin, sx * -0.024, -0.045, 0.014); th.rotation.set(0.5, 0, sx * 0.5); parts.push(th);
    hands.push(...parts);
  }
  // legs
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const hpv = pivot('hip' + n, hips, sx * 0.093 * B, -0.02);
    addM(hpv, limbG(0.074 * B, 0.057, THIGH), mPants, 0, 0, 0);
    const kn = pivot('knee' + n, hpv, 0, -THIGH);
    addM(kn, limbG(0.056, 0.047, SHIN - 0.01), mPants, 0, 0, 0);
    const an = pivot('ankle' + n, kn, 0, -SHIN);
    addM(an, sphG(0.048, 0.95, 0.62, 1.95), mShoe, 0, -0.035, 0.04);
    addM(an, sphG(0.05, 1.0, 0.18, 2.0), coach ? mShoe : mSole, 0, -0.064, 0.04);
  }
  const height = (HIPY + 0.06 + TOR - 0.01 + 0.125 + 0.104 * HS + 0.01) * opt.scale;
  let face = FACES.neutral, talk = 0, blink = 0, look = [0, 0];
  const glovesM = clay('#ffd23a', { roughness: 0.35 });
  function applyFace() {
    const f = face;
    eyes.forEach((e, i) => { const cx = f.cross ? (i ? -0.25 : 0.25) : 0; e.rotation.set(-look[1] * 0.32, look[0] * 0.42 + cx, 0); });
    const up = f.lid + (look[1] > 0 ? look[1] * 0.12 : look[1] * 0.2);
    const ang = up + (-0.18 - up) * blink;
    lidsU.forEach(l => l.rotation.set(-ang, 0, 0));
    const lowA = -0.62 + (f.low || 0) + 0.5 * blink;
    lidsL.forEach(l => l.rotation.set(-lowA, 0, 0));
    brows.forEach(b => { b.g.position.copy(b.base); b.g.position.y += f.brow + (f.lid > 0.5 ? 0.002 : 0); b.g.rotation.z = -b.sx * f.browIn * 0.55; b.g.position.x = b.base.x - b.sx * Math.max(0, -f.browIn) * 0.002; });
    const open = Math.max(f.mo, talk);
    buildLips(f.mw, open, f.smile, f.side || 0);
    mouth.position.x = (f.side || 0) * 0.002;
  }
  applyFace();
  return {
    name: opt.name, group: root, body, height, scale: opt.scale, parts: { head }, J,
    setFace(n) { face = FACES[n] || FACES.neutral; applyFace(); },
    talk(k) { talk = k; applyFace(); },
    blink(k) { blink = k; applyFace(); },
    look(x, y) { look = [x, y]; applyFace(); },
    setGloves(on) { hands.forEach(h => (h.material = on ? glovesM : mSkin)); },
    setPose(p = {}) {
      for (const [k, g] of Object.entries(J)) if (k !== 'head') g.rotation.set(0, 0, 0);
      hips.position.y = HIPY + (p.hipsY || 0);
      for (const [k, v] of Object.entries(p)) if (J[k] && Array.isArray(v)) J[k].rotation.set(...v);
      if (p.headTurn) head.rotation.set(p.headTurn[0] || 0, p.headTurn[1] || 0, p.headTurn[2] || 0); else head.rotation.set(0, 0, 0);
    },
    attach(obj, joint = 'wristR', offset = [0, -0.16, 0]) { J[joint].add(obj); obj.position.set(...offset); return obj; },
    reach() {},
  };
}

// ---------- set dressing helpers ----------
// painted / raw brick texture (colour + matching bump). base: brick colour, var: variation
export function brickMats(base = '#efe3cc', mortar = '#d9ccb4', rep = [4, 2], o = {}) {
  const mk = (bump) => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = bump ? '#202020' : mortar; x.fillRect(0, 0, 512, 512);
    const bc = new THREE.Color(base); let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { const bx = k * 128 + (r % 2) * 64 + 3, by = r * 64 + 3;
      if (bump) { x.fillStyle = '#c8c8c8'; } else { const cc = bc.clone().offsetHSL((rnd() - 0.5) * (o.hv ?? 0.01), (rnd() - 0.5) * 0.05, (rnd() - 0.5) * (o.lv ?? 0.05)); x.fillStyle = cc.getStyle(); }
      x.beginPath(); x.roundRect(bx, by, 122, 58, 6); x.fill();
      for (let d = 0; d < 14; d++) { x.fillStyle = bump ? `rgba(${rnd() > 0.5 ? 255 : 90},${0},${0},0)` : `rgba(0,0,0,${0.03 * rnd()})`; x.fillRect(bx + rnd() * 110, by + rnd() * 50, 6 + rnd() * 10, 3 + rnd() * 5); } }
    const t = new THREE.CanvasTexture(c); if (!bump) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };
  return new THREE.MeshStandardMaterial({ map: mk(false), bumpMap: mk(true), bumpScale: 2.0, roughness: o.rough ?? 0.85 });
}
// a simple background student (no lines): random-ish look from a seed
const XTRA = [
  { skin: '#f0c8a8', hair: 'short', hairColor: '#6a4a2a', iris: '#4a6a8a' }, { skin: '#7a4a30', hair: 'buzz', hairColor: '#120c0a' },
  { skin: '#e8b890', hair: 'curls', hairColor: '#3a2416' }, { skin: '#c89070', hair: 'short', hairColor: '#1a1210' },
  { skin: '#5a3626', hair: 'locs', hairColor: '#120c0a', tipColor: '#7a5a3a' }, { skin: '#f4d0b0', hair: 'short', hairColor: '#c8a060', iris: '#3a6a4a' },
  { skin: '#a06a48', hair: 'twists', hairColor: '#1a1210', tipColor: '#1a1210' }, { skin: '#eac4a0', hair: 'curls', hairColor: '#8a5a2a' },
];
export function makeExtra(i) { const o = XTRA[i % XTRA.length]; return makeRealKid({ name: 'Extra' + i, scale: 0.94 + ((i * 37) % 9) / 100, build: 0.95 + ((i * 13) % 10) / 100, ...o }); }

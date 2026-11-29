// LaLiga High — claymation kit: sculpted clay kids (pose-compatible with makeCharacter),
// school sets (gym corridor, canteen, desk), team sheets, crest, props.
import * as THREE from 'three';
import { mesh, box, canvasTex } from './props.js';

// ---------- clay material: soft matte with a fingerprint/smudge bump ----------
let BUMP = null;
function clayBump() {
  if (BUMP) return BUMP;
  BUMP = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const v = 100 + ((i * 97) % 60); x.fillStyle = `rgba(${v},${v},${v},0.25)`; x.beginPath(); x.ellipse((i * 53) % w, (i * 89) % h, 2 + (i % 5), 1 + (i % 3), (i % 7), 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = 'rgba(160,160,160,0.18)'; x.lineWidth = 1.5;
    for (let k = 0; k < 6; k++) { const cx = (k * 71) % w, cy = (k * 113) % h; for (let r = 6; r < 40; r += 4) { x.beginPath(); x.ellipse(cx, cy, r, r * 0.7, k, 0, Math.PI * 2); x.stroke(); } }
  });
  BUMP.wrapS = BUMP.wrapT = THREE.RepeatWrapping; BUMP.repeat.set(2, 2);
  return BUMP;
}
export const clay = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0, bumpMap: clayBump(), bumpScale: 0.6, ...o });
// slightly lumpy hand-made geometry
function lumpy(geo, amp = 0.008, seed = 1) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 23 + seed) * Math.cos(v.y * 19 + seed * 2) * Math.sin(v.z * 17 + seed * 3); v.multiplyScalar(1 + n * amp / Math.max(0.05, v.length())); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
const sph = (r, sx = 1, sy = 1, sz = 1, seg = 28) => { const g = lumpy(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75))); g.scale(sx, sy, sz); return g; };
const cap = (r, len, seg = 20) => lumpy(new THREE.CapsuleGeometry(r, len, 6, seg), 0.005);
const rbox = (w, h, d, r = 0.04) => { const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4); const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r; const c = new THREE.Vector3(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); const dlt = v.clone().sub(c); if (dlt.length() > 0) dlt.setLength(r); p.setXYZ(i, c.x + dlt.x, c.y + dlt.y, c.z + dlt.z); } g.computeVertexNormals(); return lumpy(g, 0.004); };
function add(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }

// ---------- crest ----------
export function crestTex(size = 512) {
  return canvasTex(size, size, (x, w, h) => {
    x.clearRect(0, 0, w, h); const s = w / 512;
    x.save(); x.scale(s, s);
    const shield = () => { x.beginPath(); x.moveTo(256, 20); x.lineTo(470, 80); x.lineTo(450, 300); x.quadraticCurveTo(420, 430, 256, 495); x.quadraticCurveTo(92, 430, 62, 300); x.lineTo(42, 80); x.closePath(); };
    shield(); x.fillStyle = '#1d2a6b'; x.fill(); x.lineWidth = 22; x.strokeStyle = '#ffb020'; x.stroke();
    x.save(); shield(); x.clip(); x.fillStyle = '#ff5a36'; x.fillRect(256, 0, 256, 512); x.restore();
    x.beginPath(); x.arc(256, 250, 78, 0, Math.PI * 2); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#1a1420'; x.stroke();
    x.fillStyle = '#1a1420'; x.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; x.lineTo(256 + Math.cos(a) * 30, 250 + Math.sin(a) * 30); } x.closePath(); x.fill();
    x.fillStyle = '#ffb020'; x.font = '900 70px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LH', 256, 380);
    x.fillStyle = '#ffffff'; x.font = '900 34px Montserrat'; x.fillText('LALIGA HIGH', 256, 125);
    x.restore();
  });
}

// ---------- clay kid ----------
const FACES = {
  neutral: { brow: 0, browIn: 0, mouthW: 1, mouthO: 0.15, smile: 0.2, eye: 1, pupil: 1 },
  smile: { brow: 0.05, browIn: 0, mouthW: 1.25, mouthO: 0.2, smile: 0.9, eye: 1, pupil: 1 },
  smirk: { brow: 0.04, browIn: -0.1, mouthW: 1.1, mouthO: 0.1, smile: 0.6, eye: 0.8, pupil: 1, side: 1 },
  surprised: { brow: 0.07, browIn: 0.1, mouthW: 0.7, mouthO: 0.9, smile: 0, eye: 1.25, pupil: 0.8 },
  shocked: { brow: 0.09, browIn: 0.2, mouthW: 0.9, mouthO: 1.1, smile: -0.2, eye: 1.35, pupil: 0.65 },
  annoyed: { brow: -0.02, browIn: -0.35, mouthW: 0.9, mouthO: 0.08, smile: -0.4, eye: 0.75, pupil: 1 },
  worried: { brow: 0.04, browIn: 0.35, mouthW: 0.9, mouthO: 0.2, smile: -0.5, eye: 1.1, pupil: 0.9 },
  sheepish: { brow: 0.03, browIn: 0.3, mouthW: 1.1, mouthO: 0.12, smile: 0.5, eye: 0.85, pupil: 1, side: -1 },
  stern: { brow: -0.03, browIn: -0.25, mouthW: 1.0, mouthO: 0.05, smile: -0.15, eye: 0.85, pupil: 1 },
  dazed: { brow: 0.05, browIn: 0.2, mouthW: 0.8, mouthO: 0.5, smile: -0.1, eye: 1.1, pupil: 0.5 },
};
export function makeClayKid(o = {}) {
  const opt = Object.assign({ name: 'Kid', skin: '#b07a52', hair: 'short', hairColor: '#1b1410', scale: 0.9, outfit: 'uniform', tall: 1 }, o);
  const root = new THREE.Group(); root.name = opt.name;
  const body = new THREE.Group(); body.scale.setScalar(opt.scale); root.add(body);
  const J = {}; const pivot = (n, parent, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); J[n] = g; return g; };
  const mSkin = clay(opt.skin), mSkinD = clay(new THREE.Color(opt.skin).multiplyScalar(0.8).getStyle());
  const coach = opt.outfit === 'tracksuit';
  const mTop = clay(coach ? '#d8342a' : '#1d2a6b'), mShirt = clay('#f4f1ea'), mPants = clay(coach ? '#d8342a' : '#6c7280'), mShoe = clay(coach ? '#f4f4f4' : '#15161c'), mTie = clay('#ff5a36'), mStripe = clay('#ffffff');
  const L = 0.38 * opt.tall, S = 0.36 * opt.tall;
  const hips = pivot('hips', body, 0, L + S + 0.1);
  add(hips, rbox(0.46, 0.2, 0.3, 0.08), mPants, 0, 0.04, 0);
  const waist = pivot('waist', hips, 0, 0.1);
  // torso: shirt core + blazer shell (or tracksuit)
  add(waist, cap(0.22, 0.3), mTop, 0, 0.3, 0).scale.set(1.08, 1, 0.78);
  if (!coach) {
    add(waist, sph(0.1, 1.2, 1.3, 0.5), mShirt, 0, 0.47, 0.13);
    const tie = add(waist, rbox(0.06, 0.24, 0.03, 0.015), mTie, 0, 0.37, 0.185); tie.rotation.x = -0.1;
    for (const sx of [-1, 1]) { const lp = add(waist, rbox(0.09, 0.26, 0.03, 0.015), mTop, sx * 0.09, 0.42, 0.17); lp.rotation.z = sx * 0.35; }
    const crest = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: crestTex(256), transparent: true, roughness: 0.7 })); crest.position.set(0.12, 0.4, 0.178); crest.rotation.y = 0.25; waist.add(crest);
  } else { for (const sx of [-1, 1]) add(waist, rbox(0.03, 0.4, 0.03, 0.01), mStripe, sx * 0.235, 0.3, 0.02); const wh = add(waist, sph(0.035, 1.4, 1, 1), clay('#c8cdd8', { metalness: 0.6, roughness: 0.3 }), 0.03, 0.3, 0.19); }
  // neck + head
  const neck = pivot('neck', waist, 0, 0.58);
  add(neck, cap(0.075, 0.06), mSkin, 0, 0.04, 0);
  const head = new THREE.Group(); head.position.y = 0.32; neck.add(head); J.head = head;
  add(head, sph(0.28, 1, 1.08, 0.98), mSkin);
  for (const sx of [-1, 1]) add(head, sph(0.06, 0.6, 1, 0.8), mSkin, sx * 0.275, -0.01, 0);
  add(head, sph(0.05, 1, 0.85, 1), mSkinD, 0, -0.03, 0.27);
  // eyes (white + pupil), lids, brows, mouth
  const eyes = [], lids = [], brows = [];
  const mWhite = clay('#fbfaf6', { roughness: 0.4 }), mPupil = clay('#141018', { roughness: 0.3 }), mBrow = clay(opt.hairColor);
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * 0.105, 0.06, 0.235); head.add(e);
    add(e, sph(0.07, 1, 1.12, 0.6), mWhite);
    const p = add(e, sph(0.032, 1, 1, 0.5), mPupil, 0, -0.005, 0.04);
    const glint = add(e, sph(0.009), clay('#ffffff', { roughness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.5 }), 0.012, 0.012, 0.058);
    const lid = add(e, sph(0.074, 1, 1.15, 0.65, 20), mSkin, 0, 0.0, 0.004); lid.scale.y = 0.01; lid.position.y = 0.075;
    const b = add(head, cap(0.017, 0.1), mBrow, sx * 0.105, 0.17, 0.25); b.rotation.z = Math.PI / 2;
    eyes.push({ g: e, p }); lids.push(lid); brows.push(b);
  }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.12, 0.255); head.add(mouth);
  const mouthIn = add(mouth, sph(0.06, 1.3, 0.5, 0.35), clay('#3a1018', { roughness: 0.6 }));
  const teeth = add(mouth, sph(0.05, 1.2, 0.22, 0.3), clay('#fbfaf6'), 0, 0.017, 0.004);
  const lipU = add(mouth, cap(0.013, 0.12), mSkinD, 0, 0.03, 0.01); lipU.rotation.z = Math.PI / 2;
  // hair
  const mHair = clay(opt.hairColor);
  if (opt.hair === 'curls') { for (let i = 0; i < 46; i++) { const a = (i * 2.399) % (Math.PI * 2), r = (i % 9) / 9; const th = Math.acos(1 - r * 0.95); const x = Math.sin(th) * Math.cos(a), y = Math.cos(th), z = Math.sin(th) * Math.sin(a); if (z > 0.55 && y < 0.75) continue; add(head, sph(0.075, 1, 0.85, 1, 12), mHair, x * 0.28, 0.05 + y * 0.29, z * 0.27 - 0.02); } }
  else if (opt.hair === 'short') { add(head, sph(0.292, 1, 0.6, 1, 28), mHair, 0, 0.14, -0.02).scale.set(1, 0.62, 1.0); add(head, rbox(0.42, 0.08, 0.12, 0.04), mHair, 0, 0.27, 0.16); }
  else if (opt.hair === 'twists') { add(head, sph(0.29, 1, 0.45, 1, 24), mHair, 0, 0.16, -0.02); for (let i = 0; i < 26; i++) { const a = (i * 2.399) % (Math.PI * 2), r = 0.2 + (i % 6) / 7; const x = Math.cos(a) * r * 0.22, z = Math.sin(a) * r * 0.2 - 0.02; if (z > 0.17) continue; const t = add(head, cap(0.028, 0.12, 10), i % 3 ? mHair : clay('#d8a24a'), x, 0.3 + (1 - r) * 0.04, z); t.rotation.set(z * 1.6, 0, -x * 2.2); } }
  else if (opt.hair === 'cap') { add(head, sph(0.29, 1, 0.55, 1, 24), clay('#1d2a6b'), 0, 0.15, -0.01); const bill = add(head, rbox(0.3, 0.03, 0.22, 0.015), clay('#1d2a6b'), 0, 0.18, 0.28); bill.rotation.x = 0.15; add(head, cap(0.02, 0.14), mBrow, 0, -0.07, 0.27).rotation.z = Math.PI / 2; }
  // arms
  const hands = [];
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const sh = pivot('shoulder' + n, waist, sx * 0.27, 0.5);
    add(sh, cap(0.075, 0.2), mTop, 0, -0.14, 0);
    const el = pivot('elbow' + n, sh, 0, -0.3);
    add(el, cap(0.068, 0.17), coach ? mTop : mTop, 0, -0.12, 0);
    if (!coach) add(el, cap(0.07, 0.02), mShirt, 0, -0.24, 0);
    const wr = pivot('wrist' + n, el, 0, -0.28);
    const hand = add(wr, sph(0.07, 0.9, 1.05, 0.75), mSkin, 0, -0.04, 0);
    const th = add(wr, cap(0.022, 0.04), mSkin, sx * -0.055, -0.02, 0.03); th.rotation.z = sx * 0.6;
    hands.push(hand, th);
  }
  // legs
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const hp = pivot('hip' + n, hips, sx * 0.12, 0);
    add(hp, cap(0.095, L - 0.12), mPants, 0, -L / 2, 0);
    const kn = pivot('knee' + n, hp, 0, -L);
    add(kn, cap(0.085, S - 0.12), mPants, 0, -S / 2, 0);
    const an = pivot('ankle' + n, kn, 0, -S);
    add(an, sph(0.1, 0.95, 0.55, 1.45), mShoe, 0, -0.04, 0.05);
  }
  const height = (L + S + 0.1 + 0.1 + 0.58 + 0.32 + 0.3) * opt.scale;
  let face = FACES.neutral, faceName = 'neutral', talk = 0, blink = 0, look = [0, 0];
  const glovesM = clay('#ffd23a', { roughness: 0.35 });
  function applyFace() {
    const f = face;
    eyes.forEach((e, i) => { e.g.scale.set(f.eye * 0.95 + 0.05, f.eye, 1); e.p.position.set(look[0] * 0.025, -0.005 + look[1] * 0.025, 0.04); e.p.scale.setScalar(f.pupil); });
    lids.forEach(l => { const k = Math.max(blink, f.eye < 0.9 ? (0.9 - f.eye) * 1.6 : 0); l.scale.y = 0.01 + k * 1.0; l.position.y = 0.075 - k * 0.04; });
    brows.forEach((b, i) => { const sx = i ? 1 : -1; b.position.y = 0.17 + f.brow; b.rotation.z = Math.PI / 2 + sx * f.browIn; });
    const open = Math.max(f.mouthO, talk);
    mouthIn.scale.set(f.mouthW, 0.25 + open * 0.95, 1); teeth.visible = open > 0.15; teeth.scale.set(f.mouthW, 1, 1);
    mouth.rotation.z = (f.side || 0) * 0.18 + 0; mouth.position.x = (f.side || 0) * 0.025;
    lipU.position.y = 0.03 + open * 0.02 + f.smile * -0.01; lipU.rotation.z = Math.PI / 2; lipU.scale.set(1, f.mouthW, 1);
    mouth.scale.set(1, 1, 1); mouthIn.position.y = -f.smile * 0.012;
  }
  applyFace();
  const api = {
    name: opt.name, group: root, body, height, scale: opt.scale, parts: { head }, J,
    setFace(n) { face = FACES[n] || FACES.neutral; faceName = n; applyFace(); },
    talk(k) { talk = k; applyFace(); },
    blink(k) { blink = k; applyFace(); },
    look(x, y) { look = [x, y]; applyFace(); },
    setGloves(on) { hands.forEach(h => (h.material = on ? glovesM : mSkin)); },
    setPose(p = {}) {
      for (const [k, g] of Object.entries(J)) if (k !== 'head') g.rotation.set(0, 0, 0);
      hips.position.y = L + S + 0.1 + (p.hipsY || 0);
      for (const [k, v] of Object.entries(p)) if (J[k] && Array.isArray(v)) J[k].rotation.set(...v);
      if (p.headTurn) head.rotation.set(p.headTurn[0] || 0, p.headTurn[1] || 0, p.headTurn[2] || 0); else head.rotation.set(0, 0, 0);
    },
    attach(obj, joint = 'wristR', offset = [0, -0.16, 0]) { J[joint].add(obj); obj.position.set(...offset); return obj; },
    reach() {},
  };
  return api;
}
// talking mouth flap for a line spoken between a and b (seconds)
export const flap = (t, a = 0, b = 99) => (t >= a && t <= b ? Math.max(0, 0.25 + 0.55 * Math.abs(Math.sin(t * 13)) * Math.abs(Math.sin(t * 4.1 + 1))) : 0);

// ---------- handwriting with star-dotted i's ----------
function star(x, cx, cy, r, color) { x.fillStyle = color; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function hand(x, text, px, py, size, color = '#1d2a8a', stars = true, slant = -0.08) {
  x.save(); x.translate(px, py); x.transform(1, 0, slant, 1, 0, 0);
  x.font = `700 ${size}px Fredoka`; x.textBaseline = 'alphabetic'; x.fillStyle = color; x.textAlign = 'left';
  let cx = 0;
  for (const ch of text) {
    if (ch === 'i' && stars) { const w = x.measureText('l').width; x.fillRect(cx + w * 0.25, -size * 0.48, size * 0.1, size * 0.48); star(x, cx + w * 0.25 + size * 0.05, -size * 0.7, size * 0.17, color); cx += w; }
    else { x.fillText(ch, cx, 0); cx += x.measureText(ch).width; }
  }
  x.restore(); return cx;
}

// ---------- team sheets ----------
function sheetBase(x, w, h) {
  x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(80,110,200,0.25)'; x.lineWidth = 2; for (let y = 230; y < h - 40; y += 64) { x.beginPath(); x.moveTo(30, y); x.lineTo(w - 30, y); x.stroke(); }
}
function drawPosted(x, w, h, state) {
  sheetBase(x, w, h);
  hand(x, 'TEAM SHEET - FRIDAY', 70, 120, 66, '#1a1420', false);
  hand(x, 'REAL MADRID', 60, 250, 58, '#1a1420', false); hand(x, 'BARÇA', 560, 250, 58, '#1a1420', false);
  x.strokeStyle = '#1a1420'; x.lineWidth = 4; x.beginPath(); x.moveTo(500, 200); x.lineTo(500, h - 120); x.stroke();
  const M = ['Lamine YAMAL', 'Dani R.', 'Pau C.', 'Marco T.'], B = ['Kylian MBAPPÉ', 'Hugo L.', 'Luca F.', 'Sergio V.'];
  M.forEach((n, i) => hand(x, n, 45, 360 + i * 110, i ? 46 : 44));
  B.forEach((n, i) => hand(x, n, 515, 360 + i * 110, i ? 46 : 44));
  if (state === 'twist') { hand(x, 'Jude BELLINGHAM', 40, 360 + 4 * 110, 38, '#7a1fa0'); hand(x, 'Jude BELLINGHAM', 512, 360 + 4 * 110, 38, '#7a1fa0'); }
}
function drawReal(x, w, h) {
  sheetBase(x, w, h);
  x.fillStyle = '#1d2a6b'; x.fillRect(0, 0, w, 150); x.fillStyle = '#ffffff'; x.font = '900 52px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OFFICIAL TEAM SHEET', w / 2, 76);
  x.fillStyle = '#1a1420'; x.font = '900 46px Montserrat'; x.fillText('REAL MADRID', w * 0.27, 230); x.fillText('BARÇA', w * 0.75, 230);
  x.font = '800 40px Montserrat'; ['MBAPPÉ', 'DANI R.', 'PAU C.', 'MARCO T.'].forEach((n, i) => x.fillText(n, w * 0.27, 330 + i * 80)); ['YAMAL', 'HUGO L.', 'LUCA F.', 'SERGIO V.'].forEach((n, i) => x.fillText(n, w * 0.75, 330 + i * 80));
  x.strokeStyle = '#d8342a'; x.lineWidth = 8; x.strokeRect(50, h - 260, w - 100, 190);
  x.fillStyle = '#d8342a'; x.font = '900 40px Montserrat'; x.fillText('RULE:', w / 2, h - 215); x.font = '900 46px Montserrat'; x.fillText('LOSERS CLEAN THE', w / 2, h - 160); x.fillText('CANTEEN FOR A WEEK', w / 2, h - 108);
}
function liveTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t, x: c.getContext('2d') }; }

export const PRESETS_CLAY = {
  clayDay: { top: '#ffd9a8', mid: '#ffe8cc', bottom: '#fff4e4', fog: '#f4e2c8', fogNear: 30, fogFar: 140, hemi: ['#fff4e0', '#8a6a50', 1.5], key: ['#fff0d8', 2.6], fill: 0.7, stars: false, moon: false, clouds: false, bloom: [0.25, 0.4, 0.95], exposure: 1.0 },
  clayDark: { top: '#000000', mid: '#000000', bottom: '#000000', fog: '#000000', fogNear: 30, fogFar: 80, hemi: ['#ffffff', '#333333', 0.6], key: ['#fff0d8', 1.2], fill: 0.2, stars: false, moon: false, clouds: false, bloom: [0.4, 0.5, 0.8], exposure: 1.0 },
};

export function buildClayKit(scene, W) {
  // ---------- cast ----------
  const mk = (key, o) => { const c = makeClayKid(o); W.chars[key] = c; scene.add(c.group); return c; };
  mk('yamal', { name: 'Yamal', skin: '#a86f48', hair: 'curls', hairColor: '#17110d', scale: 0.88 });
  mk('mbappe', { name: 'Mbappe', skin: '#5a3726', hair: 'bald', hairColor: '#120c0a', scale: 0.92 });
  mk('jude', { name: 'Jude', skin: '#8a5a3c', hair: 'short', hairColor: '#120c0a', scale: 0.95, tall: 1.06 });
  mk('vini', { name: 'Vini', skin: '#4a2e20', hair: 'twists', hairColor: '#120c0a', scale: 0.9 });
  mk('coach', { name: 'Coach', skin: '#e0a77a', hair: 'cap', hairColor: '#5a3a24', scale: 1.0, tall: 1.08, outfit: 'tracksuit' });

  const room = (name, xoff) => { const g = new THREE.Group(); g.name = name; g.position.set(xoff, 0, 0); scene.add(g); W.sets[name] = g; return g; };
  const lamp = (g, x, y, z, i = 7, c = '#ffe6c0') => { const l = new THREE.PointLight(c, i, 14, 1.4); l.position.set(x, y, z); g.add(l); return l; };

  // ---------- GYM CORRIDOR (x = -2100): wall at z = 0 facing +z, gym doors centred at x = 0 ----------
  const G = room('gym', -2100);
  const woodT = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c8945e' : '#bd8954'; x.fillRect(0, i * 32, w, 32); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, i * 32, w, 2); } }); woodT.wrapS = woodT.wrapT = THREE.RepeatWrapping; woodT.repeat.set(4, 4);
  mesh(box(14, 0.1, 10), new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.6 }), 0, -0.05, 4, G, { cast: false });
  mesh(box(14, 1.1, 0.2), clay('#3f6fd0'), 0, 0.55, -0.1, G); mesh(box(14, 2.6, 0.2), clay('#f2e6cf'), 0, 2.4, -0.1, G); mesh(box(14, 0.08, 0.24), clay('#ffffff'), 0, 1.12, -0.08, G);
  mesh(box(14, 0.2, 10), clay('#efe4d2'), 0, 3.7, 4, G);
  for (const sx of [-1, 1]) { mesh(box(0.2, 3.7, 10), clay('#f2e6cf'), sx * 7, 1.85, 4, G); }
  // double doors
  mesh(rbox(2.4, 2.5, 0.16, 0.05), clay('#e8eef8'), 0, 1.25, 0.02, G);
  const doors = []; for (const sx of [-1, 1]) { const d = mesh(rbox(1.08, 2.3, 0.1, 0.04), clay('#2f5fd0'), sx * 0.56, 1.15, 0.1, G); doors.push(d); const win = mesh(new THREE.CircleGeometry(0.18, 24), clay('#bfe0ff', { roughness: 0.15, metalness: 0.2 }), sx * 0.56, 1.75, 0.16, G, { cast: false }); mesh(rbox(0.06, 0.4, 0.06, 0.02), clay('#c8cdd8', { metalness: 0.6, roughness: 0.3 }), sx * 0.14, 1.1, 0.19, G); }
  const gymSign = mesh(new THREE.PlaneGeometry(1.3, 0.42), new THREE.MeshStandardMaterial({ map: canvasTex(512, 160, (x, w, h) => { x.fillStyle = '#1d2a6b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb020'; x.font = '900 100px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GYM', w / 2, h / 2 + 6); }), roughness: 0.6 }), 0, 2.85, 0.03, G, { cast: false });
  // crest banner on the wall
  const crestBanner = mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: crestTex(512), transparent: true, roughness: 0.7 }), -2.6, 2.3, 0.02, G, { cast: false });
  // bell (above the door, right) + clock
  const bell = new THREE.Group(); bell.position.set(1.7, 2.9, 0.12); G.add(bell);
  add(bell, sph(0.2, 1, 1, 0.55), clay('#d8342a', { roughness: 0.35 }), 0, 0, 0.08); add(bell, sph(0.05), clay('#c8cdd8', { metalness: 0.7 }), 0, 0, 0.2);
  W.gymBell = bell;
  const clk = new THREE.Group(); clk.position.set(-1.7, 2.9, 0.06); G.add(clk); add(clk, new THREE.CylinderGeometry(0.28, 0.28, 0.06, 32), clay('#ffffff'), 0, 0, 0).rotation.x = Math.PI / 2;
  const handM = clay('#1a1420'); const hMin = add(clk, box(0.025, 0.22, 0.02), handM, 0, 0.09, 0.05), hHr = add(clk, box(0.03, 0.14, 0.02), handM, 0.05, 0.03, 0.05); hHr.rotation.z = -1.0;
  // lockers + bench + bin
  for (let i = 0; i < 5; i++) { mesh(rbox(0.7, 2.0, 0.5, 0.03), clay(['#ff8a3a', '#ffb020'][i % 2]), 3.2 + i * 0.74, 1.0, 0.25, G); for (let k = 0; k < 3; k++) mesh(box(0.4, 0.03, 0.02), clay('#3a2a20'), 3.2 + i * 0.74, 1.75 + k * 0.07, 0.51, G); }
  const bench = mesh(rbox(2.4, 0.1, 0.5, 0.03), clay('#b07a4f'), -4.0, 0.48, 0.6, G); for (const sx of [-1, 1]) mesh(rbox(0.1, 0.45, 0.4, 0.02), clay('#6a4a30'), -4.0 + sx * 1.0, 0.22, 0.6, G);
  const bin = mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.6, 20, 1, true), clay('#5a6a7a', { side: THREE.DoubleSide }), 2.3, 0.3, 0.45, G);
  // the posted sheet (live texture, taped to the right door)
  const P = liveTex(1024, 1100); W.sheetPosted = P;
  W.setPostedSheet = (state) => { drawPosted(P.x, 1024, 1100, state); P.t.needsUpdate = true; };
  W.setPostedSheet('swapped');
  const posted = mesh(new THREE.PlaneGeometry(0.62, 0.666), new THREE.MeshStandardMaterial({ map: P.t, roughness: 0.85 }), 0.56, 1.42, 0.165, G, { cast: false }); W.postedSheet = posted;
  for (const [dx, dy] of [[-0.29, 0.31], [0.29, 0.31]]) { const tp = mesh(box(0.14, 0.05, 0.005), new THREE.MeshStandardMaterial({ color: '#fff7c8', transparent: true, opacity: 0.8 }), 0.56 + dx, 1.42 + dy, 0.17, G, { cast: false }); tp.rotation.z = dx > 0 ? -0.5 : 0.5; }
  // Jude's sports bag with a crumpled sheet poking out
  const bag = new THREE.Group(); bag.position.set(-4.3, 0.53, 0.65); G.add(bag);
  add(bag, rbox(0.8, 0.36, 0.38, 0.14), clay('#2a2c34'), 0, 0.18, 0); add(bag, rbox(0.82, 0.04, 0.05, 0.02), clay('#ff5a36'), 0, 0.37, 0);
  const crumple = add(bag, lumpy(new THREE.IcosahedronGeometry(0.12, 2), 0.05), clay('#f6f2e6'), 0.18, 0.4, 0.06); W.crumple = crumple; W.judeBag = bag;
  lamp(G, 0, 3.3, 2.5, 9); lamp(G, -3.5, 3.3, 2.5, 5); lamp(G, 3.5, 3.3, 2.5, 5);

  // ---------- CANTEEN (x = -2200): ceiling at y = 3; lasagne stuck above (0, 3, -1) ----------
  const K = room('canteen', -2200);
  const tileT = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#e9e2d0' : '#cfd8c4'; x.fillRect(i * 64, j * 64, 64, 64); } }); tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(6, 6);
  mesh(box(14, 0.1, 12), new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.7 }), 0, -0.05, 0, K, { cast: false });
  mesh(box(14, 0.2, 12), clay('#f4ecdc'), 0, 3.1, 0, K);
  mesh(box(14, 3.2, 0.2), clay('#9ad0b0'), 0, 1.6, -5, K); mesh(box(0.2, 3.2, 12), clay('#f2e6cf'), -7, 1.6, 0, K); mesh(box(0.2, 3.2, 12), clay('#f2e6cf'), 7, 1.6, 0, K);
  const cs = mesh(new THREE.PlaneGeometry(2.8, 0.6), new THREE.MeshStandardMaterial({ map: canvasTex(640, 140, (x, w, h) => { x.fillStyle = '#ff5a36'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = '900 96px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CANTEEN', w / 2, h / 2 + 6); }), roughness: 0.6 }), 0, 2.6, -4.88, K, { cast: false });
  mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshStandardMaterial({ map: crestTex(512), transparent: true }), 2.6, 2.4, -4.88, K, { cast: false });
  mesh(rbox(6, 1.0, 0.8, 0.05), clay('#c8cdd8', { metalness: 0.4, roughness: 0.4 }), -1.5, 0.5, -4.3, K);
  for (let i = 0; i < 5; i++) mesh(rbox(0.5, 0.06, 0.36, 0.03), clay(['#ff8a3a', '#3fa9ff', '#40c463'][i % 3]), -3.5 + i * 1.0, 1.04, -4.3, K);
  for (const z of [-2.4, 1.2]) for (const x0 of [-3.5, 3.5]) { mesh(rbox(3.2, 0.1, 1.0, 0.04), clay('#ffb020'), x0, 0.78, z, K); for (const sx of [-1, 1]) mesh(rbox(0.1, 0.74, 0.8, 0.03), clay('#6a4a30'), x0 + sx * 1.4, 0.37, z, K); for (const dz of [-0.8, 0.8]) mesh(rbox(3.0, 0.08, 0.35, 0.03), clay('#3fa9ff'), x0, 0.45, z + dz, K); }
  // exit door (x = 6.9)
  mesh(rbox(0.12, 2.3, 1.2, 0.04), clay('#2f5fd0'), 6.88, 1.15, 2.5, K);
  // lasagne
  const las = new THREE.Group(); K.add(las); W.lasagne = las;
  const lasM = [clay('#f2c060'), clay('#d8342a'), clay('#fff2c8')];
  for (let k = 0; k < 5; k++) add(las, rbox(0.62, 0.035, 0.44, 0.015), lasM[k % 3], 0, -k * 0.035, 0);
  add(las, rbox(0.66, 0.025, 0.48, 0.01), clay('#d0d4dc', { metalness: 0.6, roughness: 0.3 }), 0, 0.02, 0); // foil
  for (let i = 0; i < 6; i++) add(las, sph(0.03, 1, 1.6, 1, 10), clay('#c8282a'), -0.25 + i * 0.1, -0.2 - (i % 2) * 0.03, 0.1 * ((i % 3) - 1));
  W.splat = new THREE.Group(); K.add(W.splat); for (let i = 0; i < 9; i++) add(W.splat, sph(0.06, 1.4, 0.4, 1.2, 10), lasM[i % 2], Math.cos(i * 0.7) * 0.4, 0.02, Math.sin(i * 0.7) * 0.4);
  W.splat.visible = false;
  const broom = new THREE.Group(); add(broom, cap(0.025, 1.7), clay('#b07a4f'), 0, 0.9, 0); add(broom, rbox(0.38, 0.16, 0.1, 0.03), clay('#ffd23a'), 0, 1.85, 0); W.props.broom = { group: broom };
  const chair = new THREE.Group(); add(chair, rbox(0.5, 0.06, 0.5, 0.02), clay('#3fa9ff'), 0, 0.48, 0); add(chair, rbox(0.5, 0.5, 0.06, 0.02), clay('#3fa9ff'), 0, 0.75, -0.22); for (const [x, z] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) add(chair, cap(0.02, 0.45), clay('#c8cdd8', { metalness: 0.6 }), x, 0.24, z); K.add(chair); W.canteenChair = chair;
  lamp(K, 1.8, 2.5, 2.2, 8); lamp(K, -3.5, 2.8, -1, 5); lamp(K, 3.5, 2.8, 1, 5);

  // ---------- DESK (x = -2300): notebook close-up ----------
  const D = room('desk', -2300);
  mesh(box(6, 0.1, 6), clay('#b07a4f'), 0, 0.85, 0, D, { cast: false });
  mesh(box(20, 0.1, 20), clay('#5a4a40'), 0, -0.05, 0, D, { cast: false });
  const nbT = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#fbfaf2'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(80,110,200,0.35)'; x.lineWidth = 3; for (let y = 120; y < h; y += 70) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } x.strokeStyle = 'rgba(220,60,60,0.5)'; x.beginPath(); x.moveTo(110, 0); x.lineTo(110, h); x.stroke();
    hand(x, 'Maths - homework', 140, 180, 56); hand(x, 'Lamine', 140, 320, 70); hand(x, 'idea: swap it!', 140, 460, 62); hand(x, 'Kylian = Barça', 140, 600, 62); hand(x, 'Madrid needs me', 140, 740, 62);
    x.strokeStyle = '#1d2a8a'; x.lineWidth = 6; x.beginPath(); x.arc(820, 520, 70, 0, Math.PI * 2); x.stroke(); for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; x.beginPath(); x.moveTo(820, 520); x.lineTo(820 + Math.cos(a) * 70, 520 + Math.sin(a) * 70); x.stroke(); } });
  const nb = mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: nbT, roughness: 0.85 }), 0, 0.905, 0, D, { cast: false }); nb.rotation.x = -Math.PI / 2; nb.rotation.z = 0.12;
  const pencil = mesh(cap(0.012, 0.3), clay('#ffd23a'), 0.38, 0.92, 0.05, D); pencil.rotation.set(Math.PI / 2, 0, 0.6);
  lamp(D, 0.6, 1.9, 0.9, 2.2);

  // ---------- END CARD (x = -2400): crest on black ----------
  const E = room('endcard', -2400);
  const crest3 = mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: crestTex(512), transparent: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.15, emissiveMap: crestTex(512) }), 0, 1.6, 0, E, { cast: false }); W.crest3 = crest3;
  lamp(E, 0, 2.5, 2.5, 8);

  // ---------- props ----------
  const realSheet = liveTex(800, 1100); drawReal(realSheet.x, 800, 1100); realSheet.t.needsUpdate = true;
  const rs = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.6, 12, 12), new THREE.MeshStandardMaterial({ map: realSheet.t, roughness: 0.9, side: THREE.DoubleSide }));
  { const p = rs.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * Math.cos(p.getY(i) * 33) * 0.008); rs.geometry.computeVertexNormals(); }
  rs.castShadow = true; W.props.realSheet = { group: rs };
  const pen = new THREE.Group(); add(pen, cap(0.012, 0.13), clay('#1d2a8a'), 0, 0, 0); W.props.pen = { group: pen };

  W.resetHooks = W.resetHooks || [];
  W.resetHooks.push(() => {
    W.setPostedSheet('swapped');
    for (const k of ['yamal', 'mbappe', 'jude', 'vini', 'coach']) { const c = W.chars[k]; c.talk(0); c.blink(0); c.look(0, 0); c.setGloves(false); }
    las.position.set(0, 2.97, -1); las.rotation.set(0, 0, 0); las.scale.setScalar(1.25); las.visible = true; W.splat.visible = false;
    for (const p of [W.props.broom, W.props.realSheet, W.props.pen]) { p.group.removeFromParent(); p.group.rotation.set(0, 0, 0); }
    chair.position.set(0, 0, -1); W.gymBell.rotation.set(0, 0, 0); crumple.visible = true;
  });
}

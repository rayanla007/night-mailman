// 14 s style test: "POV: You opened the case. It started counting."  Plane cabin at dusk.
import * as THREE from 'three';
import { W, H, toon, flat, add, ink, rbox, sph, cap, canvasTex, makePerson, flap, makeRenderer, grain, partBadge, timerPill, povCard, caption, choiceCard, clamp01, lerp, ease, easeOut, seg } from './pov.js';

export const DURATION = 14;
let R, scene, camera, P = {}, caseLed, caseG, arms;
const T0 = 47; // timer start (seconds left)

function sunsetTex() {
  return canvasTex(256, 384, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h * 0.62); g.addColorStop(0, '#4a5ea8'); g.addColorStop(0.45, '#c87aa0'); g.addColorStop(0.8, '#ff9a5a'); g.addColorStop(1, '#ffc46a');
    x.fillStyle = g; x.fillRect(0, 0, w, h * 0.62);
    x.fillStyle = '#fff3c8'; x.beginPath(); x.arc(w * 0.45, h * 0.6, 44, Math.PI, 0); x.fill(); x.strokeStyle = '#1a1420'; x.lineWidth = 4; x.stroke();
    const s = x.createLinearGradient(0, h * 0.62, 0, h); s.addColorStop(0, '#3a4a8a'); s.addColorStop(1, '#1e2a5a'); x.fillStyle = s; x.fillRect(0, h * 0.62, w, h);
    x.strokeStyle = 'rgba(255,220,200,0.6)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = h * 0.66 + i * 14; x.beginPath(); x.moveTo(w * 0.2 + (i * 37) % 60, y); x.lineTo(w * 0.55 + (i * 23) % 70, y); x.stroke(); }
    x.strokeStyle = '#1a1420'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, h * 0.62); x.lineTo(w, h * 0.62); x.stroke();
    x.fillStyle = '#ffffff'; for (const [cx, cy, r] of [[60, 120, 22], [90, 112, 28], [125, 122, 20], [190, 70, 16], [214, 64, 22]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
  });
}
function ledTex() { return canvasTex(256, 96, () => {}); }
function drawLed(secs) {
  const t = caseLed, x = t.__x; const s = Math.max(0, Math.ceil(secs)); const txt = '0:' + String(s).padStart(2, '0');
  x.fillStyle = '#1a0606'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#ff2a2a'; x.font = '900 70px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 52); t.needsUpdate = true;
}

export async function init() {
  R = makeRenderer();
  scene = new THREE.Scene(); scene.background = new THREE.Color('#2a3050');
  camera = new THREE.PerspectiveCamera(92, 720 / 1280, 0.03, 60);
  scene.add(new THREE.HemisphereLight('#fff0e4', '#8a88b8', 2.6));
  const sun = new THREE.DirectionalLight('#ffc8a0', 1.6); sun.position.set(6, 3, -2); scene.add(sun);
  const amb = new THREE.AmbientLight('#c8c8ec', 1.1); scene.add(amb);

  // ---- cabin (aisle along z, camera looks toward -z) ----
  const cab = new THREE.Group(); scene.add(cab);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 40, 1, true), toon('#d9d6e8', { side: THREE.BackSide })); shell.rotation.x = Math.PI / 2; shell.scale.set(1.95, 1.0, 1.45); shell.position.set(0, 0.95, -8); cab.add(shell);
  // floor + aisle carpet
  add(cab, new THREE.BoxGeometry(3.2, 0.05, 30), toon('#3a3f6a'), 0, -0.025, -8, { ink: false });
  const carpet = add(cab, new THREE.BoxGeometry(0.62, 0.02, 30), toon('#2a2f5a'), 0, 0.005, -8, { ink: false });
  for (const sx of [-1, 1]) add(cab, new THREE.BoxGeometry(0.03, 0.025, 30), flat('#e05a5a'), sx * 0.31, 0.01, -8, { ink: false });
  // ceiling panel + light strips
  add(cab, rbox(1.3, 0.08, 30, 0.03), toon('#ecebf4'), 0, 2.32, -8, { ink: 0.6 });
  for (const sx of [-1, 1]) add(cab, new THREE.BoxGeometry(0.06, 0.02, 30), flat('#fff4dc'), sx * 0.66, 2.27, -8, { ink: false });
  // overhead bins
  for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
    const b = add(cab, rbox(0.75, 0.42, 1.55, 0.06), toon('#e4e2ee'), sx * 1.12, 1.98, 1.2 - i * 1.6); b.rotation.z = sx * -0.28;
    add(b, new THREE.BoxGeometry(0.5, 0.04, 0.12), toon('#b8b6c8'), 0, -0.2, 0.0, { ink: 0.6 }).position.x = -sx * 0.05;
  }
  // windows + wall panels
  const sunsetM = new THREE.MeshBasicMaterial({ map: sunsetTex() });
  for (const sx of [-1, 1]) for (let i = 0; i < 16; i++) {
    const z = 1.0 - i * 0.85; const wg = new THREE.Group(); wg.position.set(sx * 1.78, 1.12, z); wg.rotation.y = -sx * Math.PI / 2; wg.rotation.x = 0; wg.rotation.z = sx * 0.12; cab.add(wg);
    add(wg, rbox(0.34, 0.5, 0.06, 0.12), toon('#c9c6da'), 0, 0, 0, { ink: 0.8 });
    const pane = add(wg, new THREE.PlaneGeometry(0.24, 0.38), sunsetM, 0, 0, 0.035, { ink: false });
    const shade = add(wg, rbox(0.26, 0.06, 0.02, 0.01), toon('#e8e6f0'), 0, 0.18, 0.04, { ink: 0.5 });
  }
  // seats: rows every 0.85 m
  const seatM = toon('#2d4a9a'), coverM = toon('#f0eff6'), armM = toon('#9a9aae');
  const seats = [];
  for (let r = 0; r < 14; r++) for (const sx of [-1, 1]) for (let c = 0; c < 3; c++) {
    const x = sx * (0.56 + c * 0.5), z = 0.4 - r * 0.85; const s = new THREE.Group(); s.position.set(x, 0, z); cab.add(s);
    add(s, rbox(0.46, 0.14, 0.48, 0.06), seatM, 0, 0.44, -0.02);
    const back = add(s, rbox(0.46, 0.72, 0.13, 0.07), seatM, 0, 0.86, 0.22); back.rotation.x = -0.12;
    add(back, rbox(0.36, 0.17, 0.02, 0.02), coverM, 0, 0.24, -0.07, { ink: 0.6 });
    add(s, rbox(0.05, 0.05, 0.42, 0.02), armM, -0.25, 0.6, 0.02, { ink: 0.6 });
    add(s, new THREE.BoxGeometry(0.06, 0.4, 0.06), armM, 0, 0.2, 0, { ink: false });
    seats.push({ x, z, r, sx, c });
  }
  // passengers
  const looks = [
    { skin: '#f0c8a8', hair: '#6a4a2a', top: '#5a6a8a' }, { skin: '#8a5a3c', hair: '#1a1210', top: '#c84a4a', hairStyle: 'short' }, { skin: '#e8b890', hair: '#c8a060', top: '#3a8a6a', hairStyle: 'bun' },
    { skin: '#5a3626', hair: '#120c0a', top: '#d8a040' }, { skin: '#f4d0b0', hair: '#3a2416', top: '#6a4a9a', hairStyle: 'long' }, { skin: '#c89070', hair: '#2a1d16', top: '#4a4a52', hairStyle: 'bald' },
  ];
  P.pass = [];
  let k = 0;
  for (const s of seats) {
    if (s.r === 0 && s.sx === 1) continue; // our row (handled)
    if ((s.r * 7 + s.c * 3 + (s.sx > 0 ? 1 : 0)) % 5 === 0) continue; // empty
    if (s.r === 4 && s.sx === -1 && s.c === 0) continue; // agent's seat
    if (s.r > 10) continue;
    const p = makePerson({ ...looks[k % looks.length], scale: 0.95 }); k++;
    p.group.position.set(s.x, 0.02, s.z - 0.02); p.group.rotation.y = Math.PI; p.sit(); p.sleep(true); p.J.neck.rotation.set(0.25, 0, (k % 3 - 1) * 0.25); cab.add(p.group);
    P.pass.push({ p, s, ph: k * 0.7 });
  }
  // the kid next to you (middle seat of our row), and the agent
  P.kid = makePerson({ skin: '#d8a074', hair: '#3a2416', top: '#ffc928', pants: '#3a5aa0', kid: true, scale: 0.9 });
  P.kid.group.position.set(1.56, 0.02, 0.38); P.kid.group.rotation.y = Math.PI; P.kid.sit(); cab.add(P.kid.group);
  P.agent = makePerson({ skin: '#c88a66', hair: '#1a1210', top: '#1f2024', pants: '#18191d', mustache: true, scale: 1.04 });
  cab.add(P.agent.group);
  // the case on your lap
  caseG = new THREE.Group(); cab.add(caseG);
  add(caseG, rbox(0.52, 0.12, 0.36, 0.03), toon('#b8bcc8'), 0, 0, 0, { ink: 1.2 });
  add(caseG, rbox(0.5, 0.02, 0.34, 0.01), toon('#8a8e9a'), 0, 0.055, 0, { ink: false });
  add(caseG, rbox(0.2, 0.025, 0.14, 0.01), toon('#dfe2ea'), 0.1, 0.07, 0.02, { ink: 0.7 });
  for (let i = 0; i < 12; i++) add(caseG, rbox(0.04, 0.018, 0.03, 0.006), toon('#f4f4f8'), 0.04 + (i % 3) * 0.055, 0.085, -0.025 + Math.floor(i / 3) * 0.035 - 0.03, { ink: 0.5 });
  caseLed = ledTex(); const led = add(caseG, new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshBasicMaterial({ map: caseLed }), -0.12, 0.072, -0.02, { ink: false }); led.rotation.x = -Math.PI / 2;
  add(caseG, new THREE.TorusGeometry(0.06, 0.014, 8, 20, Math.PI), toon('#2a2a30'), 0, 0.0, 0.2, { ink: 0.8 }).rotation.set(-Math.PI / 2, 0, 0);
  // POV arms (teal sleeves) — upper + fore arm segments between shoulder, elbow and hand points (world)
  const sleeve = toon('#2f9a92'), skin = toon('#e6b38e');
  arms = [0, 1].map(() => { const g = new THREE.Group(); cab.add(g); const up = add(g, cap(0.075, 1), sleeve), fo = add(g, cap(0.065, 1), sleeve), hand = add(g, sph(0.065, 1, 0.75, 1.2), skin); const th = add(hand, cap(0.022, 0.05), skin, 0, 0, 0); return { up, fo, hand, th }; });
}

const Y = new THREE.Vector3(0, 1, 0);
function limb(m, a, b) { const d = b.clone().sub(a); const len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(1, Math.max(0.01, len - 0.09) / 1 , 1); }
function placeArms(t, camPos, grip) {
  // body anchor: below and slightly behind the head
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const right = new THREE.Vector3().crossVectors(fwd, Y).normalize();
  const chest = camPos.clone().add(new THREE.Vector3(0, -0.42, 0)).addScaledVector(fwd, -0.05);
  [-1, 1].forEach((sx, i) => {
    const sh = chest.clone().addScaledVector(right, sx * 0.24);
    const hand = grip[i];
    const mid = sh.clone().lerp(hand, 0.5).addScaledVector(right, sx * 0.13).add(new THREE.Vector3(0, -0.1, 0));
    const A = arms[i]; limb(A.up, sh, mid); limb(A.fo, mid, hand); A.hand.position.copy(hand); A.hand.lookAt(hand.clone().add(hand.clone().sub(mid)));
    A.th.position.set(-sx * 0.05, 0.02, 0.0);
  });
}
const SPEAK = [
  // [a, b, text, color]
  [0.5, 2.4, 'Is that... a timer?', '#ffd23a'],
  [3.6, 5.6, "Hey! Don't touch that!", '#ff8fc8'],
  [7.0, 8.9, 'Give me the case!', '#ff8fc8'],
  [9.8, 11.6, 'Throw it out the window!', '#8ff0a0'],
];

export function frame(x, t) {
  const left = T0 - t;
  drawLed(left);
  // case + grip
  const pull = seg(t, 7.2, 8.6), shove = seg(t, 9.6, 11.8);
  const cp = new THREE.Vector3(0.56 + shove * 0.2, 0.7 + pull * 0.08 + shove * 0.14, 0.02 + pull * 0.1 - shove * 0.05);
  caseG.position.copy(cp); caseG.rotation.set(0.05 + pull * 0.2, 0.1 - shove * 0.4, 0.03 * Math.sin(t * 2));
  // camera path: look down at case -> whip up the aisle -> follow agent -> turn to the kid/window
  const shake = (f, a) => a * (Math.sin(t * f) * 0.6 + Math.sin(t * f * 2.3 + 1) * 0.4);
  const base = new THREE.Vector3(0.56, 1.14, 0.34);
  // const agentPos = new THREE.Vector3(-0.56, 0, -3.0);
  // agent: sits (0-3.4), stands + turns (3.4-4.2), walks up aisle (4.2-7.4), reaches (7.4-9.5)
  const A = P.agent; const st = seg(t, 3.4, 4.2), wk = seg(t, 4.2, 7.4);
  if (t < 3.4) { A.group.position.set(-0.56, 0.02, -3.0 - 0.02); A.group.rotation.y = Math.PI; A.sit(); A.face('neutral'); A.look(0, 0); A.sleep(false); A.J.neck.rotation.set(0.1, 0, 0); }
  else if (t < 4.2) { A.pose({ hipsY: lerp(-0.38, 0, st), hipL: [lerp(-1.5, 0, st), 0, 0], hipR: [lerp(-1.5, 0, st), 0, 0], kneeL: [lerp(1.5, 0, st), 0, 0], kneeR: [lerp(1.5, 0, st), 0, 0] }); A.group.position.set(lerp(-0.56, -0.25, st), 0.02, -3.0); A.group.rotation.y = lerp(Math.PI, 0.25, ease(st)); A.face('angry'); A.look(0.3, 0); }
  else if (t < 7.4) { const z = lerp(-3.0, -0.55, ease(wk)); A.group.position.set(lerp(-0.25, 0.05, wk), 0.02, z); A.group.rotation.y = 0.28; A.walk(t, 9); A.face('shout'); A.look(0.4, 0.1); }
  else { const rk = seg(t, 7.4, 8.0); A.group.position.set(0.1 + 0.05 * rk, 0.02, -0.55 + 0.12 * rk); A.group.rotation.y = 0.35; A.pose({ shoulderL: [-1.5 * rk, 0, 0.1], shoulderR: [-1.6 * rk, 0, -0.1], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], waist: [0.35 * rk, 0, 0] }); A.face(t > 9.6 ? 'shocked' : 'shout'); A.look(0.5, -0.4); }
  A.talk(flap(t, SPEAK[1][0], SPEAK[1][1]) || flap(t, SPEAK[2][0], SPEAK[2][1]));
  // passengers wake at ~7s, turn to look
  for (const { p, s, ph } of P.pass) { const wake = t > 6.6 + (ph % 1.2) && s.r < 6; p.sleep(!wake); if (wake) { p.face('scared'); p.look(s.sx > 0 ? 0.5 : -0.5, 0.1); p.J.neck.rotation.set(0, (s.sx > 0 ? 1 : -1) * -0.6 + Math.PI * 0, 0); p.head.rotation.y = 0; p.J.neck.rotation.y = s.x > 0.3 ? -2.6 : 2.6; p.J.neck.rotation.y = 0; p.J.waist.rotation.y = (s.x < 0 ? -1 : 1) * 0.5; } }
  // kid
  const K = P.kid; K.sit(); const kt = t > 9.4; K.face(kt ? 'shout' : t > 7 ? 'scared' : 'neutral'); K.look(kt ? 0.2 : 0.4, kt ? 0 : -0.5); K.J.neck.rotation.set(kt ? 0 : 0.3, kt ? 1.15 : 0.5, 0); K.J.waist.rotation.y = kt ? 0.45 : 0.2; K.talk(flap(t, SPEAK[3][0], SPEAK[3][1]));
  if (kt) K.pose({ hipsY: -0.3, hipL: [-1.5, 0, 0.05], hipR: [-1.5, 0, -0.05], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderR: [-1.6, 0, 0.6], elbowR: [-0.4, 0, 0], neck: [0, 1.15, 0], waist: [0, 0.45, 0] });

  let look;
  const lookCase = cp.clone().add(new THREE.Vector3(-0.02, 0, -0.05));
  const lookAisle = new THREE.Vector3(-0.2, 1.25, -4.0);
  const agentHead = A.group.position.clone().add(new THREE.Vector3(0, 1.55, 0));
  if (t < 3.3) look = lookCase.clone().add(new THREE.Vector3(0, 0, -0.2 * t / 3.3));
  else if (t < 3.8) look = lookCase.clone().lerp(lookAisle, easeOut(seg(t, 3.3, 3.7)));
  else if (t < 9.4) look = lookAisle.clone().lerp(agentHead.clone().add(new THREE.Vector3(0, -0.25, 0)), ease(seg(t, 3.8, 6.5)));
  else { const k2 = easeOut(seg(t, 9.4, 9.9)); look = agentHead.clone().add(new THREE.Vector3(0, -0.25, 0)).lerp(new THREE.Vector3(1.45, 1.05, 0.05), k2); }
  const camPos = base.clone(); camPos.z += pull * 0.02;
  camera.position.copy(camPos); camera.position.x += shake(5.1, 0.008); camera.position.y += shake(6.3, 0.008);
  const lk = look.clone(); lk.x += shake(3.7, 0.03); lk.y += shake(4.4, 0.025); camera.lookAt(lk);
  camera.rotation.z += shake(2.1, 0.02) + (t > 3.3 && t < 3.8 ? 0.06 * Math.sin(seg(t, 3.3, 3.8) * Math.PI) : 0);
  // hands on the case handles
  const q = new THREE.Quaternion().setFromEuler(caseG.rotation);
  const gL = new THREE.Vector3(-0.24, 0.02, 0.1).applyQuaternion(q).add(cp), gR = new THREE.Vector3(0.24, 0.02, 0.1).applyQuaternion(q).add(cp);
  placeArms(t, camPos, [gL, gR]);

  window.__dbg = () => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0, 0), camera); const h = rc.intersectObjects(scene.children, true).slice(0, 4); return { cam: camera.position.toArray().map(v => +v.toFixed(2)), hits: h.map(i => [i.object.geometry.type, i.object.material.type, +i.distance.toFixed(2), i.object.parent && i.object.parent.type]) }; };
  const img = R.render(scene, camera, t);
  x.drawImage(img, 0, 0, W, H);
  grain(x);
  // HUD
  partBadge(x, 'PART 1');
  const cardK = t < 3.2 ? 1 : 1 - seg(t, 3.2, 3.5);
  if (cardK > 0) povCard(x, [[['YOU ', 0], ['OPENED', 1], [' THE CASE.', 0]], [['IT STARTED ', 0], ['COUNTING.', 1]]], Math.min(cardK, seg(t, 0, 0.35) + 0.01));
  if (t >= 3.2) timerPill(x, left, Math.max(0, 1 - ((left % 1) + 1) % 1 * 6));
  for (const [a, b, s, c] of SPEAK) if (t >= a && t < b) caption(x, s, c, t - a);
  if (t > 12) choiceCard(x, seg(t, 12, 12.6), 'HAND IT OVER', 'THROW IT OUT');
}

// Reusable plane-cabin set for the POV series: cabin, seats, passengers, Maya, the agent, the attendant,
// the case (lid, keypad, LED), oxygen masks, cockpit door, POV arms, lights.
import * as THREE from 'three';
import { toon, flat, add, rbox, sph, cap, canvasTex, lerp, clamp01 } from './pov.js';
import { makePerson } from './people.js';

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
const Y = new THREE.Vector3(0, 1, 0);

export function buildCabin(scene) {
  const S = {};
  S.hemi = new THREE.HemisphereLight('#fff4ea', '#a0a6bc', 2.5); scene.add(S.hemi);
  S.sun = new THREE.DirectionalLight('#ffc8a0', 1.6); S.sun.position.set(6, 3, -2); scene.add(S.sun);
  S.amb = new THREE.AmbientLight('#dfe2ee', 1.0); scene.add(S.amb);
  S.red = new THREE.PointLight('#ff2020', 0, 9, 1.2); S.red.position.set(0, 2.1, -1.5); scene.add(S.red);
  S.cockpitLight = new THREE.PointLight('#fff6e0', 0, 8, 1.4); S.cockpitLight.position.set(0, 1.4, -11.2); scene.add(S.cockpitLight);

  const cab = new THREE.Group(); scene.add(cab); S.cab = cab;
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 40, 1, true), toon('#cfd2dc', { side: THREE.BackSide })); shell.rotation.x = Math.PI / 2; shell.scale.set(1.95, 1.0, 1.45); shell.position.set(0, 0.95, -8); cab.add(shell);
  add(cab, new THREE.BoxGeometry(3.2, 0.05, 30), toon('#3a3f6a'), 0, -0.025, -8, { ink: false });
  add(cab, new THREE.BoxGeometry(0.62, 0.02, 30), toon('#2a2f5a'), 0, 0.005, -8, { ink: false });
  for (const sx of [-1, 1]) add(cab, new THREE.BoxGeometry(0.03, 0.025, 30), flat('#e05a5a'), sx * 0.31, 0.01, -8, { ink: false });
  add(cab, rbox(1.3, 0.08, 30, 0.03), toon('#ecebf4'), 0, 2.32, -8, { ink: 0.6 });
  S.strips = [-1, 1].map(sx => add(cab, new THREE.BoxGeometry(0.06, 0.02, 30), flat('#fff4dc'), sx * 0.66, 2.27, -8, { ink: false }));
  for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
    const b = add(cab, rbox(0.75, 0.42, 1.55, 0.06), toon('#e6e7ee'), sx * 1.12, 1.98, 1.2 - i * 1.6); b.rotation.z = sx * -0.28;
    add(b, new THREE.BoxGeometry(0.5, 0.04, 0.12), toon('#b8b6c8'), -sx * 0.05, -0.2, 0.0, { ink: 0.6 });
  }
  const sunsetM = new THREE.MeshBasicMaterial({ map: sunsetTex() });
  for (const sx of [-1, 1]) for (let i = 0; i < 16; i++) {
    const z = 1.0 - i * 0.85; const wg = new THREE.Group(); wg.position.set(sx * 1.78, 1.12, z); wg.rotation.y = -sx * Math.PI / 2; wg.rotation.z = sx * 0.12; cab.add(wg);
    add(wg, rbox(0.34, 0.5, 0.06, 0.12), toon('#c9c6da'), 0, 0, 0, { ink: 0.8 });
    add(wg, new THREE.PlaneGeometry(0.24, 0.38), sunsetM, 0, 0, 0.035, { ink: false });
    add(wg, rbox(0.26, 0.06, 0.02, 0.01), toon('#e8e6f0'), 0, 0.18, 0.04, { ink: 0.5 });
  }
  // front bulkhead + cockpit door (z = -11.2)
  const bulk = add(cab, new THREE.BoxGeometry(3.6, 2.6, 0.1), toon('#cfcbe0'), 0, 1.2, -11.3, { ink: 0.8 });
  add(cab, new THREE.PlaneGeometry(0.8, 1.9), flat('#fff8e8'), 0, 0.98, -11.36, { ink: false });
  S.door = new THREE.Group(); S.door.position.set(-0.4, 0, -11.22); cab.add(S.door);
  add(S.door, rbox(0.8, 1.9, 0.06, 0.03), toon('#8a8aa8'), 0.4, 0.98, 0, { ink: 1 });
  add(S.door, sph(0.03), toon('#e8e8f0'), 0.72, 1.0, 0.04, { ink: 0.6 });
  const sign = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#e3262f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 34px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CREW ONLY', w / 2, h / 2 + 2); });
  add(S.door, new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ map: sign }), 0.4, 1.6, 0.035, { ink: false });
  // seats
  const seatM = toon('#3d5a96'), coverM = toon('#f0eff6'), armM = toon('#9a9aae');
  const seats = [];
  for (let r = 0; r < 13; r++) for (const sx of [-1, 1]) for (let c = 0; c < 3; c++) {
    const x = sx * (0.56 + c * 0.5), z = 0.4 - r * 0.85; const s = new THREE.Group(); s.position.set(x, 0, z); cab.add(s);
    add(s, rbox(0.46, 0.14, 0.48, 0.06), seatM, 0, 0.44, -0.02);
    const back = add(s, rbox(0.46, 0.72, 0.13, 0.07), seatM, 0, 0.86, 0.22); back.rotation.x = -0.12;
    add(back, rbox(0.36, 0.17, 0.02, 0.02), coverM, 0, 0.24, -0.07, { ink: 0.6 });
    add(s, rbox(0.05, 0.05, 0.42, 0.02), armM, -0.25, 0.6, 0.02, { ink: 0.6 });
    add(s, new THREE.BoxGeometry(0.06, 0.4, 0.06), armM, 0, 0.2, 0, { ink: false });
    seats.push({ x, z, r, sx, c });
  }
  // oxygen masks: one per seat block per row, hidden in the ceiling until dropped
  S.masks = [];
  for (let r = 1; r < 9; r++) for (const sx of [-1, 1]) for (const c of [0, 2]) {
    const g = new THREE.Group(); g.position.set(sx * (0.56 + c * 0.5), 1.78, 0.25 - r * 0.85); cab.add(g);
    const tube = add(g, new THREE.CylinderGeometry(0.006, 0.006, 1, 6), flat('#f4f4f4'), 0, -0.5, 0, { ink: 0.5 });
    const cup = add(g, new THREE.CylinderGeometry(0.045, 0.035, 0.05, 14), toon('#ffe066'), 0, -1, 0, { ink: 0.8 });
    g.visible = false; S.masks.push({ g, tube, cup, ph: r * 1.3 + c + sx });
  }
  // passengers
  const looks = [
    { skin: '#f0c8a8', hair: '#6a4a2a', top: '#5a6a8a' }, { skin: '#8a5a3c', hair: '#1a1210', top: '#c84a4a' }, { skin: '#e8b890', hair: '#c8a060', top: '#3a8a6a', hairStyle: 'bun' },
    { skin: '#5a3626', hair: '#120c0a', top: '#d8a040', hairStyle: 'curly' }, { skin: '#f4d0b0', hair: '#3a2416', top: '#6a4a9a', hairStyle: 'long' }, { skin: '#c89070', hair: '#2a1d16', top: '#4a4a52', hairStyle: 'bald', mustache: true },
  ];
  S.pass = []; let k = 0;
  for (const s of seats) {
    if (s.r === 0 && s.sx === 1) continue;
    if ((s.r * 7 + s.c * 3 + (s.sx > 0 ? 1 : 0)) % 5 === 0) continue;
    if (s.r === 4 && s.sx === -1 && s.c === 0) continue;
    if (s.r > 9) continue;
    const p = makePerson({ ...looks[k % looks.length], scale: 0.95 }); k++;
    p.group.position.set(s.x, 0.02, s.z - 0.02); p.group.rotation.y = Math.PI; p.sit(); p.sleep(true); cab.add(p.group);
    S.pass.push({ p, s, ph: k * 0.7, tilt: (k % 3 - 1) * 0.25 });
  }
  S.talker = S.pass.find(o => o.s.r === 1 && o.s.sx === -1 && o.s.c === 0) || S.pass[0];
  S.maya = makePerson({ skin: '#d8a074', hair: '#3a2416', top: '#ffc928', pants: '#3a5aa0', kid: true, scale: 1.0, hairStyle: 'ponytail', outfit: 'hoodie', shoes: '#e8e8ee', sole: '#c8c8d0' });
  S.maya.group.position.set(1.56, 0.02, 0.38); S.maya.group.rotation.y = Math.PI; cab.add(S.maya.group);
  S.agent = makePerson({ skin: '#c88a66', hair: '#1a1210', top: '#25262c', pants: '#1c1d22', mustache: true, scale: 1.02, outfit: 'suit', earpiece: true, sole: '#2a2a2e' });
  add(S.agent.J.waist, rbox(0.05, 0.03, 0.02, 0.008), flat('#e3262f'), 0.1, 0.42, 0.115, { ink: 0.5 }); // red pin, same as the case stripe
  cab.add(S.agent.group);
  S.attendant = makePerson({ skin: '#f0c8a8', hair: '#5a3a22', top: '#24306a', pants: '#24306a', hairStyle: 'bun', scale: 0.96, outfit: 'uniform', shoes: '#1a1a22', sole: '#1a1a22' });
  add(S.attendant.J.neck, sph(0.06, 1.3, 0.6, 1.1), toon('#e3262f'), 0, 0.0, 0.04, { ink: 0.7 });
  cab.add(S.attendant.group);
  // the case
  const caseG = new THREE.Group(); cab.add(caseG); S.caseG = caseG;
  add(caseG, rbox(0.52, 0.1, 0.36, 0.03), toon('#b8bcc8'), 0, 0, 0, { ink: 1.2 });
  add(caseG, rbox(0.53, 0.03, 0.37, 0.01), flat('#e3262f'), 0, -0.035, 0, { ink: false });
  add(caseG, rbox(0.48, 0.015, 0.32, 0.01), toon('#3a3a44'), 0, 0.048, 0, { ink: false });
  add(caseG, rbox(0.2, 0.02, 0.14, 0.01), toon('#dfe2ea'), 0.1, 0.06, 0.02, { ink: 0.7 });
  S.keys = [];
  for (let i = 0; i < 12; i++) { const kk = add(caseG, rbox(0.04, 0.018, 0.03, 0.006), toon('#f4f4f8'), 0.04 + (i % 3) * 0.055, 0.075, -0.045 + Math.floor(i / 3) * 0.035, { ink: 0.5 }); S.keys.push(kk); }
  S.led = canvasTex(256, 96, () => {});
  const led = add(caseG, new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshBasicMaterial({ map: S.led }), -0.12, 0.062, -0.02, { ink: false }); led.rotation.x = -Math.PI / 2;
  const warn = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#ffd23a'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = '900 30px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DO NOT OPEN', w / 2, h / 2 + 2); });
  S.lid = new THREE.Group(); S.lid.position.set(0, 0.05, -0.18); caseG.add(S.lid);
  add(S.lid, rbox(0.52, 0.06, 0.36, 0.03), toon('#b8bcc8'), 0, 0.03, 0.18, { ink: 1.2 });
  add(S.lid, rbox(0.46, 0.01, 0.3, 0.01), toon('#2a2a34'), 0, -0.002, 0.18, { ink: false });
  const wl = add(S.lid, new THREE.PlaneGeometry(0.24, 0.06), new THREE.MeshBasicMaterial({ map: warn }), 0, 0.062, 0.2, { ink: false }); wl.rotation.x = -Math.PI / 2;
  add(caseG, new THREE.TorusGeometry(0.06, 0.014, 8, 20, Math.PI), toon('#2a2a30'), 0, 0.0, 0.2, { ink: 0.8 }).rotation.set(-Math.PI / 2, 0, 0);
  // POV arms
  const sleeve = toon('#2f9a92'), skin = toon('#e6b38e');
  S.arms = [0, 1].map(() => { const g = new THREE.Group(); cab.add(g); const up = add(g, cap(0.075, 1), sleeve), fo = add(g, cap(0.065, 1), sleeve), hand = add(g, sph(0.065, 1, 0.75, 1.2), skin); const finger = add(hand, cap(0.02, 0.06), skin, 0, 0, 0.07); finger.rotation.x = Math.PI / 2; finger.visible = false; return { up, fo, hand, finger }; });
  return S;
}

export function drawLed(S, txt, color = '#ff2a2a') {
  const x = S.led.__x; x.fillStyle = '#1a0606'; x.fillRect(0, 0, 256, 96); x.fillStyle = color; x.font = '900 66px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 52); S.led.needsUpdate = true;
}
function limb(m, a, b) { const d = b.clone().sub(a); const len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(1, Math.max(0.01, len - 0.09), 1); }
export function placeArms(S, camera, camPos, grip, point = [false, false]) {
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const right = new THREE.Vector3().crossVectors(fwd, Y).normalize();
  const chest = camPos.clone().add(new THREE.Vector3(0, -0.42, 0)).addScaledVector(fwd, -0.05);
  [-1, 1].forEach((sx, i) => {
    const sh = chest.clone().addScaledVector(right, sx * 0.24), hand = grip[i];
    const mid = sh.clone().lerp(hand, 0.5).addScaledVector(right, sx * 0.13).add(new THREE.Vector3(0, -0.1, 0));
    const A = S.arms[i]; limb(A.up, sh, mid); limb(A.fo, mid, hand); A.hand.position.copy(hand); A.hand.lookAt(hand.clone().add(hand.clone().sub(mid)));
    A.finger.visible = point[i];
  });
}

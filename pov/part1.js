// "THE CASE" — Part 1 (~80 s). POV survival series on a night flight.
import * as THREE from 'three';
import { W, H, makeRenderer, grain, partBadge, timerPill, povCard, caption, choiceCard, flap, clamp01, lerp, ease, easeOut, seg } from './pov.js';
import { buildCabin, drawLed, placeArms } from './plane_set.js';

export const DURATION = 80;
const T0 = 87, PEN_AT = 43.0, PEN = 10, END = 76;
let R, scene, camera, S, TIMING = [];
const COL = { you: '#ffffff', maya: '#ffd23a', agent: '#ff8fc8', attendant: '#8fd0ff', passenger: '#ffb070', captain: '#8ff0a0' };
export const timerLeft = t => Math.max(0, T0 - t - (t >= PEN_AT ? PEN : 0));
const mmss = s => { s = Math.max(0, Math.ceil(s - 1e-6)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export async function init() {
  TIMING = await fetch('/pov/part1_timing.json?v=' + Date.now()).then(r => r.json());
  R = makeRenderer();
  scene = new THREE.Scene(); scene.background = new THREE.Color('#2a3050');
  camera = new THREE.PerspectiveCamera(92, 720 / 1280, 0.03, 60);
  S = buildCabin(scene);
}

// --- caption chunks: 1–3 words, timed across the spoken line ---
function chunks(line) {
  const w = line.text.split(' '); const out = []; let cur = [];
  for (const x of w) { cur.push(x); if (cur.length >= 3 || /[.!?,]$/.test(x) && cur.length >= 2) { out.push(cur.join(' ')); cur = []; } }
  if (cur.length) out.push(cur.join(' '));
  const a = line.start, b = Math.max(line.end, a + 0.9 * out.length) + 0.2; const tot = out.reduce((s, c) => s + c.split(' ').length, 0);
  let tt = a; return out.map(c => { const d = (b - a) * c.split(' ').length / tot; const r = [tt, tt + d, c]; tt += d; return r; });
}
let CH = null;
function speaking(who, t) { for (const l of TIMING) if (l.who === who && t >= l.start && t <= l.end) return flap(t, l.start, l.end); return 0; }

// --- camera look schedule: [time, target, transition seconds] ---
const wp = (o) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; };
function targets(cp) {
  const A = S.agent, M = S.maya;
  return {
    case: cp.clone().add(new THREE.Vector3(-0.02, 0, -0.08)),
    keypad: cp.clone().add(new THREE.Vector3(0.02, 0.02, -0.02)),
    maya: wp(M.head).add(new THREE.Vector3(0.02, -0.06, 0)),
    agent: wp(A.head).add(new THREE.Vector3(0, -0.18, 0)),
    agentSeat: new THREE.Vector3(-0.5, 1.15, -3.0),
    attendant: wp(S.attendant.head).add(new THREE.Vector3(0.2, -0.2, 0)),
    talker: wp(S.talker.p.head).add(new THREE.Vector3(0, -0.12, 0)),
    tug: cp.clone().lerp(wp(A.head), 0.55),
    ceiling: new THREE.Vector3(0.2, 2.15, -1.4),
    masks: new THREE.Vector3(0.9, 1.45, -0.9),
    cockpit: new THREE.Vector3(0.0, 1.15, -11.2),
  };
}
const SCHED = [
  [0, 'case', 0], [2.4, 'maya', 0.35], [6.6, 'case', 0.35], [11.2, 'agentSeat', 0.6], [13.4, 'agent', 0.3], [15.9, 'maya', 0.3], [18.0, 'agent', 0.3],
  [21.3, 'attendant', 0.3], [23.6, 'agent', 0.25], [26.0, 'talker', 0.3], [28.8, 'agent', 0.35], [36.4, 'maya', 0.25], [38.5, 'keypad', 0.35],
  [43.9, 'maya', 0.25], [46.0, 'agent', 0.25], [48.3, 'tug', 0.25], [53.2, 'masks', 0.4], [54.4, 'maya', 0.3], [58.3, 'ceiling', 0.45],
  [65.2, 'agent', 0.3], [68.2, 'cockpit', 0.5], [70.8, 'maya', 0.3], [72.9, 'case', 0.3],
];
const LEAN = { agent: 1, agentSeat: 1, attendant: 1, talker: 0.7, cockpit: 1, ceiling: 0.6, tug: 0.5, masks: 0.4 };
function leanOut(t) {
  let i = SCHED.findLastIndex(s => s[0] <= t); if (i < 0) i = 0;
  const [t1, n1, tr] = SCHED[i]; const cur = LEAN[n1] || 0;
  if (i > 0 && tr > 0 && t < t1 + tr) { const prev = LEAN[SCHED[i - 1][1]] || 0; return lerp(prev, cur, easeOut(seg(t, t1, t1 + tr))); }
  return cur;
}
function lookAt(t, T) {
  let i = SCHED.findLastIndex(s => s[0] <= t); if (i < 0) i = 0;
  const [t1, n1, tr] = SCHED[i]; const cur = T[n1].clone();
  if (i > 0 && tr > 0 && t < t1 + tr) { const prev = T[SCHED[i - 1][1]].clone(); return prev.lerp(cur, easeOut(seg(t, t1, t1 + tr))); }
  return cur;
}

function poseAgent(t) {
  const A = S.agent; A.sleep(false);
  const talk = speaking('agent', t);
  if (t < 13.4) {
    A.group.position.set(-0.56, 0.02, -3.02); A.group.rotation.y = Math.PI; A.sit(); A.face(t > 11.2 ? 'angry' : 'neutral'); A.look(0, 0);
    if (t > 11.2) { const k = easeOut(seg(t, 11.2, 11.9)); A.J.waist.rotation.y = -0.9 * k; A.J.neck.rotation.y = -1.2 * k; A.look(-0.5 * k, 0); }
  } else if (t < 14.2) {
    const st = seg(t, 13.4, 14.2);
    A.pose({ hipsY: lerp(A.SITY, 0, st), hipL: [lerp(-1.5, 0, st), 0, 0], hipR: [lerp(-1.5, 0, st), 0, 0], kneeL: [lerp(1.5, 0, st), 0, 0], kneeR: [lerp(1.5, 0, st), 0, 0] });
    A.group.position.set(lerp(-0.56, -0.2, st), 0.02, -3.0); A.group.rotation.y = lerp(Math.PI, 0.2, ease(st)); A.face('angry'); A.look(0.3, 0);
  } else if (t < 29.0) {
    const wk = seg(t, 14.2, 21.0); const moving = t < 21.0;
    A.group.position.set(lerp(-0.2, -0.05, wk), 0.02, lerp(-3.0, -2.35, ease(wk))); A.group.rotation.y = 0.15;
    if (moving) A.walk(t, 7); else A.pose({ shoulderL: [-0.6 - 0.3 * Math.sin(t * 5) * (talk ? 1 : 0), 0, 0.3], elbowL: [-1.0, 0, 0], shoulderR: [-0.3, 0, -0.2], elbowR: [-0.5, 0, 0], waist: [0.1, 0, 0] });
    A.face(talk ? 'shout' : 'angry'); A.look(t > 21.3 && t < 26 ? 0 : 0.3, 0);
  } else if (t < 30.6) {
    const wk = seg(t, 29.0, 30.6); A.group.position.set(lerp(-0.05, 0.12, wk), 0.02, lerp(-2.35, -0.6, ease(wk))); A.group.rotation.y = 0.3; A.walk(t, 9); A.face('angry'); A.look(0.4, -0.2);
  } else if (t < 48.3) {
    A.group.position.set(0.12, 0.02, -0.6); A.group.rotation.y = 0.32;
    const reach = t < 31.6 ? easeOut(seg(t, 29.6, 30.8)) : t < 46 ? 0.35 : 0.8;
    A.pose({ shoulderR: [-1.3 * reach - 0.2, 0, -0.1], elbowR: [-0.3, 0, 0], shoulderL: [-0.4 - (talk ? 0.25 * Math.sin(t * 6) : 0), 0, 0.2], elbowL: [-0.9, 0, 0], waist: [0.15 + 0.15 * reach, 0, 0] });
    A.face(t > 43 && t < 46 ? 'shocked' : talk ? 'shout' : 'angry'); A.look(0.45, -0.45);
  } else if (t < 53.4) {
    const pull = Math.sin(t * 4.2); A.group.position.set(0.14, 0.02, -0.62 - 0.05 * pull); A.group.rotation.y = 0.32;
    A.pose({ shoulderL: [-1.35, 0, -0.1], shoulderR: [-1.35, 0, 0.1], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], waist: [0.35 - 0.12 * pull, 0, 0] });
    A.face(talk ? 'shout' : 'angry'); A.look(0.4, -0.5);
  } else {
    A.group.position.set(0.12, 0.02, -0.66); A.group.rotation.y = 0.32;
    const up = t < 65.2 ? easeOut(seg(t, 53.4, 54.2)) : 1 - easeOut(seg(t, 65.2, 65.8));
    A.pose({ shoulderR: [-0.2, 0, -0.15], shoulderL: [t > 65.2 && t < 68 ? -1.3 : -0.2, 0, 0.15], elbowL: [-0.3, 0, 0], neck: [-0.55 * up, 0, 0] });
    A.face(t > 65.2 ? 'shout' : 'scared'); A.look(0.3 * (1 - up), 0.6 * up - 0.3 * (1 - up));
    if (t > 67.4) { const k = easeOut(seg(t, 67.4, 68.3)); A.group.position.set(lerp(0.12, -0.36, k), 0.02, lerp(-0.66, -0.8, k)); A.group.rotation.y = lerp(0.32, 0.9, k); A.J.neck.rotation.y = 0; A.face('scared'); }
  }
  A.talk(talk);
}
function poseAttendant(t) {
  const F = S.attendant; F.group.visible = t > 20.6; if (!F.group.visible) return;
  F.sleep(false); const talk = speaking('attendant', t);
  if (t < 21.4) { const k = easeOut(seg(t, 20.6, 21.4)); F.group.position.set(lerp(-0.6, -0.02, k), 0.02, -1.8); F.group.rotation.y = Math.PI * 0.8; F.walk(t, 8); }
  else if (t < 29.0) { F.group.position.set(-0.02, 0.02, -1.8); F.group.rotation.y = Math.PI + 0.15; F.pose({ shoulderR: [-1.4, 0, 0.3], elbowR: [-0.4, 0, 0], shoulderL: [-1.3, 0, -0.3], elbowL: [-0.4, 0, 0] }); }
  else if (t < 30.0) { const k = easeOut(seg(t, 29.0, 30.0)); F.group.position.set(lerp(-0.02, -0.45, k), 0.02, -1.85); F.group.rotation.y = Math.PI + 0.15 + 1.2 * k; F.pose({ waist: [0, 0, 0.3 * k] }); }
  else { F.group.position.set(-0.42, 0.02, -1.85); F.group.rotation.y = 0.2; F.pose({ shoulderR: [-0.4, 0, 0], shoulderL: [-0.4, 0, 0] }); }
  F.face(t > 29 ? 'scared' : talk ? 'shout' : 'angry'); F.look(0, 0); F.talk(talk);
}
function posePassengers(t) {
  for (const o of S.pass) {
    const { p, s, ph, tilt } = o; const wake = s.r < 8 && t > 25.6 + (ph % 1.4);
    p.sit(); p.sleep(!wake);
    if (!wake) { p.J.neck.rotation.set(0.25, 0, tilt); continue; }
    const sgn = s.x < 0 ? -1 : 1; p.face(t > 53 ? 'shocked' : 'scared');
    p.J.waist.rotation.y = 0.35 * sgn; p.J.neck.rotation.set(0, 0.55 * sgn, 0); p.look(0.3 * sgn, 0);
    if (t > 53.4 && s.r < 6) p.pose({ hipsY: p.SITY, hipL: [-1.5, 0, 0], hipR: [-1.5, 0, 0], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderL: [-2.4, 0, 0.2], shoulderR: [-2.4, 0, -0.2], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], neck: [-0.4, 0, 0] });
  }
  const T = S.talker; const tk = t > 25.9 && t < 29.5;
  if (tk) { const p = T.p; p.sleep(false); p.J.waist.rotation.y = -1.0; p.J.neck.rotation.set(0, -1.3, 0); p.face('angry'); p.look(-0.3, 0); p.talk(speaking('passenger', t)); }
}
function poseMaya(t) {
  const M = S.maya; M.sleep(false); M.sit(); const talk = speaking('maya', t);
  let yaw = 0.5, pitch = 0.3, face = 'scared', lk = [0.4, -0.5];
  const facing = [[2.4, 6.6], [9.6, 11.4], [15.9, 17.4], [36.4, 38.4], [43.9, 45.6], [54.4, 56.5], [70.8, 80]].some(([a, b]) => t >= a && t < b);
  if (facing) { yaw = 1.15; pitch = 0; lk = [0.2, 0]; face = talk ? 'shout' : 'scared'; }
  if (t >= 13.4 && t < 15.9 || t >= 18 && t < 36.4 && !facing) { yaw = 0.15; pitch = -0.05; lk = [-0.3, 0]; }
  if (t >= 38.5 && t < 43.9) { yaw = 0.6; pitch = 0.35; lk = [0.3, -0.6]; face = talk ? 'shout' : 'scared'; }
  if (t >= 58.3 && t < 65) { yaw = 0.3; pitch = -0.5; lk = [0, 0.6]; }
  if (t >= 68.2 && t < 70.8) { yaw = 0.1; pitch = 0; lk = [-0.2, 0]; }
  M.J.waist.rotation.y = yaw * 0.35; M.J.neck.rotation.set(pitch, yaw * 0.75, 0); M.face(face); M.look(...lk); M.talk(talk);
  if (t >= 38.6 && t < 40.6) { M.J.shoulderR.rotation.set(-1.4, 0, 0.7); M.J.elbowR.rotation.set(-0.2, 0, 0); }
  
}

export function frame(x, t) {
  if (!CH) CH = TIMING.flatMap(l => chunks(l).map(c => [...c, COL[l.who]]));
  const left = timerLeft(t);
  // LED
  const err = t >= PEN_AT && t < PEN_AT + 1.2;
  drawLed(S, err ? (Math.floor(t * 6) % 2 ? 'ERROR' : '') : mmss(left), err ? '#ff5050' : '#ff2a2a');
  // case pose
  const tug = t >= 48.3 && t < 53.4 ? Math.sin(t * 4.2) : 0, tugK = t >= 48.3 && t < 53.4 ? 1 : 0;
  const cp = new THREE.Vector3(0.56, 0.7 + 0.05 * tugK, 0.04 - 0.14 * tugK - 0.1 * tug * tugK);
  if (t > 53.4 && t < 58) cp.z += 0.02;
  S.caseG.position.copy(cp); S.caseG.rotation.set(0.05 + 0.1 * tugK, 0.08 * tug, 0.02 * Math.sin(t * 2));
  // lid: open (-1.9); close attempt 7.4–9.1 then springs open
  let lid = -1.9; if (t >= 7.4 && t < 9.1) lid = lerp(-1.9, -0.18, easeOut(seg(t, 7.4, 8.5))); if (t >= 9.1 && t < 9.5) lid = lerp(-0.18, -1.9, easeOut(seg(t, 9.1, 9.35)));
  S.lid.rotation.x = lid;
  // key presses 41.1 / 41.55 / 42.0 / 42.45
  const presses = [41.1, 41.55, 42.0, 42.45]; let pressKey = -1, pressK = 0;
  presses.forEach((pt, i) => { const k = seg(t, pt - 0.2, pt + 0.2); if (k > 0 && k < 1) { pressKey = i; pressK = Math.sin(k * Math.PI); } });
  S.keys.forEach((k, i) => (k.position.y = 0.075 - (i === pressKey ? 0.008 * pressK : 0)));

  poseAgent(t); poseAttendant(t); posePassengers(t); poseMaya(t);
  // masks
  const drop = t >= 53.0;
  for (const m of S.masks) { m.g.visible = drop; if (!drop) continue; const d = easeOut(seg(t, 53.0 + (m.ph % 0.5), 53.45 + (m.ph % 0.5))); const L = 0.05 + 0.5 * d; m.tube.scale.y = L; m.tube.position.y = -L / 2; m.cup.position.y = -L; m.g.rotation.x = 0.35 * Math.sin(t * 3.1 + m.ph) * Math.exp(-(t - 53.4) * 0.25); m.g.rotation.z = 0.25 * Math.sin(t * 2.3 + m.ph * 2) * Math.exp(-(t - 53.4) * 0.25); }
  // emergency lighting
  const emer = t >= 52.5; const flick = t >= 52.5 && t < 53.6 ? (Math.sin(t * 47) > 0.2 ? 1 : 0.25) : 1;
  S.hemi.intensity = (emer ? 1.7 : 2.6) * flick; S.hemi.color.set(emer ? '#ffd8d4' : '#fff4ea'); S.amb.intensity = (emer ? 0.7 : 1.1) * flick;
  S.red.intensity = emer ? 2.5 + 1.2 * Math.sin(t * 6) : 0; S.strips.forEach(s => s.material.color.set(emer ? (Math.sin(t * 6) > 0 ? '#ff3a3a' : '#a01818') : '#fff4dc'));
  // cockpit door
  const dk = easeOut(seg(t, 68.2, 70.2)); S.door.rotation.y = -1.35 * dk; S.cockpitLight.intensity = 7 * dk;

  // camera
  const T = targets(cp); const lean = t >= 38.5 && t < 47.0 ? easeOut(seg(t, 38.5, 39.2)) * (1 - easeOut(seg(t, 46.0, 46.8))) : 0;
  const lo = leanOut(t); const camPos = new THREE.Vector3(0.56 - 0.3 * lo, 1.14 - 0.1 * lean + 0.06 * lo, 0.34 - 0.1 * lean - 0.08 * lo);
  const intens = tugK ? 2.5 : emer ? 1.6 : 1;
  const sh = (f, a) => a * intens * (Math.sin(t * f) * 0.6 + Math.sin(t * f * 2.3 + 1) * 0.4);
  camera.position.copy(camPos); camera.position.x += sh(5.1, 0.008); camera.position.y += sh(6.3, 0.008);
  const look = lookAt(t, T); look.x += sh(3.7, 0.03); look.y += sh(4.4, 0.025);
  camera.lookAt(look);
  let whipRoll = 0; for (const [ts, , tr] of SCHED) if (tr && t >= ts && t < ts + tr) whipRoll = 0.05 * Math.sin(seg(t, ts, ts + tr) * Math.PI);
  camera.rotation.z += sh(2.1, 0.02) + whipRoll;
  // hands
  const q = new THREE.Quaternion().setFromEuler(S.caseG.rotation);
  let gL = new THREE.Vector3(-0.24, 0.02, 0.1).applyQuaternion(q).add(cp), gR = new THREE.Vector3(0.24, 0.02, 0.1).applyQuaternion(q).add(cp);
  if (t >= 7.3 && t < 9.2) { const lp = new THREE.Vector3(); S.lid.updateMatrixWorld(true); const k = easeOut(seg(t, 7.3, 7.7)); gL.lerp(S.lid.localToWorld(new THREE.Vector3(-0.14, 0.07, 0.34)), k); gR.lerp(S.lid.localToWorld(new THREE.Vector3(0.14, 0.07, 0.34)), k); }
  const typing = t >= 40.7 && t < 42.9; let point = [false, false];
  if (typing) { const kk = pressKey >= 0 ? pressKey : Math.min(3, Math.max(0, Math.floor((t - 40.9) / 0.45))); const kp = new THREE.Vector3(); S.caseG.updateMatrixWorld(true); S.keys[kk].getWorldPosition(kp); gR = kp.add(new THREE.Vector3(0, 0.07 - 0.03 * pressK, 0.06)); point = [false, true]; }
  placeArms(S, camera, camPos, [gL, gR], point);

  x.drawImage(R.render(scene, camera, t), 0, 0, W, H);
  if (emer) { x.save(); x.globalAlpha = 0.05 + 0.04 * Math.sin(t * 6); x.fillStyle = '#ff0000'; x.fillRect(0, 0, W, H); x.restore(); }
  if (err) { x.save(); x.globalAlpha = 0.25 * (Math.floor(t * 6) % 2); x.fillStyle = '#ff0000'; x.fillRect(0, 0, W, H); x.restore(); }
  grain(x);
  // HUD
  partBadge(x, 'PART 1');
  const cardK = t < 3.2 ? Math.min(1, seg(t, 0, 0.35) + 0.01) : 1 - seg(t, 3.2, 3.5);
  if (cardK > 0) povCard(x, [[['YOU ', 0], ['OPENED', 1], [' THE CASE.', 0]], [['IT STARTED ', 0], ['COUNTING.', 1]]], cardK);
  if (t >= 3.2) { const fr = left % 1; timerPill(x, left, (err ? 1 : 0) + Math.max(0, 1 - (1 - fr) * 6) * 0.5); }
  if (t < END) for (const [a, b, s, c] of CH) if (t >= a && t < b) caption(x, s, c, t - a);
  if (t >= END) choiceCard(x, seg(t, END, END + 0.6), 'GO TO THE COCKPIT', 'TRUST THE MAN');
}

// LALIGA HIGH: "Who Swapped the Teams?" — claymation school comedy, 65 s, clips only (no voice / no subtitles)
export const kit = ['clay'];
const PI = Math.PI;
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const Y = W => W.chars.yamal, M = W => W.chars.mbappe, JU = W => W.chars.jude, V = W => W.chars.vini, CO = W => W.chars.coach;
const TXT = (text, color = '#ffffff', y = 330, size = 92) => ({ type: 'text', text, y, size, color });
const GYM = { set: 'gym', light: 'clayDay', moonDir: [0.35, 0.8, 1], shadowSize: 6 };
const CAN = { set: 'canteen', light: 'clayDay', moonDir: [0.35, 0.8, 1], shadowSize: 6 };
const flap = (t, a = 0, b = 99) => (t >= a && t <= b ? 0.2 + 0.6 * Math.abs(Math.sin(t * 13)) * Math.abs(Math.sin(t * 4.1 + 1)) : 0);
const blinkK = (t, ph = 0) => { const c = (t + ph) % 3.1; return c < 0.12 ? Math.sin(c / 0.12 * PI) : 0; };
// put a kid, set face, breathe/idle, optional talking window
function kid(W, c, pos, rot, face, t, { talk, pose = {}, look = [0, 0], ph = 0 } = {}) {
  W.put(c, pos, rot); c.setFace(face); c.look(...look); c.blink(blinkK(t, ph));
  const b = Math.sin(t * 2.2 + ph) * 0.02;
  c.setPose({ waist: [b, 0, 0], neck: [-b, 0, 0], shoulderL: [0, 0, 0.08], shoulderR: [0, 0, -0.08], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], ...pose });
  c.talk(talk ? flap(t, talk[0], talk[1]) : 0);
}
// posted-sheet coordinates: canvas px -> set-local point on the gym door
const SP = (px, py) => [0.56 + (px / 1024 - 0.5) * 0.62, 1.42 - (py / 1100 - 0.5) * 0.666, 0.165];
const sheetCam = (p0, p1, d0, d1, fov = 30) => ({ noDof: true, from: { pos: [p0[0], p0[1], p0[2] + d0], look: p0, fov }, to: { pos: [p1[0], p1[1], p1[2] + d1], look: p1, fov }, sway: 0.15 });
const front = (p, rot, eyeY, d0, d1, fov = 36, side = 0) => { const dx = Math.sin(rot), dz = Math.cos(rot), sx = Math.cos(rot), sz = -Math.sin(rot); const at = d => [p[0] + dx * d * 1.85 + sx * side, eyeY + 0.05, p[2] + dz * d * 1.85 + sz * side]; return { from: { pos: at(d0), look: [p[0], eyeY - 0.04, p[2]], fov }, to: { pos: at(d1), look: [p[0], eyeY - 0.03, p[2]], fov }, sway: 0.25 }; };
const EYE = 1.62; // kids' eye height
const duo = (W, t, yF = 'neutral', mF = 'neutral', o = {}) => { kid(W, Y(W), [-0.35, 0, 1.55], PI + 0.25, yF, t, { ph: 0.3, ...(o.y || {}) }); kid(W, M(W), [1.35, 0, 1.6], PI - 0.3, mF, t, { ph: 1.4, ...(o.m || {}) }); };

export const shots = [
  // ---------------- 0:00–0:06 THE HOOK ----------------
  { ...GYM, dur: 2.2, vo: '[SHEET] Push in on the team sheet taped to the gym door, land on "YAMAL" under "REAL MADRID".', sfx: [{ type: 'whoosh', at: 0.1 }],
    cam: sheetCam([0.56, 1.42, 0.165], SP(230, 330), 2.6, 0.5, 34) },
  { ...GYM, dur: 1.4, vo: 'YAMAL: "Why am I playing for Madrid?"', update(W, t) { kid(W, Y(W), [-0.35, 0, 1.55], -0.35, 'shocked', t, { talk: [0.1, 1.3], look: [0.4, 0.2], pose: { shoulderL: [-0.4, 0, 0.9], elbowL: [-1.6, 0, 0], shoulderR: [-0.4, 0, -0.9], elbowR: [-1.6, 0, 0] } }); }, cam: front([-0.35, 0, 1.55], -0.35, EYE, 1.0, 0.9, 34) },
  { ...GYM, dur: 1.2, vo: '[SHEET] Whip to "MBAPPÉ" under "BARÇA".', sfx: [{ type: 'whoosh', at: 0.05 }], cam: sheetCam(SP(250, 345), SP(700, 345), 0.5, 0.45, 34) },
  { ...GYM, dur: 1.2, vo: 'MBAPPÉ: "Why am I playing for Barça?"  |  ON-SCREEN: WHO SWAPPED THE TEAMS?', update(W, t) { kid(W, M(W), [1.35, 0, 1.6], 0.35, 'shocked', t, { talk: [0.05, 1.1], look: [-0.4, 0.2], pose: { shoulderL: [-1.2, 0, 0.3], elbowL: [-0.4, 0, 0] } }); },
    hud: [TXT('WHO SWAPPED', '#ffffff', 300, 96), TXT('THE TEAMS?', '#ffb020', 400, 96)], cam: front([1.35, 0, 1.6], 0.35, EYE + 0.02, 1.1, 1.0, 34) },
  // ---------------- 0:06–0:12 THE DEADLINE ----------------
  { ...GYM, dur: 2.0, vo: 'Yamal reaches for the sheet; the PE teacher taps it first. COACH: "Whatever\'s on that sheet when the bell rings is official."', sfx: [{ type: 'knock', at: 'u0.4' }],
    update(W, t, u) { const reachK = ease(clamp01(u * 2.2)); kid(W, Y(W), [0.3, 0, 0.85], PI, u > 0.45 ? 'surprised' : 'annoyed', t, { pose: { shoulderR: [-2.0 * reachK, 0, 0.25 * reachK], elbowR: [-0.2, 0, 0] } }); kid(W, CO(W), [1.35, 0, 0.75], -PI / 2 - 0.4, 'stern', t, { talk: [0.6, 2.0], pose: { shoulderL: [-1.9, 0, -0.4], elbowL: [-0.4, 0, 0], wristL: [0, 0, 0.3 * Math.sin(t * 10) * (u > 0.4 ? 1 : 0)] } }); },
    cam: { from: { pos: [-1.2, 1.7, 3.4], look: [0.7, 1.4, 0.4], fov: 40 }, to: { pos: [-1.0, 1.65, 3.0], look: [0.7, 1.4, 0.4], fov: 40 }, sway: 0.25 } },
  { ...GYM, dur: 1.8, vo: 'MBAPPÉ: "When\'s the bell?"', update(W, t) { kid(W, M(W), [1.35, 0, 1.6], -PI / 2 + 0.6, 'worried', t, { talk: [0.15, 1.1] }); kid(W, CO(W), [1.35, 0, 0.6], 0.3, 'stern', t); },
    cam: front([1.35, 0, 1.6], -PI / 2 + 0.6, EYE + 0.02, 1.05, 0.95, 34, 0.15) },
  { ...GYM, dur: 2.2, vo: 'COACH: "In two minutes."  |  ON-SCREEN: 2 MINUTES UNTIL KICKOFF', update(W, t) { kid(W, CO(W), [1.0, 0, 0.9], 0.15, 'stern', t, { talk: [0.1, 1.0], pose: { shoulderR: [-1.4, 0, 0.2], elbowR: [-1.6, 0, 0] } }); },
    hud: [(t, u) => [TXT('2 MINUTES', '#ffffff', 290, 100), TXT('UNTIL KICKOFF', '#ff5a36', 390, 84), { type: 'text', text: '1:' + String(59 - Math.floor(u * 3)).padStart(2, '0'), y: 1480, size: 120, color: '#ffb020' }]],
    cam: front([1.0, 0, 0.9], 0.15, 1.85, 1.05, 0.95, 36) },
  // ---------------- 0:12–0:21 THE CLUE ----------------
  { ...GYM, dur: 3.0, vo: 'Mbappé points at the tiny star over the i in "Kylian". MBAPPÉ: "You dot your i\'s with stars. You wrote this."',
    update(W, t, u) { kid(W, M(W), [1.05, 0, 0.62], PI + 0.15, 'annoyed', t, { talk: [0.2, 2.8], pose: { shoulderR: [-1.75, 0, 0.1], elbowR: [-0.15, 0, 0] } }); },
    cam: sheetCam(SP(640, 300), SP(640, 300), 0.55, 0.32, 34) },
  { set: 'desk', light: 'clayDark', moonDir: [0.3, 0.9, 0.6], shadowSize: 2, dur: 2.0, vo: '[INSERT] Yamal\'s notebook: the same little stars over every i.', sfx: [{ type: 'chime', at: 0.2 }],
    cam: { noDof: true, from: { pos: [0.05, 1.55, 0.35], look: [0, 0.9, 0.0], fov: 38 }, to: { pos: [0.0, 1.35, 0.2], look: [-0.06, 0.9, -0.02], fov: 38 }, sway: 0.15 } },
  { ...GYM, dur: 4.0, vo: 'YAMAL: "Yesterday. As a joke. I threw it in the bin."  (background: Jude starts zipping his bag)',
    update(W, t, u) { kid(W, Y(W), [0.05, 0, 1.5], 0.15, 'sheepish', t, { talk: [0.2, 3.4], pose: { shoulderR: [-0.6, 0, -0.5], elbowR: [-1.8, 0, 0], neck: [0.1, 0.15 * Math.sin(t * 2), 0] } }); kid(W, JU(W), [-3.6, 0, 1.0], 0.7, 'worried', t, { look: [0.6, 0], pose: { waist: [0.45, 0, 0], shoulderL: [-1.0, 0, 0], shoulderR: [-1.0, 0, 0], elbowR: [-0.3 - 0.3 * Math.sin(t * 6), 0, 0] } }); },
    cam: { from: { pos: [1.1, 1.62, 3.4], look: [-0.7, 1.4, 1.2], fov: 34 }, to: { pos: [1.0, 1.6, 3.2], look: [-0.7, 1.4, 1.2], fov: 34 }, sway: 0.2 } },
  // ---------------- 0:21–0:28 CAUGHT ----------------
  { ...GYM, dur: 1.4, vo: '[INSERT] A crumpled team sheet sticks out of Jude\'s bag.', cam: { noDof: true, from: { pos: [-3.6, 1.5, 2.0], look: [-4.2, 0.8, 0.65], fov: 36 }, to: { pos: [-3.7, 1.4, 1.8], look: [-4.2, 0.8, 0.65], fov: 36 }, sway: 0.15 } },
  { ...GYM, dur: 1.1, vo: 'YAMAL: "Jude."', update(W, t) { kid(W, Y(W), [0.05, 0, 1.5], -0.9, 'annoyed', t, { talk: [0.15, 0.6], look: [0.5, 0] }); }, cam: front([0.05, 0, 1.5], -0.9, EYE, 0.9, 0.8, 34) },
  { ...GYM, dur: 3.0, vo: 'Jude sidesteps away, eyes locked on them. MBAPPÉ: "Jude, you\'re walking into a wall."',
    update(W, t, u) { const x = -3.4 - u * 2.4; kid(W, JU(W), [x, 0, 1.2], 0.6, 'worried', t, { look: [0.8, 0], pose: { hipL: [0.35 * Math.sin(t * 7), 0, 0.2], hipR: [-0.35 * Math.sin(t * 7), 0, -0.2], shoulderR: [0, 0, -0.4] } }); kid(W, M(W), [0.9, 0, 1.6], -1.0, 'smirk', t, { talk: [0.6, 2.4] }); },
    cam: (t, u) => ({ from: { pos: [-3.4 - u * 2.4 + 1.6, 1.6, 3.6], look: [-3.4 - u * 2.4 - 0.4, 1.35, 1.0], fov: 38 }, sway: 0.25 }) },
  { ...GYM, dur: 1.6, vo: 'BONK — Jude hits the wall. Hold on his face.', sfx: [{ type: 'clunk', at: 0.2 }],
    update(W, t, u) { const hit = u > 0.15; const c = JU(W); W.put(c, [-5.9 + (hit ? 0.05 : 0), 0, 1.0], hit ? 0.35 : 0.6); c.setFace(hit ? 'dazed' : 'worried'); c.look(hit ? 0 : 0.8, 0); c.blink(0); c.talk(0); c.setPose({ neck: [0, 0, hit ? 0.15 + 0.05 * Math.sin(t * 20) * Math.max(0, 1 - u * 2) : 0] }); },
    cam: front([-5.9, 0, 1.0], 0.35, 1.72, 0.9, 0.85, 34) },
  // ---------------- 0:28–0:38 THE LASAGNE ----------------
  { ...GYM, dur: 2.4, vo: 'Jude hands over the real sheet. JUDE: "Read the bottom."', update(W, t, u) { kid(W, JU(W), [-0.6, 0, 1.2], 0.6, 'sheepish', t, { talk: [0.6, 1.6], pose: { shoulderR: [-1.4, 0.3, 0], elbowR: [-0.3, 0, 0] } }); W.hold(JU(W), W.props.realSheet, 'wristR', [0, -0.12, 0.2], [-PI / 2 + 0.3, 0, 0.3]); kid(W, Y(W), [0.55, 0, 1.75], -2.3, 'annoyed', t, { ph: 0.6 }); },
    cam: { from: { pos: [1.9, 1.7, 3.6], look: [0.0, 1.35, 1.3], fov: 38 }, to: { pos: [1.7, 1.65, 3.3], look: [0.0, 1.35, 1.3], fov: 38 }, sway: 0.2 } },
  { ...GYM, dur: 3.0, vo: '[INSERT] The rule at the bottom: LOSERS CLEAN THE CANTEEN FOR A WEEK. YAMAL: "Losers clean the canteen for a week?"',
    setup(W) { W.put(W.props.realSheet, [0.2, 1.45, 2.4], 0); W.props.realSheet.group.rotation.set(-0.08, 0, 0.04); },
    update(W, t) { kid(W, Y(W), [0.25, 0, 3.4], PI, 'shocked', t, { talk: [0.3, 2.6], pose: { shoulderL: [-1.4, 0, -0.35], elbowL: [-0.6, 0, 0], shoulderR: [-1.4, 0, 0.35], elbowR: [-0.6, 0, 0] } }); },
    cam: { noDof: true, from: { pos: [0.2, 1.48, 3.3], look: [0.2, 1.36, 2.4], fov: 34 }, to: { pos: [0.2, 1.36, 3.1], look: [0.2, 1.27, 2.4], fov: 34 }, sway: 0.2 } },
  { ...CAN, dur: 4.0, vo: 'Canteen: Vini pokes a lasagne stuck to the ceiling with a broom. VINI: "How was I supposed to know you take the foil off?"', sfx: [{ type: 'thuds', at: 0.4 }],
    update(W, t, u) { kid(W, V(W), [0.35, 0, -0.6], 0.15, 'worried', t, { talk: [1.2, 4.2], look: [0, 0.6], pose: { shoulderR: [-2.7, 0, 0.1], elbowR: [-0.3 + 0.25 * Math.sin(t * 6), 0, 0], shoulderL: [-2.4, 0, -0.2], elbowL: [-0.5, 0, 0], neck: [-0.35, 0, 0] } }); W.hold(V(W), W.props.broom, 'wristR', [0, -0.05, 0.05], [0.25, 0, 0.1]); W.lasagne.rotation.z = 0.04 * Math.sin(t * 6); },
    cam: { from: { pos: [1.6, 1.0, 2.6], look: [0.1, 2.1, -0.9], fov: 46 }, to: { pos: [1.4, 1.0, 2.2], look: [0.1, 2.2, -0.9], fov: 46 }, sway: 0.25 } },
  // ---------------- 0:38–0:47 JUDE'S PLAN ----------------
  { ...GYM, dur: 4.5, vo: 'JUDE: "I figured you\'d both refuse to play. No match, no loser, no cleaning."  (behind him, Yamal quietly writes on the posted sheet — pen moving, text hidden)',
    update(W, t) { kid(W, JU(W), [-0.9, 0, 2.2], 0.45, 'smile', t, { talk: [0.2, 4.6], pose: { shoulderL: [-0.6, 0, 0.4 + 0.15 * Math.sin(t * 3)], elbowL: [-1.2, 0, 0], shoulderR: [-0.5, 0, -0.4], elbowR: [-1.1, 0, 0] } }); kid(W, Y(W), [0.48, 0, 0.55], PI, 'smirk', t, { pose: { shoulderR: [-2.0, 0, 0.25], elbowR: [-0.5, 0, 0], wristR: [0.15 * Math.sin(t * 11), 0, 0.15 * Math.sin(t * 7)] } }); W.hold(Y(W), W.props.pen, 'wristR', [0, -0.1, 0.06], [0.6, 0, 0]); },
    cam: { from: { pos: [-2.4, 1.85, 5.4], look: [-0.15, 1.45, 1.2], fov: 42 }, to: { pos: [-2.3, 1.82, 5.1], look: [-0.15, 1.45, 1.2], fov: 42 }, sway: 0.2 } },
  { ...GYM, dur: 2.0, vo: 'YAMAL (turning back, pen hidden): "That\'s actually a good plan."', update(W, t) { kid(W, Y(W), [0.45, 0, 0.75], 0.5, 'smirk', t, { talk: [0.15, 1.5], pose: { shoulderR: [0.3, 0, 0.1] } }); }, cam: front([0.45, 0, 0.75], 0.5, EYE, 1.0, 0.9, 34) },
  { ...GYM, dur: 2.0, vo: 'SFX: the school bell rings.', sfx: [{ type: 'alarm', at: 0.1 }], update(W, t) { W.gymBell.rotation.z = 0.12 * Math.sin(t * 60); },
    cam: { noDof: true, from: { pos: [1.7, 2.75, 1.2], look: [1.7, 2.88, 0.1], fov: 40 }, to: { pos: [1.7, 2.77, 1.0], look: [1.7, 2.88, 0.1], fov: 40 }, sway: 0.6 } },
  // ---------------- 0:47–0:57 THE TWIST ----------------
  { ...GYM, dur: 3.0, vo: 'The coach reads the sheet. COACH: "Yamal for Madrid. Mbappé for Barça."', setup(W) { W.setPostedSheet('twist'); },
    update(W, t) { kid(W, CO(W), [0.55, 0, 0.95], PI + 0.1, 'stern', t, { talk: [0.3, 2.8], pose: { neck: [0.1, 0, 0] } }); kid(W, Y(W), [-0.8, 0, 1.8], PI - 0.4, 'smirk', t, { ph: 0.4 }); kid(W, M(W), [1.9, 0, 1.9], PI + 0.4, 'neutral', t, { ph: 1.2 }); kid(W, JU(W), [-0.1, 0, 2.3], PI, 'smile', t, { ph: 2.1 }); },
    cam: { from: { pos: [2.6, 1.9, 3.8], look: [0.3, 1.45, 0.6], fov: 40 }, to: { pos: [2.4, 1.85, 3.5], look: [0.3, 1.45, 0.6], fov: 40 }, sway: 0.2 } },
  { ...GYM, dur: 1.5, vo: '[INSERT] Handwritten "BELLINGHAM" under REAL MADRID — tiny star over the i.', setup(W) { W.setPostedSheet('twist'); }, sfx: [{ type: 'pop', at: 0.1 }], cam: sheetCam(SP(250, 790), SP(250, 790), 0.75, 0.62, 34) },
  { ...GYM, dur: 1.5, vo: '[INSERT] ...and "BELLINGHAM" under BARÇA — same star. COACH: "Jude, you\'re on both teams."', setup(W) { W.setPostedSheet('twist'); }, sfx: [{ type: 'pop', at: 0.1 }], cam: sheetCam(SP(740, 790), SP(740, 790), 0.75, 0.62, 34) },
  { ...GYM, dur: 2.0, vo: 'JUDE: "So I lose either way?"', update(W, t) { kid(W, JU(W), [-0.1, 0, 2.3], 0, 'shocked', t, { talk: [0.2, 1.5] }); }, cam: front([-0.1, 0, 2.3], 0, 1.72, 0.95, 0.85, 34) },
  { ...GYM, dur: 2.0, vo: 'YAMAL: "Good plan, right?"', update(W, t) { kid(W, Y(W), [-0.8, 0, 1.8], 0.6, 'smirk', t, { talk: [0.15, 1.1], pose: { shoulderR: [-1.4, 0, 0.6], elbowR: [-1.5, 0, 0] } }); }, cam: front([-0.8, 0, 1.8], 0.6, EYE, 0.95, 0.85, 34) },
  // ---------------- 0:57–1:05 THE PAYOFF ----------------
  { ...CAN, dur: 2.6, vo: 'HARD CUT — Jude in rubber gloves on a chair under the lasagne; Vini already backing out.  |  ON-SCREEN: AFTER THE MATCH', sfx: [{ type: 'pop', at: 0.05 }],
    update(W, t, u) { const c = JU(W); c.setGloves(true); kid(W, c, [0, 0.5, -1], 0, 'annoyed', t, { look: [0, 0.8], pose: { neck: [-0.45, 0, 0], shoulderL: [-2.2, 0, -0.3], shoulderR: [-2.2, 0, 0.3] } }); kid(W, V(W), [1.3 + u * 0.9, 0, 0.6], -PI / 2 + 0.4, 'worried', t, { pose: { hipL: [0.4 * Math.sin(t * 8), 0, 0], hipR: [-0.4 * Math.sin(t * 8), 0, 0] } }); },
    hud: [TXT('AFTER THE MATCH', '#ffb020', 330, 92)], cam: { from: { pos: [1.4, 1.8, 5.0], look: [1.1, 1.35, -0.3], fov: 58 }, to: { pos: [1.3, 1.8, 4.7], look: [1.1, 1.4, -0.3], fov: 58 }, sway: 0.2 } },
  { ...CAN, dur: 2.4, vo: 'JUDE (looking up): "Vini, is this thing even stuck that—"', update(W, t, u) { const c = JU(W); c.setGloves(true); kid(W, c, [0, 0.5, -1], 0, 'annoyed', t, { talk: [0.15, 2.4], look: [0, 0.9], pose: { neck: [-0.5, 0, 0], shoulderR: [-2.6, 0, 0.2], elbowR: [-0.3, 0, 0] } }); W.lasagne.rotation.z = u > 0.7 ? 0.05 * Math.sin(t * 30) : 0; },
    cam: { from: { pos: [0.5, 1.45, 0.7], look: [0, 2.4, -1], fov: 46 }, to: { pos: [0.45, 1.45, 0.55], look: [0, 2.45, -1], fov: 46 }, sway: 0.2 } },
  { ...CAN, dur: 1.4, vo: 'SPLAT — the whole lasagne drops onto Jude\'s head.', sfx: [{ type: 'splash', at: 0.32 }],
    update(W, t, u) { const c = JU(W); c.setGloves(true); kid(W, c, [0, 0.5, -1], 0, u < 0.25 ? 'shocked' : 'dazed', t, { look: [0, 0.9], pose: { neck: [-0.3, 0, 0] } }); const k = clamp01(u / 0.25); const topY = 0.5 + c.height + 0.06; W.lasagne.position.set(0, 2.98 - (2.98 - topY) * k * k, -1); W.lasagne.rotation.set(0.5 * k, 0, 0.2 * k); W.splat.visible = u > 0.25; W.splat.position.set(0, topY - 0.05, -1); },
    cam: { from: { pos: [0, 1.75, 1.6], look: [0, 1.9, -1], fov: 42 }, to: { pos: [0, 1.75, 1.6], look: [0, 1.9, -1], fov: 42 }, sway: 1.2 } },
  { set: 'endcard', light: 'clayDark', dur: 2.6, vo: 'CUT TO BLACK on the splat.  |  END CARD: LALIGA HIGH', update(W, t, u) { W.crest3.scale.setScalar(0.8 + 0.2 * ease(clamp01(u * 3))); W.grade.uniforms.dark.value = u < 0.25 ? 1 : 0; },
    hud: [(t, u) => (u > 0.25 ? TXT('LALIGA HIGH', '#ffb020', 1250, 110) : null)], cam: { noDof: true, from: { pos: [0, 1.6, 4.2], look: [0, 1.5, 0], fov: 40 }, to: { pos: [0, 1.6, 3.9], look: [0, 1.5, 0], fov: 40 }, sway: 0 } },
];

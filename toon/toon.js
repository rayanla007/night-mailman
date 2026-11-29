// 2D "night rules" cartoon renderer: flat-shaded vector characters drawn with Canvas 2D,
// window-blind light, HUD (clock / night counter / countdown), rule cards, inset panels, captions.
export const W = 1080, H = 1920;
export const C = {
  floor: '#13324a', floorLine: '#0d2638', sheet: '#1f7a7c', sheetDark: '#155c60', blanket: '#e3b23c', blanketDark: '#b9862a',
  pillow: '#dfe8f2', pillowDark: '#aebdd0', skin: '#f1c09a', skinDark: '#d39a72', hair: '#3b2416', hairLight: '#5a3a24',
  ink: '#10131c', blind: 'rgba(255, 214, 120, 0.30)', night: '#0a1424',
  fig: '#a9b4cf', figDark: '#7d88a6', coat: '#262a3d', coatDark: '#1a1d2b', gold: '#ffcf3a', red: '#ff4d4d',
};
const TAU = Math.PI * 2;
export const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;

function rr(x, c, y, w, h, r) { x.beginPath(); x.roundRect(c, y, w, h, r); }
function blob(x, pts) { // smooth closed shape through points
  x.beginPath(); const n = pts.length;
  for (let i = 0; i < n; i++) { const p0 = pts[i], p1 = pts[(i + 1) % n]; const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2; if (i === 0) x.moveTo(mx, my); else x.quadraticCurveTo(p0[0], p0[1], mx, my); }
  const p0 = pts[0], p1 = pts[1]; x.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); x.closePath();
}
function fillStroke(x, fill, lw = 6, stroke = C.ink) { x.fillStyle = fill; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = stroke; x.lineJoin = 'round'; x.stroke(); } }
function shade(x, draw, color, alpha = 0.35) { x.save(); x.clip(); x.globalAlpha = alpha; x.fillStyle = color; draw(); x.restore(); }

// ---------------- room + bed (top-down) ----------------
export function drawRoom(x) {
  x.fillStyle = C.floor; x.fillRect(-400, -400, W + 800, H + 800);
  x.strokeStyle = C.floorLine; x.lineWidth = 5;
  for (let i = -400; i < W + 400; i += 120) { x.beginPath(); x.moveTo(i, -400); x.lineTo(i, H + 400); x.stroke(); }
  for (let j = -400, k = 0; j < H + 400; j += 360, k++) for (let i = -400; i < W + 400; i += 120) { x.beginPath(); x.moveTo(i, j + (i / 120 % 2) * 180); x.lineTo(i + 120, j + (i / 120 % 2) * 180); x.stroke(); }
  // rug
  rr(x, 90, 1500, 560, 300, 40); fillStroke(x, '#3d2f5c', 6);
  rr(x, 120, 1528, 500, 244, 30); x.strokeStyle = '#6a5794'; x.lineWidth = 6; x.stroke();
  // nightstand with clock
  rr(x, 70, 330, 220, 200, 22); fillStroke(x, '#5a3d2a', 6);
  rr(x, 110, 370, 140, 70, 14); fillStroke(x, '#1a1d26', 5);
  x.fillStyle = C.red; x.font = '900 46px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('3:17', 180, 407);
}
export function drawBed(x, { blanketY = 860, lump = 0 } = {}) {
  // frame + headboard
  rr(x, 300, 250, 560, 1280, 40); fillStroke(x, '#4a3322', 7);
  rr(x, 285, 230, 590, 120, 36); fillStroke(x, '#5e412c', 7);
  // sheet
  rr(x, 325, 330, 510, 1170, 34); fillStroke(x, C.sheet, 5);
  // pillow
  blob(x, [[380, 380], [580, 360], [780, 380], [790, 470], [580, 500], [370, 470]]); fillStroke(x, C.pillow, 6);
  shade(x, () => x.fillRect(360, 440, 440, 70), C.pillowDark, 0.6);
}
export function drawBlanket(x, y0 = 860, t = 0, breathe = 1) {
  const b = Math.sin(t * 1.6) * 6 * breathe;
  x.beginPath(); x.moveTo(318, y0 + 10); x.quadraticCurveTo(580, y0 - 30 - b, 842, y0 + 10); x.lineTo(842, 1495); x.quadraticCurveTo(580, 1520, 318, 1495); x.closePath();
  fillStroke(x, C.blanket, 7);
  x.save(); x.clip();
  // quilt squares
  x.strokeStyle = C.blanketDark; x.lineWidth = 5; for (let yy = y0 + 90; yy < 1500; yy += 150) { x.beginPath(); x.moveTo(318, yy); x.lineTo(842, yy); x.stroke(); } for (const xx of [448, 580, 712]) { x.beginPath(); x.moveTo(xx, y0); x.lineTo(xx, 1500); x.stroke(); }
  // folds / body shape
  x.globalAlpha = 0.25; x.fillStyle = C.blanketDark; x.beginPath(); x.ellipse(580, 1150 + b * 0.3, 150, 330, 0, 0, TAU); x.fill();
  x.restore();
  // turned-down top edge
  x.beginPath(); x.moveTo(318, y0 + 10); x.quadraticCurveTo(580, y0 - 30 - b, 842, y0 + 10); x.lineTo(842, y0 + 70); x.quadraticCurveTo(580, y0 + 35 - b, 318, y0 + 70); x.closePath(); fillStroke(x, '#f2f2ea', 6);
}

// ---------------- Ryan (asleep, face up) ----------------
export function drawSleeper(x, { cx = 580, cy = 560, s = 1, eyes = 'closed', t = 0, look = 0 } = {}) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  // shoulders/hoodie peeking above blanket
  blob(x, [[-150, 230], [-120, 150], [0, 130], [120, 150], [150, 230], [0, 260]]); fillStroke(x, '#8a5cff', 6);
  x.strokeStyle = '#f2f2f2'; x.lineWidth = 5; for (const sx of [-24, 24]) { x.beginPath(); x.moveTo(sx, 150); x.lineTo(sx * 1.1, 215); x.stroke(); }
  // neck
  rr(x, -36, 90, 72, 60, 20); fillStroke(x, C.skinDark, 5);
  // hair back layer
  blob(x, [[-130, -40], [-120, -130], [-40, -175], [60, -170], [130, -110], [140, -20], [100, 20], [-100, 20]]); fillStroke(x, C.hair, 6);
  // face
  blob(x, [[-105, -60], [-80, -115], [0, -128], [80, -115], [105, -60], [100, 40], [55, 100], [0, 112], [-55, 100], [-100, 40]]); fillStroke(x, C.skin, 6);
  shade(x, () => { x.beginPath(); x.ellipse(70, 30, 70, 90, 0, 0, TAU); x.fill(); }, C.skinDark, 0.35);
  // ears
  for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(sx * 108, -5, 18, 28, 0, 0, TAU); fillStroke(x, C.skin, 5); }
  // messy fringe clumps
  x.fillStyle = C.hair; x.strokeStyle = C.ink; x.lineWidth = 6;
  for (const [px, py, r, a] of [[-70, -95, 50, -0.6], [-20, -112, 52, -0.2], [35, -110, 50, 0.3], [80, -88, 44, 0.8], [-100, -55, 34, -1.1]]) { x.beginPath(); x.ellipse(px, py, r, r * 0.62, a, 0, TAU); x.fill(); x.stroke(); }
  x.fillStyle = C.hairLight; for (const [px, py] of [[-30, -125], [30, -122]]) { x.beginPath(); x.ellipse(px, py, 18, 8, 0.2, 0, TAU); x.fill(); }
  // brows
  x.strokeStyle = C.hair; x.lineWidth = 8; x.lineCap = 'round';
  for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(sx * 28, -30); x.quadraticCurveTo(sx * 48, eyes === 'open' ? -48 : -38, sx * 68, -34); x.stroke(); }
  // eyes
  x.strokeStyle = C.ink; x.lineWidth = 6;
  for (const sx of [-1, 1]) {
    if (eyes === 'closed') { x.beginPath(); x.arc(sx * 47, -8, 20, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(sx * 47 + (k - 1) * 12, 10); x.lineTo(sx * 47 + (k - 1) * 15, 18); x.stroke(); } }
    else if (eyes === 'squeeze') { x.beginPath(); x.moveTo(sx * 30, -10); x.lineTo(sx * 64, -2); x.moveTo(sx * 30, -10); x.lineTo(sx * 62, -18); x.stroke(); }
    else { x.beginPath(); x.ellipse(sx * 47, -6, 22, 26, 0, 0, TAU); fillStroke(x, '#ffffff', 5); x.beginPath(); x.arc(sx * 47 + look * 8, -2, 10, 0, TAU); x.fillStyle = C.ink; x.fill(); }
  }
  // freckles, nose, mouth
  x.fillStyle = 'rgba(160, 90, 60, 0.6)'; for (const [px, py] of [[-60, 28], [-45, 36], [-70, 40], [60, 28], [45, 36], [70, 40]]) { x.beginPath(); x.arc(px, py, 4, 0, TAU); x.fill(); }
  x.strokeStyle = C.skinDark; x.lineWidth = 5; x.beginPath(); x.moveTo(-4, 10); x.quadraticCurveTo(8, 34, -6, 38); x.stroke();
  x.strokeStyle = C.ink; x.lineWidth = 6; x.beginPath(); if (eyes === 'squeeze') { x.moveTo(-22, 66); x.lineTo(22, 66); } else x.ellipse(0, 64, 12, 8 + Math.sin(t * 1.6) * 2, 0, 0, TAU); x.stroke();
  x.restore();
}

// ---------------- the Visitor (tall, thin, too-wide smile) ----------------
// drawn upright in screen space; lean tilts the upper body toward the bed
export function drawVisitor(x, { cx = 930, cy = 1000, s = 1, lean = 0, t = 0, pupil = 0, smile = 1, blink = 0 } = {}) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  const sway = Math.sin(t * 0.9) * 4;
  // legs
  for (const sx of [-1, 1]) { rr(x, sx * 30 - 22, 260, 44, 380, 20); fillStroke(x, C.coatDark, 6); }
  x.rotate(-lean * 0.35); // upper body pivots at the hips
  // long coat
  blob(x, [[-95, -330], [95, -330], [120, -100], [130, 280], [0, 300], [-130, 280], [-120, -100]]); fillStroke(x, C.coat, 7);
  shade(x, () => x.fillRect(20, -340, 140, 660), '#000000', 0.25);
  x.strokeStyle = '#3c4260'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -320); x.lineTo(0, 290); x.stroke();
  for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(-16, -220 + k * 110, 9, 0, TAU); x.fillStyle = '#8f96b4'; x.fill(); }
  // arms: hang long, fingers past the knees
  for (const sx of [-1, 1]) {
    x.save(); x.translate(sx * 98, -300); x.rotate(sx * 0.08 + Math.sin(t * 0.7 + sx) * 0.02);
    rr(x, -26, 0, 52, 560, 24); fillStroke(x, C.coat, 6);
    x.translate(0, 560);
    for (let f = 0; f < 4; f++) { x.save(); x.translate((f - 1.5) * 12, 0); x.rotate((f - 1.5) * 0.07); rr(x, -6, 0, 12, 110 - Math.abs(f - 1.5) * 14, 6); fillStroke(x, C.fig, 4); x.restore(); }
    x.restore();
  }
  // neck
  rr(x, -22, -420, 44, 110, 18); fillStroke(x, C.figDark, 5);
  // head
  x.translate(0, -520 + sway); x.rotate(-lean * 0.25);
  // stringy hair (back)
  x.strokeStyle = '#1b1e2c'; x.lineWidth = 9; x.lineCap = 'round';
  for (let k = 0; k < 15; k++) { const a = -Math.PI * 0.95 + k * (Math.PI * 0.9 / 14); x.beginPath(); x.moveTo(Math.cos(a) * 95, Math.sin(a) * 110); x.quadraticCurveTo(Math.cos(a) * 160, Math.sin(a) * 110 + 60, Math.cos(a) * 150 + Math.sin(t + k) * 6, Math.sin(a) * 60 + 170); x.stroke(); }
  blob(x, [[-100, -40], [-80, -115], [0, -135], [80, -115], [100, -40], [92, 60], [50, 125], [0, 138], [-50, 125], [-92, 60]]); fillStroke(x, C.fig, 7);
  shade(x, () => { x.beginPath(); x.ellipse(60, 40, 80, 110, 0, 0, TAU); x.fill(); }, C.figDark, 0.45);
  // eyes: huge, white, tiny pupils
  for (const sx of [-1, 1]) {
    x.beginPath(); x.ellipse(sx * 44, -18, 38, 42 * (1 - blink), 0, 0, TAU); fillStroke(x, '#f4f6ff', 6);
    if (blink < 0.6) { x.beginPath(); x.arc(sx * 44 + pupil * 14, -14, 8, 0, TAU); x.fillStyle = C.ink; x.fill(); }
    x.strokeStyle = 'rgba(16,19,28,0.5)'; x.lineWidth = 4; x.beginPath(); x.arc(sx * 44, -18, 50, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke();
  }
  // grin
  const gw = 70 + smile * 20;
  x.beginPath(); x.moveTo(-gw, 48); x.quadraticCurveTo(0, 48 + 70 * smile, gw, 48); x.quadraticCurveTo(0, 48 + 30 * smile, -gw, 48); x.closePath(); fillStroke(x, '#2a0f18', 5);
  x.save(); x.clip(); x.fillStyle = '#f4f0e0'; for (let k = -6; k <= 6; k++) { rr(x, k * 11 - 5, 46, 10, 22, 3); x.fill(); } x.restore();
  x.beginPath(); x.moveTo(-gw, 48); x.quadraticCurveTo(0, 48 + 70 * smile, gw, 48); x.lineWidth = 6; x.strokeStyle = C.ink; x.stroke();
  x.restore();
}

// ---------------- light + grade ----------------
export function blinds(x, t, { alpha = 1, angle = -0.5, gap = 250, band = 120, offset = 0, dark = 0.5 } = {}) {
  x.save(); x.globalAlpha = alpha;
  x.fillStyle = `rgba(4, 10, 26, ${dark})`; x.fillRect(0, 0, W, H);
  x.translate(W / 2, H / 2); x.rotate(angle);
  const o = (offset + t * 3) % gap;
  x.globalCompositeOperation = 'screen';
  for (let y = -1700 + o; y < 1700; y += gap) {
    const g = x.createLinearGradient(0, y, 0, y + band);
    g.addColorStop(0, 'rgba(255, 200, 110, 0)'); g.addColorStop(0.25, 'rgba(255, 200, 110, 0.30)'); g.addColorStop(0.75, 'rgba(255, 200, 110, 0.30)'); g.addColorStop(1, 'rgba(255, 200, 110, 0)');
    x.fillStyle = g; x.fillRect(-1700, y, 3400, band);
  }
  x.restore();
}
export function vignette(x, k = 0.7) {
  const g = x.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}
export function grain(x, t, a = 0.05) {
  x.save(); x.globalAlpha = a; for (let i = 0; i < 900; i++) { const r = Math.sin(i * 12.9898 + Math.floor(t * 24) * 78.233) * 43758.5453; const f = r - Math.floor(r); x.fillStyle = f > 0.5 ? '#ffffff' : '#000000'; x.fillRect((f * 9973) % W, (f * 7919 * 3) % H, 2, 2); } x.restore();
}

// ---------------- HUD ----------------
export function hud(x, t, { time = '3:17', night = 1, nights = 9, leaves = '5:00', countdown = 6179, blinkDot = true } = {}) {
  x.save();
  // clock panel (top-left)
  rr(x, 40, 120, 300, 130, 18); x.fillStyle = 'rgba(8, 12, 22, 0.78)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 3; x.stroke();
  if (!blinkDot || Math.floor(t * 2) % 2 === 0) { x.beginPath(); x.arc(76, 168, 10, 0, TAU); x.fillStyle = C.red; x.fill(); }
  x.fillStyle = '#ffffff'; x.font = '900 58px Montserrat'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(time, 98, 170); const tw = x.measureText(time).width;
  x.font = '900 24px Montserrat'; x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillText('AM', 98 + tw + 8, 158);
  x.font = '800 22px Montserrat'; x.fillStyle = 'rgba(255,255,255,0.65)'; x.fillText('NIGHT ' + night, 66, 222);
  for (let i = 0; i < nights; i++) { x.fillStyle = i < night ? C.gold : 'rgba(255,255,255,0.18)'; x.fillRect(190 + i * 15, 214, 10, 16); }
  // countdown (top-right)
  const cd = Math.max(0, Math.floor(countdown - t)); const hh = Math.floor(cd / 3600), mm = Math.floor(cd / 60) % 60, ss = cd % 60;
  rr(x, W - 340, 120, 300, 130, 18); x.fillStyle = 'rgba(8, 12, 22, 0.78)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.18)'; x.stroke();
  x.textAlign = 'center'; x.font = '800 22px Montserrat'; x.fillStyle = 'rgba(255,255,255,0.65)'; x.fillText(`HE LEAVES AT ${leaves}`, W - 190, 158);
  x.font = '900 52px Montserrat'; x.fillStyle = '#ffffff'; x.fillText(`${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, W - 190, 208);
  x.restore();
}

// ---------------- rule card ----------------
export function ruleCard(x, u, n, text, sub = '') {
  x.save();
  x.fillStyle = `rgba(4, 6, 12, ${0.92 * clamp01(u * 6)})`; x.fillRect(0, 0, W, H);
  const k = ease(clamp01(u * 3)), sc = 0.85 + 0.15 * k;
  x.translate(W / 2, H * 0.47); x.scale(sc, sc); x.globalAlpha = k;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 92px Montserrat'; const label = `RULE ${n}`; const lw = x.measureText(label).width;
  x.fillStyle = C.red; x.beginPath(); x.arc(-lw / 2 - 34, -70, 13, 0, TAU); x.fill();
  x.fillStyle = C.gold; x.shadowColor = 'rgba(255, 200, 60, 0.55)'; x.shadowBlur = 30; x.fillText(label, 0, -70); x.shadowBlur = 0;
  x.font = 'italic 900 74px Montserrat'; x.fillStyle = '#ffffff';
  const words = text.split(' '); let line = '', lines = []; for (const w of words) { const tl = line ? line + ' ' + w : w; if (x.measureText(tl).width > 900) { lines.push(line); line = w; } else line = tl; } lines.push(line);
  lines.forEach((l, i) => x.fillText(l, 0, 40 + i * 86));
  if (sub) { x.font = '800 34px Montserrat'; x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillText(sub, 0, 70 + lines.length * 86); }
  x.restore();
}

// ---------------- inset panel (meter) ----------------
export function meterPanel(x, t, { label = 'SLEEP SOUND', value = 0.5, state = 'ASLEEP', y = 1430, pop = 1 } = {}) {
  x.save(); x.translate(W / 2, y); x.scale(pop, pop);
  rr(x, -330, -70, 660, 140, 20); x.fillStyle = 'rgba(8, 12, 22, 0.82)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.2)'; x.lineWidth = 3; x.stroke();
  x.font = '800 24px Montserrat'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillText(label, -300, -34);
  x.textAlign = 'right'; x.fillStyle = state === 'ASLEEP' ? '#8fe3a8' : C.red; x.fillText(state, 300, -34);
  rr(x, -300, 6, 600, 34, 17); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fill();
  const g = x.createLinearGradient(-300, 0, 300, 0); g.addColorStop(0, C.red); g.addColorStop(0.35, '#8fe3a8'); g.addColorStop(0.65, '#8fe3a8'); g.addColorStop(1, C.red);
  rr(x, -300, 6, 600, 34, 17); x.globalAlpha = 0.5; x.fillStyle = g; x.fill(); x.globalAlpha = 1;
  x.fillStyle = '#ffffff'; rr(x, -300 + 600 * value - 6, -2, 12, 50, 6); x.fill();
  x.restore();
}

// ---------------- captions ----------------
// words: [{w:'NIGHT', c:'gold'|'red'|null}], pop: 0..1
export function caption(x, words, pop = 1, y = H * 0.6) {
  x.save(); x.textAlign = 'left'; x.textBaseline = 'middle';
  const size = 84; x.font = `italic 900 ${size}px Montserrat`;
  const sp = size * 0.28; const ws = words.map(o => x.measureText(o.w).width); const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const sc = 0.8 + 0.2 * ease(clamp01(pop)); x.translate(W / 2, y); x.scale(sc, sc);
  let cx = -total / 2;
  words.forEach((o, i) => {
    x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.strokeText(o.w, cx, 0);
    x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 18; x.shadowOffsetY = 6;
    x.fillStyle = o.c === 'gold' ? C.gold : o.c === 'red' ? C.red : '#ffffff'; x.fillText(o.w, cx, 0); x.shadowBlur = 0; x.shadowOffsetY = 0;
    cx += ws[i] + sp;
  });
  x.restore();
}
// parse "EVERY NIGHT AT *3:17*" (*gold*, !red!)
export const words = s => s.split(' ').map(w => (w.startsWith('*') ? { w: w.replace(/\*/g, ''), c: 'gold' } : w.startsWith('!') ? { w: w.replace(/!/g, ''), c: 'red' } : { w, c: null }));

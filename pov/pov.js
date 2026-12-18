// POV "survival" style engine: flat toon shading + ink outlines + fisheye lens + 2D HUD overlay.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const W = 1080, H = 1920, RW = 720, RH = 1280;
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
export const easeOut = u => 1 - Math.pow(1 - clamp01(u), 3);
export const seg = (t, a, b) => clamp01((t - a) / (b - a));

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([168, 168, 168, 255, 222, 222, 222, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const MATS = {};
export const toon = (c, o = {}) => { const k = c + JSON.stringify(o); return MATS[k] || (MATS[k] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o })); };
export const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const inkMat = new THREE.ShaderMaterial({
  uniforms: { w: { value: 0.0085 }, col: { value: new THREE.Color('#15131a') } },
  vertexShader: `uniform float w; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * w * max(0.25, -mv.z); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }`, side: THREE.BackSide,
});
const inkCache = new WeakMap();
export function ink(mesh, w = 1) {
  let g = inkCache.get(mesh.geometry);
  if (!g) { g = mesh.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); inkCache.set(mesh.geometry, g); }
  const m = w === 1 ? inkMat : inkMat.clone(); if (w !== 1) m.uniforms.w.value = 0.0085 * w;
  const o = new THREE.Mesh(g, m); o.renderOrder = -1; mesh.add(o); return mesh;
}
export function add(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m);
  if (o.ink !== false) ink(m, o.ink || 1); return m;
}
export const rbox = (w, h, d, r = 0.04, s = 3) => { const g = new THREE.BoxGeometry(w, h, d, s, s, s); const p = g.attributes.position, v = new THREE.Vector3(); r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r; const c = new THREE.Vector3(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); const dl = v.clone().sub(c); if (dl.length() > 0) dl.setLength(r); p.setXYZ(i, c.x + dl.x, c.y + dl.y, c.z + dl.z); } g.computeVertexNormals(); return g; };
export const sph = (r, sx = 1, sy = 1, sz = 1, s = 20) => { const g = new THREE.SphereGeometry(r, s, Math.round(s * 0.7)); g.scale(sx, sy, sz); return g; };
export const cap = (r, len, s = 12) => new THREE.CapsuleGeometry(r, len, 4, s);
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.__c = c; t.__x = x; return t; }

// ---------- people ----------
// simple drawn-style person with joints; eyes = big whites + dot pupils
export function makePerson(o = {}) {
  const opt = Object.assign({ skin: '#e8b48c', hair: '#2a1d16', hairStyle: 'short', top: '#2b2d38', pants: '#22242e', shoes: '#15151a', scale: 1, kid: false, mustache: false }, o);
  const root = new THREE.Group(); const body = new THREE.Group(); body.scale.setScalar(opt.scale); root.add(body);
  const J = {}; const piv = (n, p, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); J[n] = g; return g; };
  const mS = toon(opt.skin), mT = toon(opt.top), mP = toon(opt.pants), mH = toon(opt.hair);
  const LEG = opt.kid ? 0.36 : 0.44;
  const hips = piv('hips', body, 0, LEG * 2 + 0.08);
  add(hips, sph(0.15, 1.1, 0.6, 0.75), mP);
  const waist = piv('waist', hips, 0, 0.04);
  const TOR = opt.kid ? 0.4 : 0.5;
  add(waist, cap(0.16, TOR - 0.2), mT, 0, TOR / 2, 0).scale.set(1.05, 1, 0.7);
  const neck = piv('neck', waist, 0, TOR);
  add(neck, cap(0.05, 0.05), mS, 0, 0.04, 0, { ink: false });
  const head = piv('head', neck, 0, 0.16);
  const HR = opt.kid ? 0.135 : 0.125;
  add(head, sph(HR, 0.95, 1.08, 1.0), mS);
  for (const sx of [-1, 1]) add(head, sph(0.028, 0.5, 1, 0.8), mS, sx * HR * 0.95, 0, 0);
  // hair
  if (opt.hairStyle !== 'bald') { const hcap = add(head, new THREE.SphereGeometry(HR * 1.04, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), mH, 0, 0.0, -0.008); hcap.rotation.x = -0.35; hcap.scale.set(0.97, 1.06, 1.0);
    if (opt.hairStyle === 'bun') add(head, sph(0.06), mH, 0, HR * 0.9, -HR * 0.6);
    if (opt.hairStyle === 'long') add(head, cap(HR * 0.9, 0.12), mH, 0, -0.06, -0.06).scale.set(1.05, 1, 0.6); }
  // face
  const eyes = [], pupils = [];
  for (const sx of [-1, 1]) {
    const e = add(head, sph(HR * 0.27, 0.85, 1.05, 0.5), flat('#ffffff'), sx * HR * 0.36, HR * 0.12, HR * 0.86, { ink: 0.7 });
    const p = add(e, sph(HR * 0.12, 1, 1, 0.5), flat('#111015'), 0, -HR * 0.02, HR * 0.1, { ink: false });
    eyes.push(e); pupils.push(p);
  }
  const brows = [-1, 1].map(sx => { const b = add(head, rbox(HR * 0.42, HR * 0.07, 0.01, 0.004, 1), flat('#2a1d16'), sx * HR * 0.37, HR * 0.47, HR * 0.84, { ink: false }); return b; });
  const mouth = add(head, sph(HR * 0.2, 1.3, 0.5, 0.25), flat('#5a1a1e'), 0, -HR * 0.48, HR * 0.86, { ink: 0.6 });
  if (opt.mustache) add(head, rbox(HR * 0.7, HR * 0.17, 0.03, 0.02, 2), flat('#4a2e1e'), 0, -HR * 0.3, HR * 0.92, { ink: false });
  const nose = add(head, sph(HR * 0.1, 1, 1, 0.8), mS, 0, -HR * 0.12, HR * 0.98, { ink: 0.5 });
  // arms
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const sh = piv('shoulder' + n, waist, sx * 0.2, TOR - 0.05);
    add(sh, cap(0.055, 0.2), mT, 0, -0.13, 0);
    const el = piv('elbow' + n, sh, 0, -0.27);
    add(el, cap(0.05, 0.18), mT, 0, -0.11, 0);
    const wr = piv('wrist' + n, el, 0, -0.25);
    add(wr, sph(0.055, 0.9, 1.1, 0.7), mS, 0, -0.04, 0);
  }
  for (const [sx, n] of [[1, 'L'], [-1, 'R']]) {
    const hp = piv('hip' + n, hips, sx * 0.09, -0.02);
    add(hp, cap(0.075, LEG - 0.12), mP, 0, -LEG / 2, 0);
    const kn = piv('knee' + n, hp, 0, -LEG);
    add(kn, cap(0.065, LEG - 0.12), mP, 0, -LEG / 2, 0);
    const an = piv('ankle' + n, kn, 0, -LEG);
    add(an, sph(0.07, 0.9, 0.55, 1.5), toon(opt.shoes), 0, -0.03, 0.05);
  }
  let state = { face: 'neutral', look: [0, 0], open: 0, asleep: false };
  const FACE = { neutral: [0, 0, 0.25], scared: [0.035, 0.25, 0.7], angry: [-0.02, -0.35, 0.45], shout: [0.01, -0.3, 1], happy: [0.02, 0, 0.5], shocked: [0.04, 0.2, 1] };
  function apply() {
    const f = FACE[state.face] || FACE.neutral;
    eyes.forEach(e => { e.scale.y = state.asleep ? 0.12 : (state.face === 'scared' || state.face === 'shocked' ? 1.18 : 1); });
    if (state.asleep) eyes.forEach(e => (e.material = sleepM)); else eyes.forEach(e => (e.material = whiteM));
    pupils.forEach(p => { p.visible = !state.asleep; p.position.x = state.look[0] * HR * 0.1; p.position.y = -HR * 0.02 + state.look[1] * HR * 0.1; p.scale.setScalar(state.face === 'scared' || state.face === 'shocked' ? 0.75 : 1); });
    brows.forEach((b, i) => { const sx = i ? 1 : -1; b.position.y = HR * 0.47 + f[0] * HR * 2; b.rotation.z = -sx * f[1]; });
    const o = Math.max(state.open, state.asleep ? 0.1 : 0);
    mouth.scale.set(state.face === 'happy' ? 1.3 : 1, 0.25 + (state.asleep ? 0.1 : Math.max(o, f[2] * 0.6)) * 1.6, 1);
  }
  const whiteM = flat('#ffffff'), sleepM = flat('#111015');
  apply();
  return {
    group: root, J, body, head,
    face(n) { state.face = n; apply(); }, look(x, y) { state.look = [x, y]; apply(); }, talk(k) { state.open = k; apply(); }, sleep(b) { state.asleep = b; apply(); },
    pose(p = {}) { for (const [k, g] of Object.entries(J)) g.rotation.set(0, 0, 0); hips.position.y = LEG * 2 + 0.08 + (p.hipsY || 0); for (const [k, v] of Object.entries(p)) if (J[k] && Array.isArray(v)) J[k].rotation.set(...v); },
    sit() { this.pose({ hipsY: -LEG + 0.06, hipL: [-1.5, 0, 0.05], hipR: [-1.5, 0, -0.05], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0], shoulderL: [-0.3, 0, 0.1], shoulderR: [-0.3, 0, -0.1], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0] }); },
    walk(t, sp = 7) { const s = Math.sin(t * sp); this.pose({ hipL: [s * 0.45, 0, 0], hipR: [-s * 0.45, 0, 0], kneeL: [Math.max(0, -s) * 0.7, 0, 0], kneeR: [Math.max(0, s) * 0.7, 0, 0], shoulderL: [-s * 0.4, 0, 0.08], shoulderR: [s * 0.4, 0, -0.08], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], hipsY: Math.abs(Math.cos(t * sp)) * 0.025 }); },
  };
}
export const flap = (t, a, b) => (t >= a && t <= b ? 0.3 + 0.7 * Math.abs(Math.sin(t * 14)) * Math.abs(Math.sin(t * 4.3 + 1)) : 0);

// ---------- renderer with fisheye ----------
export function makeRenderer(opt = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(RW, RH, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const SW = Math.round(RW * 1.25), SH = Math.round(RH * 1.25);
  const rt = new THREE.WebGLRenderTarget(SW, SH, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  const rtN = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType }); rtN.depthTexture = new THREE.DepthTexture(SW, SH); rtN.depthTexture.type = THREE.FloatType;
  const normMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  const fish = new THREE.ShaderMaterial({
    uniforms: { tex: { value: rt.texture }, nrm: { value: rtN.texture }, dep: { value: rtN.depthTexture }, k: { value: 0.42 }, asp: { value: RW / RH }, px: { value: new THREE.Vector2(1 / SW, 1 / SH) },
      near: { value: 0.03 }, far: { value: 60 }, boil: { value: 0 }, inkCol: { value: new THREE.Color('#17131c') }, lineW: { value: 1.6 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tex, nrm, dep; uniform float k, asp, near, far, boil, lineW; uniform vec2 px; uniform vec3 inkCol; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
      vec3 N(vec2 u){ vec3 c = texture2D(nrm, u).xyz; return dot(c,c) < 0.001 ? vec3(0.0) : normalize(c * 2.0 - 1.0); }
      void main(){
        vec2 p = vUv - 0.5; p.x *= asp; float r2 = dot(p,p); float cr2 = 0.25 + 0.25*asp*asp; float s = 1.0/(1.0 + k*cr2);
        vec2 q = p * (1.0 + k*r2) * s; q.x /= asp; vec2 uv = q + 0.5;
        // hand wobble: lines boil every few frames
        vec2 wob = (vec2(vn(uv*9.0 + boil*7.13), vn(uv*9.0 + 31.0 + boil*3.71)) - 0.5) * 0.0028;
        vec2 eu = uv + wob;
        vec3 c = texture2D(tex, uv + wob*0.25).rgb;
        // edges from normals + depth
        vec2 o = px * lineW; float d0 = lin(texture2D(dep, eu).r); vec3 n0 = N(eu);
        float en = 0.0;
        for (int i = 0; i < 4; i++) { vec2 dd = i == 0 ? vec2(o.x,0) : i == 1 ? vec2(-o.x,0) : i == 2 ? vec2(0,o.y) : vec2(0,-o.y); en += 1.0 - dot(n0, N(eu+dd)); }
        float dl = lin(texture2D(dep, eu - vec2(o.x,0)).r), dr = lin(texture2D(dep, eu + vec2(o.x,0)).r), du = lin(texture2D(dep, eu + vec2(0,o.y)).r), dd2 = lin(texture2D(dep, eu - vec2(0,o.y)).r);
        float ed = (abs(dl + dr - 2.0*d0) + abs(du + dd2 - 2.0*d0)) / max(0.3, d0);
        float edge = max(smoothstep(0.35, 0.8, en), smoothstep(0.08, 0.16, ed));
        edge *= 0.75 + 0.25 * vn(uv*40.0 + boil);
        // paint texture on fills
        float pn = vn(uv*vec2(18.0, 32.0) + boil*0.3) * 0.6 + vn(uv*vec2(70.0,120.0)) * 0.4;
        c *= 0.93 + 0.12 * pn;
        c = mix(c, inkCol, clamp(edge, 0.0, 1.0));
        float v = smoothstep(0.95, 0.35, length(p*vec2(1.0,0.9))); gl_FragColor = vec4(c * mix(0.8, 1.0, v), 1.0); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fish); const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    renderer, fish,
    render(scene, camera, t = 0) {
      fish.uniforms.boil.value = Math.floor(t * 8); fish.uniforms.near.value = camera.near; fish.uniforms.far.value = camera.far;
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      const bg = scene.background; scene.background = null; scene.overrideMaterial = normMat;
      const hidden = []; scene.traverse(o => { if (o.isMesh && (o.material === inkMat || o.material.isShaderMaterial || o.userData.noEdge)) { if (o.visible) { hidden.push(o); o.visible = false; } } });
      renderer.setRenderTarget(rtN); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
      hidden.forEach(o => (o.visible = true)); scene.overrideMaterial = null; scene.background = bg;
      renderer.setRenderTarget(null); renderer.render(qs, qc); return renderer.domElement; },
  };
}

// ---------- 2D overlay ----------
export function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
let GRAIN = null;
export function grain(x) {
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = 540; GRAIN.height = 960; const g = GRAIN.getContext('2d'); const d = g.createImageData(540, 960); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } g.putImageData(d, 0, 0); }
  x.save(); x.globalCompositeOperation = 'overlay'; x.drawImage(GRAIN, 0, 0, W, H); x.restore();
}
export function partBadge(x, text = 'PART 1', sub) {
  x.save(); x.font = '900 42px Montserrat'; const w = x.measureText(text).width + 50;
  roundRect(x, W - 50 - w, 92, w, 64, 32); x.fillStyle = '#e3262f'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W - 50 - w / 2, 126);
  if (sub) { x.font = '900 30px Montserrat'; const w2 = x.measureText(sub).width + 30; roundRect(x, W - 50 - w2, 168, w2, 44, 6); x.fillStyle = '#111'; x.fill(); x.fillStyle = '#fff'; x.fillText(sub, W - 50 - w2 / 2, 191); }
  x.restore();
}
export function timerPill(x, secs, pop = 0) {
  const s = Math.max(0, Math.ceil(secs - 1e-6)); const txt = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  x.save(); const sc = 1 + pop * 0.12; x.translate(60, 126); x.scale(sc, sc);
  x.font = '900 46px Montserrat'; const w = x.measureText(txt).width + 110;
  roundRect(x, 0, -34, w, 68, 34); x.fillStyle = s <= 10 ? '#ff1e2a' : '#e3262f'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke();
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(42, 0, 17, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(42, 0); x.lineTo(42, -10); x.moveTo(42, 0); x.lineTo(50, 4); x.stroke();
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, 72, 3); x.restore();
}
// POV card: lines = [[ [text, red?], ... ], ...]
export function povCard(x, lines, k = 1) {
  if (k <= 0) return; x.save(); x.globalAlpha = clamp01(k * 3); x.translate(40, 165); x.rotate(-0.012); const sc = 0.9 + 0.1 * easeOut(k * 2); x.scale(sc, sc);
  x.font = '900 50px Montserrat'; const lw = Math.max(...lines.map(l => l.reduce((a, [t]) => a + x.measureText(t).width, 0))) + 56;
  const h = lines.length * 62 + 44;
  x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(10, 52, lw, h);
  x.fillStyle = '#fff'; x.fillRect(0, 42, lw, h); x.lineWidth = 5; x.strokeStyle = '#111'; x.strokeRect(0, 42, lw, h);
  x.fillStyle = '#ffc928'; x.fillRect(-6, 0, 108, 52); x.strokeRect(-6, 0, 108, 52); x.fillStyle = '#111'; x.font = '900 36px Montserrat'; x.textBaseline = 'middle'; x.fillText('POV:', 6, 28);
  x.font = '900 50px Montserrat';
  lines.forEach((l, i) => { let cx = 28; for (const [t, red] of l) { x.fillStyle = red ? '#e3262f' : '#111'; x.fillText(t, cx, 42 + 22 + 31 + i * 62); cx += x.measureText(t).width; } });
  x.restore();
}
export function caption(x, text, color = '#ffd23a', k = 1, y = 1420) {
  x.save(); x.font = '800 74px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const sc = 0.85 + 0.15 * easeOut(k * 4); x.translate(W / 2, y); x.scale(sc, sc);
  x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = '#141024'; x.strokeText(text, 0, 0);
  x.fillStyle = color; x.fillText(text, 0, 0); x.restore();
}
export function choiceCard(x, k, a, b) {
  x.save(); x.globalAlpha = clamp01(k * 3); x.fillStyle = 'rgba(10,10,20,0.55)'; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.font = '900 92px Montserrat'; x.lineWidth = 16; x.strokeStyle = '#111'; x.strokeText('WHAT DO YOU DO?', W / 2, 760); x.fillStyle = '#fff'; x.fillText('WHAT DO YOU DO?', W / 2, 760);
  [[a, '#f2b632', 'A', 900], [b, '#e3262f', 'B', 1060]].forEach(([t, c, L, y], i) => { const s = easeOut(k * 3 - 0.3 - i * 0.25); if (s <= 0) return; x.save(); x.translate(W / 2, y); x.scale(s, s);
    roundRect(x, -440, -62, 880, 124, 18); x.fillStyle = c; x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke();
    x.beginPath(); x.arc(-360, 0, 40, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.fillStyle = c; x.font = '900 52px Montserrat'; x.fillText(L, -360, 3);
    x.fillStyle = '#fff'; x.font = '900 50px Montserrat'; x.textAlign = 'left'; x.fillText(t, -295, 4); x.restore(); });
  x.font = '800 48px Montserrat'; x.lineWidth = 10; x.strokeText('Comment A or B', W / 2, 1210); x.fillStyle = '#fff'; x.fillText('Comment A or B', W / 2, 1210);
  x.restore();
}

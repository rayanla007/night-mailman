export const kit = ['clay'];
const GYM = { set: 'gym', light: 'clayDay', moonDir: [0.35, 0.8, 1], shadowSize: 6 };
const KEYS = ['yamal', 'mbappe', 'jude', 'vini', 'coach'];
const line = (W, face = 'neutral') => KEYS.forEach((k, i) => { const c = W.chars[k]; W.put(c, [-1.6 + i * 0.8, 0, 1.6], 0); c.setFace(face); c.setPose({ shoulderL: [0, 0, 0.1], shoulderR: [0, 0, -0.1], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0] }); });
const close = (i, face) => ({ ...GYM, dur: 1, vo: KEYS[i] + ' ' + face, update(W) { line(W, face); }, cam: { from: { pos: [-1.6 + i * 0.8, (i == 4 ? 1.72 : 1.66), 2.35], look: [-1.6 + i * 0.8, (i == 4 ? 1.66 : 1.6), 1.6], fov: 30 }, sway: 0 } });
export const shots = [
  { ...GYM, dur: 1, vo: 'lineup', update(W) { line(W); }, cam: { from: { pos: [0, 1.1, 4.6], look: [0, 0.95, 1.6], fov: 34 }, sway: 0 } },
  close(0, 'neutral'), close(1, 'smile'), close(2, 'shocked'), close(3, 'worried'), close(4, 'stern'),
  close(0, 'annoyed'), close(2, 'smirk'),
];

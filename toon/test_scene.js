// 10-second style test: bedroom top-down -> RULE 1 card -> close-up of the Visitor over Ryan
import { W, H, drawRoom, drawBed, drawBlanket, drawSleeper, drawVisitor, blinds, vignette, grain, hud, ruleCard, meterPanel, caption, words, ease, clamp01, lerp } from './toon.js';

export const DURATION = 10;
const CAPS = [
  [0.0, 0.9, 'EVERY NIGHT'], [0.9, 1.7, 'AT *3:17*,'], [1.7, 2.6, 'HE COMES IN.'], [2.6, 3.2, 'AND STANDS'], [3.2, 4.0, 'BY YOUR *BED.*'],
  [6.3, 7.0, "DON'T OPEN"], [7.0, 7.8, 'YOUR !EYES.!'], [7.8, 8.25, "HE'S"], [8.25, 9.6, '!WATCHING.!'],
];

function world(x, t, { lean = 0, pupil = 0, sleeperEyes = 'closed', smile = 1, blink = 0 } = {}) {
  drawRoom(x); drawBed(x); drawBlanket(x, 860, t);
  drawSleeper(x, { cx: 580, cy: 560, s: 1, eyes: sleeperEyes, t });
  drawVisitor(x, { cx: 900, cy: 1040, s: 1.04, lean, t, pupil, smile, blink });
}

export function frame(x, t) {
  x.save(); x.fillStyle = '#05080f'; x.fillRect(0, 0, W, H);
  if (t < 4.0) { // A: wide top-down, slow push-in
    const u = t / 4.0, z = lerp(1.0, 1.13, ease(u));
    x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2 - 40 * u, -H / 2 + 30 * u);
    world(x, t, { lean: 0.1 + 0.1 * u, pupil: -0.6 });
    x.setTransform(1, 0, 0, 1, 0, 0); blinds(x, t);
  } else if (t < 6.2) { // B: rule card over a dimmed frame
    x.translate(W / 2, H / 2); x.scale(1.13, 1.13); x.translate(-W / 2 - 40, -H / 2 + 30); world(x, t, { lean: 0.2, pupil: -0.6 });
    x.setTransform(1, 0, 0, 1, 0, 0); blinds(x, t);
    ruleCard(x, (t - 4.0) / 2.2, 1, "DON'T OPEN YOUR EYES", 'no matter what you hear');
  } else { // C: close-up, the Visitor leans in over Ryan's face
    const u = (t - 6.2) / 3.8, lean = lerp(0.35, 0.75, ease(clamp01(u * 1.3)));
    const z = lerp(2.0, 2.35, ease(u)); x.translate(W / 2, H * 0.5); x.scale(z, z); x.translate(-700, -560);
    const blink = t > 8.9 && t < 9.05 ? 1 : 0;
    world(x, t, { lean, pupil: -1, smile: lerp(1, 1.25, u), blink, sleeperEyes: t > 7.8 ? 'squeeze' : 'closed' });
    x.setTransform(1, 0, 0, 1, 0, 0); blinds(x, t, { offset: 40 });
    const v = 0.5 + 0.08 * Math.sin(t * 5) + (t > 8.2 ? 0.18 * clamp01((t - 8.2) * 2) : 0);
    meterPanel(x, t, { value: v, state: v > 0.64 ? 'TOO LOUD' : 'ASLEEP', pop: ease(clamp01((t - 6.4) * 4)) });
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  vignette(x, 0.75); grain(x, t);
  hud(x, t, { night: 1, countdown: 6179 });
  for (const [a, b, s] of CAPS) if (t >= a && t < b) caption(x, words(s), (t - a) * 7);
  x.restore();
}

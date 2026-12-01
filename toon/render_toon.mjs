// Render a toon scene to mp4 (or stills).  usage:
//   node toon/render_toon.mjs <scene.js> <out.mp4> [audio.wav]
//   node toon/render_toon.mjs <scene.js> stills <dir> t1,t2,...
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [scene, out, a3, a4] = process.argv.slice(2); const PAGE = process.env.PAGE || 'toon';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, r));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 400, height: 800 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${server.address().port}/${PAGE}/index.html?scene=${scene}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const b64 = d => Buffer.from(d.split(',')[1], 'base64');
if (out === 'stills') {
  fs.mkdirSync(a3, { recursive: true });
  for (const t of a4.split(',').map(Number)) fs.writeFileSync(path.join(a3, `t${t.toFixed(2)}.jpg`), b64(await page.evaluate(t => window.renderAt(t), t)));
} else {
  const dur = await page.evaluate(() => window.__duration), n = Math.round(dur * 30);
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-'];
  if (a3) args.push('-i', a3, '-c:a', 'aac', '-b:a', '192k', '-shortest');
  args.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < n; f++) { if (!ff.stdin.write(b64(await page.evaluate(t => window.renderAt(t), f / 30)))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log(`${n} frames, ${((Date.now() - t0) / n).toFixed(0)} ms/frame`);
}
await browser.close(); server.close();

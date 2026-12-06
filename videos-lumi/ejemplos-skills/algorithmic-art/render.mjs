// Renderiza el sketch cuadro a cuadro con Playwright y arma el MP4 con FFmpeg.
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const dir = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv[2];
const frames = path.join(dir, 'frames');
fs.rmSync(frames, {recursive: true, force: true});
fs.mkdirSync(frames);
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1080, height: 1920}});
await page.goto('file://' + path.join(dir, 'corrientes.html'));
await page.waitForFunction(() => typeof window.renderFrame === 'function' && document.querySelector('canvas'));
for (let i = 0; i < 60; i++) await page.evaluate((t) => window.renderFrame(t), i); // precalentar
for (let i = 0; i < 300; i++) {
  const data = await page.evaluate((t) => window.renderFrame(t), i + 60);
  fs.writeFileSync(path.join(frames, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
}
await browser.close();
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(frames, 'f%04d.jpg'), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', out]);
fs.rmSync(frames, {recursive: true, force: true});
console.log('ok', out);

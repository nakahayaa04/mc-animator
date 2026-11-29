// node tools/render.js stills 1.5,8,14.2 | events | video out.mp4 [f0] [f1]   (size = RES in web/story.js; override: RES=1080x1920 node tools/render.js ...)
// GL_ARGS overrides the ANGLE backend flag (Windows default d3d11; Colab GPU: see colab/render.ipynb).
// Playwright comes from the animation kit (NODE_PATH=<kit>/node_modules).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const mode = process.argv[2];
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', ...(process.env.GL_ARGS || '--use-angle=d3d11').split(' '), '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[err]', e.message));
  await page.goto('file:///' + path.join(ROOT, 'web/index.html').replace(/\\/g, '/') + (process.env.RES ? `?w=${process.env.RES.split('x')[0]}&h=${process.env.RES.split('x')[1]}` : ''));
  await page.waitForFunction(() => window.READY, null, { timeout: 120000 });
  await page.evaluate(() => window.READY);
  { const r = await page.evaluate(() => window.RES); await page.setViewportSize({ width: r.W, height: r.H }); console.log('res', r.W + 'x' + r.H); }
  console.log('gl:', await page.evaluate(() => { const gl = document.getElementById('c').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
  const total = await page.evaluate(() => window.TOTAL_FRAMES);
  const frame = async (f, q) => Buffer.from((await page.evaluate(([f, q]) => { renderFrame(f); return grab(q); }, [f, q])).split(',')[1], 'base64');
  if (mode === 'stills') {
    const SD = path.join(ROOT, 'stills'); fs.mkdirSync(SD, { recursive: true });
    for (const f of fs.readdirSync(SD)) if (/^s_.*\.jpg$/.test(f)) fs.unlinkSync(path.join(SD, f));
    for (const t of process.argv[3].split(',').map(Number)) {
      const t0 = Date.now(); const b = await frame(Math.round(t * 30), 0.9);
      fs.writeFileSync(path.join(ROOT, `stills/s_${t.toFixed(2)}.jpg`), b); console.log('still', t, Date.now() - t0, 'ms');
    }
  } else if (mode === 'events') {
    fs.writeFileSync(path.join(ROOT, 'audio/events.json'), JSON.stringify(await page.evaluate(() => collectEvents()), null, 1));
  } else {
    const out = path.join(ROOT, process.argv[3] || 'silent.mp4');
    const f0 = +(process.argv[4] || 0), f1 = +(process.argv[5] || total);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      const b = await frame(f, 0.95);
      if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 60 === 0) console.log(`frame ${f}/${f1} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();

// node tools/dbg.js "<js camera override or ''>" t1,t2 out.jpg  -> renders stills with an optional debug camera
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('[err]', e.message)); p.on('console', m => console.log('[page]', m.text()));
  await p.goto('file:///' + path.join(ROOT, 'web/index.html').split(path.sep).join('/') + (process.env.RES ? `?w=${process.env.RES.split('x')[0]}&h=${process.env.RES.split('x')[1]}` : ''));
  await p.waitForFunction(() => window.READY, null, { timeout: 120000 }); await p.evaluate(() => window.READY);
  { const r = await p.evaluate(() => window.RES); await p.setViewportSize({ width: r.W, height: r.H }); console.log('res', r.W + 'x' + r.H); }
  const [cam, ts, out] = process.argv.slice(2);
  if (cam) await p.evaluate(c => { window.CAMO = eval(c); }, cam);
  fs.mkdirSync(path.join(ROOT, 'dbg'), { recursive: true });
  for (const t of ts.split(',').map(Number)) {
    const info = await p.evaluate(t => { const d = window.debugAt(t); renderFrame(Math.round(t * 30)); return d; }, t);
    console.log(t, JSON.stringify(info));
    const d = await p.evaluate(() => grab(0.85)); fs.writeFileSync(path.join(ROOT, 'dbg', `${out}_${t}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();

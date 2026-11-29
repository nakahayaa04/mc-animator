const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('[err]', e.message));
  await p.goto('file://' + path.resolve(__dirname, '../web/index.html') + '?w=180&h=320'); await p.waitForFunction(() => window.READY); await p.evaluate(() => window.READY);
  for (const t of process.argv[2].split(',').map(Number)) console.log(t, JSON.stringify(await p.evaluate(t => debugAt(t), t)));
  await b.close(); })();

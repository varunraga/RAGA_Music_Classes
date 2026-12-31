// Tanpura: Studio <-> Synth fades right out, then in, with no jump in volume.  NODE_PATH=$(npm root -g) node tests/tanpura_source_fade_test.js 8790
const { chromium } = require('playwright'); const PORT = process.argv[2] || 8790; let fail = 0;
const ok = (c, m, x) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m + (x === undefined ? '' : '  ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:' + PORT + '/index.html'); await p.waitForTimeout(2500);
  // the recordings are not in a test browser: a steady test sound stands in for one
  await p.evaluate(() => { tpEnsureGraph(); const sr = tpCtx.sampleRate, buf = tpCtx.createBuffer(1, sr * 4, sr), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = .25 * Math.sin(2 * Math.PI * 130 * i / sr); window.tpStudioAvailableFor = () => true; window.tpStudioBufferFor = () => buf; window.tpEnsureStudioLoaded = async () => true; });
  await p.evaluate(() => { $('#tpSource').value = 'studio'; tpRenderControls(); tpStart(); }); await p.waitForFunction(() => tpVoice && tpVoice.cfg.kind === 'studio', null, { timeout: 30000 }); await p.waitForTimeout(2500);
  for (const to of ['synth', 'studio']) {
    const r = await p.evaluate(async to => { const a = tpCtx.createAnalyser(); a.fftSize = 4096; tpSynthFade.connect(a); tpStudioFade.connect(a); const B = new Float32Array(4096), out = [], lv = () => { a.getFloatTimeDomainData(B); return Math.sqrt(B.reduce((x, y) => x + y * y, 0) / 4096); }; let pre = 0; for (let i = 0; i < 60; i++) { pre = Math.max(pre, lv()); await new Promise(r => setTimeout(r, 50)); }
      $('#tpSource').value = to; $('#tpSource').dispatchEvent(new Event('change')); const t = performance.now(); while (performance.now() - t < 5000) { out.push([performance.now() - t, lv()]); await new Promise(r => setTimeout(r, 50)); } const mx = (x, y) => Math.max(...out.filter(o => o[0] >= x && o[0] < y).map(o => o[1])); return { pre, first: mx(0, 500), dip: Math.min(...out.filter(o => o[0] > 400 && o[0] < 1100).map(o => o[1])), end: mx(3000, 5000), src: tpVoice.cfg.kind }; }, to);
    for (const k in r) if (typeof r[k] === 'number') r[k] = +r[k].toFixed(4);
    ok(r.src === to && r.first <= r.pre * 1.15 && r.dip < r.pre * .35 && r.end > .005, 'to ' + to + ': no jump, down, then up', r);
  }
  ok(!errs.length, 'no page errors', errs); await b.close(); process.exit(fail ? 1 : 0);
})();

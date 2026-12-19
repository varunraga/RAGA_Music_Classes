// RAGA: the Mic picture (Listen, New recording, Recordings heading) and the Metronome picture; lock-screen art for the Metronome; no picture in the Studio tab pills.
const {chromium, devices} = require('playwright'); const port = process.argv[2] || 8767; let bad = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if(!c) bad++; };
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  for(const w of [340, 360, 412, 900]){
    const c = await b.newContext({...devices['Pixel 7'], viewport:{width:w, height:800}, serviceWorkers:'block'}); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(`http://localhost:${port}/index.html`); await p.waitForTimeout(2200);
    await p.evaluate(() => go('studio')); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.querySelector('#view-studio .studio-pill img')), `${w}px: no picture in the Studio tab pills`);
    const mt = await p.evaluate(() => { const t = document.querySelector('#view-studio .mt-title'), row = t.closest('.mt-row'), i = t.querySelector('img.pic-mt'); return {img: i.complete && i.naturalWidth > 0, word: getComputedStyle(t.querySelector('.mtt')).display !== 'none', fits: row.scrollWidth <= row.clientWidth + 1}; });
    ok(mt.img && mt.fits && (w > 520 ? mt.word : !mt.word), `${w}px: Metronome row: picture${mt.word ? ' + word' : ' alone'}, fits`);
    const ls = await p.evaluate(() => { const e = document.querySelector('#tpMicMatch'), i = e.querySelector('img.pic-mic'), r = e.getBoundingClientRect(); return {img: i.complete && i.naturalWidth > 0, inside: r.right <= innerWidth + 1, row: e.closest('.tp-set-row').scrollWidth <= e.closest('.tp-set-row').clientWidth + 1}; });
    ok(ls.img && ls.inside, `${w}px: Listen button has the Mic, fits`);
    await p.evaluate(() => document.querySelector('#view-studio .studio-pill[data-pane=recordings]').click()); await p.waitForTimeout(500);
    const rc = await p.evaluate(() => { const bt = document.querySelector('#btnNewRecording'), h = document.querySelector('.studio-pane[data-pane=recordings] .panel-head h3 img.pic-mic'), r = bt.getBoundingClientRect(); return {bt: !!bt.querySelector('img.pic-mic') && bt.querySelector('img').naturalWidth > 0, head: !!h && h.naturalWidth > 0, inside: r.right <= innerWidth + 1 && r.left >= 0}; });
    ok(rc.bt && rc.head && rc.inside, `${w}px: New recording button and Recordings heading have the Mic, button fits`);
    await p.evaluate(() => { document.querySelector('#view-studio .studio-pill[data-pane=tanpura]').click(); mtStart(); }); await p.waitForTimeout(600);
    const art = await p.evaluate(() => navigator.mediaSession.metadata.artwork.map(a => a.src.split('/').pop()).join());
    ok(art === 'mt-art-192-v1.webp', `${w}px: lock-screen art for the Metronome: ${art}`); await p.evaluate(() => mtStop());
    ok(errs.length === 0, `${w}px: no page errors ${errs.join('|')}`);
    await c.close();
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
})();

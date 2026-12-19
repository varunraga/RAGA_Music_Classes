// RAGA: the Tanpura picture in the Tala card, the pill, the full-screen Tala view, the Studio tab pill, class cards and the lock-screen player.
const {chromium, devices} = require('playwright'); const port = process.argv[2] || 8767; let bad = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if(!c) bad++; };
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  for(const w of [320, 340, 360, 412, 521, 900]){
    const c = await b.newContext({...devices['Pixel 7'], viewport:{width:w, height:800}, serviceWorkers:'block'}); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(`http://localhost:${port}/index.html`); await p.waitForTimeout(2200);
    await p.evaluate(() => go('studio')); await p.waitForTimeout(300);
    const pill = await p.evaluate(() => { const q = document.querySelector('.studio-pill[data-pane=tanpura]'), i = q.querySelector('img.tpi'), all = [...document.querySelectorAll('#studioPills .studio-pill')]; return {img: !!i, shown: i && getComputedStyle(i).display !== 'none', fits: all.every(x => x.scrollWidth <= x.clientWidth + 1) && document.querySelector('#studioPills').scrollWidth <= document.querySelector('#studioPills').clientWidth + 1}; });
    ok(pill.img && (pill.fits || w < 340) && (w > 360 ? pill.shown : !pill.shown), `${w}px: Studio Tanpura pill ${pill.shown ? 'with' : 'without'} picture, fits`);
    await p.click('.studio-pill[data-pane=tala]'); await p.waitForTimeout(500);
    const st = await p.evaluate(() => { const s = document.querySelector('#talaTpStrip'), S = s.getBoundingClientRect(), V = document.querySelector('#talaTpVol').getBoundingClientRect(), l = s.querySelector('.lab'); return {inside: V.right <= S.right + 1 && V.left >= S.left, slider: Math.round(V.width), img: !!l.querySelector('img.tpi') && l.querySelector('img').getBoundingClientRect().height > 20, word: getComputedStyle(l.querySelector('.tpw')).display !== 'none'}; });
    ok(st.inside && st.slider >= 45 && st.img && (w > 520 ? st.word : !st.word), `${w}px: Tala card ${st.word ? 'picture + word' : 'picture alone'}, slider ${st.slider} px inside`);
    await p.evaluate(() => { tpStart(); go('dashboard'); }); await p.waitForTimeout(900);
    const fb = await p.evaluate(() => { const bar = document.querySelector('#tpFloatBar'), r = bar.getBoundingClientRect(); return {shown: getComputedStyle(bar).display !== 'none', img: bar.querySelector('img.tpi').naturalWidth > 0, note: bar.textContent.includes('\u266b'), inside: r.left >= 0 && r.right <= innerWidth}; });
    ok(fb.shown && fb.img && !fb.note && fb.inside, `${w}px: floating pill has the picture in place of the note sign`);
    await p.evaluate(() => { tpStop(); go('studio'); }); await p.waitForTimeout(300); await p.click('.studio-pill[data-pane=tala]');
    await p.evaluate(() => talaStart()); await p.waitForTimeout(1200);
    const fs = await p.evaluate(() => { const q = s => document.querySelector(s), mix = q('.tpv-mix'), tp = q('#pvTp'), mr = mix.getBoundingClientRect(), tr = tp.getBoundingClientRect(); return {mix: mr.left >= 0 && mr.right <= innerWidth + 1 && mix.scrollWidth <= mix.clientWidth + 1, btn: tr.right <= innerWidth && tr.left >= 0, img: !!tp.querySelector('img.tpi') && !!mix.querySelector('img.tpi'), word: getComputedStyle(tp.querySelector('.tpw')).display !== 'none'}; });
    ok(fs.mix && fs.btn && fs.img && (w > 340 ? fs.word : !fs.word), `${w}px: full-screen view fits, ${fs.word ? 'picture + word' : 'picture alone'}`);
    await p.evaluate(() => talaStop());
    ok(errs.length === 0, `${w}px: no page errors ${errs.join('|')}`);
    await c.close();
  }
  const c = await b.newContext({...devices['Pixel 7'], serviceWorkers:'block'}); const p = await c.newPage(); await p.goto(`http://localhost:${port}/index.html`); await p.waitForTimeout(2200);
  await p.evaluate(() => tpStart()); await p.waitForTimeout(800);
  const art = await p.evaluate(() => navigator.mediaSession.metadata.artwork.map(a => a.src.split('/').pop()));
  ok(art.join() === 'tp-art-192-v1.webp,tp-art-512-v1.webp', 'lock-screen player uses the Tanpura picture: ' + art.join());
  await p.evaluate(() => { tpStop(); const hm = d => String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'), t1 = new Date(Date.now()-5*60000);
    S.students.push({id:'s1',name:'Sample student',cat:'Personal',category:'Personal',mode:'Online',offlineFee:800,onlineFee:800,status:'active',createdAt:Date.now()});
    S.classes.push({cid:'c1',kind:'teaching',studentIds:['s1'],date:TODAY,time:hm(t1),dur:60,mode:'Online',mat:{},att:{s1:'Scheduled'},startedAt:+t1,link:'https://example.com/meet',createdAt:Date.now()}); renderAll(); renderJoinCard(); });
  await p.waitForTimeout(700);
  ok(await p.evaluate(() => { const c = document.querySelector('#liveCard .card-tp-cap'); return !!c && !!c.querySelector('img.tpi') && c.getBoundingClientRect().height > 10; }), 'class card: Tanpura caption has the picture');
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
})();

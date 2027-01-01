// Practice links: a new link plays at the tempo sent; a link sent before keeps its sound (only nadai, Dwi Nadai, Mukhi and chapu talas are turned into today's number).
// node tests/tala_link_tempo_test.js <raga port> <tala page port>
const { chromium } = require('playwright');
(async()=>{ const [,, port, tport] = process.argv, b = await chromium.launch(), c = await b.newContext({viewport:{width:360, height:740}}), errs = []; let bad = 0;
  const ok = (x, t, v)=>{ if(!x) bad++; console.log((x ? 'PASS ' : 'FAIL ')+t+(x ? '' : ' '+JSON.stringify(v))); };
  const see = async u=>{ const q = await c.newPage(); q.on('pageerror', e=>errs.push(e.message)); await q.goto('http://localhost:'+tport+'/'+u); await q.waitForTimeout(600); const r = await q.evaluate(()=>[+$('#talaTempo').value, talaBeatList(talaCurrentBeats()).map(g=>Math.round(g.frac*talaTempoMs()))[0]].join()); await q.close(); return r; };
  const T = [['adi.html?2#80,C,pa','80,750','old plain Adi: unchanged'],['adi.html?3#80,C,pa','80,750','new plain Adi'],['adi-tishra-nadai.html?2#80,C,pa','60,1500','old Tishra link sounds as before'],['adi-tishra-nadai.html#80','60,1500','older Tishra link without a number'],['adi-tishra-nadai.html?3#80,C,pa','80,1125','new Tishra link: 80 is 80'],
    ['mishra-chapu.html?2#100','75,1200','old Mishra Chapu link sounds as before'],['mishra-chapu.html?3#80','80,1125','new Mishra Chapu link'],['mishra-chapu.html','80,1125','a page opened without a tempo starts at 80'],['tala.html?2#x,80,C,pa,c,T,s,c1n1o,l1nd1md1m','60,1000','old Dwi Nadai link'],['tala.html?3#x,80,C,pa,c,T,s,c1n1o,l1nd1md1m','80,750','new Dwi Nadai link'],['tala.html?2#x,80,C,pa,c,T,s,c1n0o,l1nd1nd1n','80,750','old plain custom tala: unchanged']];
  for(const [u, w, t] of T){ const r = await see(u); ok(r===w, t+' ('+u+')', r); }
  const p = await c.newPage(); p.on('pageerror', e=>errs.push(e.message)); await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2200);
  const L = await p.evaluate(()=>{ const o = smTlOptions(), f = l=>o.find(x=>x.key===l); return ['p:adiTishra','p:mishraChapu'].map(k=>smTlLink(f(k), 90, {pitch:'D', tuning:'pa'})); });
  for(const u of L){ const r = await see(u.split('/tala-practice/')[1]); ok(/\?3#/.test(u) && r==='90,1000', 'RAGA sends 90 and the page plays 90', [u, r]); }
  ok(!errs.length, 'no page errors', errs); await b.close(); process.exit(bad ? 1 : 0); })();

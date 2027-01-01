// A tala in Viloma nadai (or with Viloma in Dwi Nadai) sent as a practice link plays as Viloma on the student page.
// node tests/tala_viloma_link_test.js <raga port> <tala page port>
const { chromium } = require('playwright');
(async()=>{ const [,, port, tport] = process.argv, b = await chromium.launch(), c = await b.newContext({viewport:{width:360, height:740}}), p = await c.newPage(), errs = []; let bad = 0;
  const ok = (x, t, v)=>{ if(!x) bad++; console.log((x ? 'PASS ' : 'FAIL ')+t+(x ? '' : ' '+JSON.stringify(v))); };
  p.on('pageerror', e=>errs.push(e.message)); await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2200);
  const L = await p.evaluate(()=>{ const mk = (n, w, a)=>({type:'suladi', chapuPreset:'', jaati:'chatushra', kalai:1, nadai:n, dwiNadai:w, mukhi:'off', angas:['laghu','dhruta','dhruta'].map((t, i)=>({type:t, kalai:1, nadai:a[i]}))}), sh = {pitch:'C', tuning:'pa'};
    return [mk('viloma', false, ['viloma','viloma','viloma']), mk('normal', true, ['normal','viloma','mishra']), mk('mishra', false, ['mishra','mishra','mishra'])].map((q, i)=>smTlLink({key:'s:'+i, label:'Test', p:q}, 70, sh)); });
  const R = []; for(const u of L){ const q = await c.newPage(); q.on('pageerror', e=>errs.push(e.message)); await q.goto('http://localhost:'+tport+'/'+u.split('/tala-practice/')[1]); await q.waitForTimeout(700);
    R.push(await q.evaluate(()=>{ const s = talaCurrentBeats(); return {n:talaBeatCount(s), aks:talaTotalAksharas(s), a:[0,1,2].map(k=>s.filter(x=>x.angaIdx===k && x.beatIdxInAnga===0).map(x=>x.durationFrac/2).join('+'))}; })); await q.close(); }
  ok(R[0].n===8 && R[0].aks===56 && R[0].a.every(x=>x==='2+2+1+2'), 'Viloma nadai reaches the student page', R[0]);
  ok(R[1].n===8 && R[1].aks===16+14+14 && R[1].a.join()==='2,2+2+1+2,1+2+2+2', 'Dwi Nadai: Viloma and Mishra each on their own anga', R[1]);
  ok(R[2].a.every(x=>x==='1+2+2+2'), 'Mishra is still Mishra', R[2]); ok(!errs.length, 'no page errors', errs); await b.close(); process.exit(bad ? 1 : 0); })();

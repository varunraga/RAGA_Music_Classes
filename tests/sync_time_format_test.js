const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
 const r = await p.evaluate(()=>{ const d=new Date(); d.setHours(16,22,0,0); const e=new Date(); e.setHours(0,5,0,0); const y=new Date(Date.now()-86400000); y.setHours(9,7,0,0);
   return [fmtWhen(d.getTime()), fmtWhen(e.getTime()), fmtWhen(y.getTime()), fmtWhen(0)]; });
 console.log(r);
 ok(r[0]==='4:22 PM','4:22 PM for 16:22'); ok(r[1]==='12:05 AM','12:05 AM after midnight'); ok(r[2]==='yesterday 9:07 AM','yesterday 9:07 AM'); ok(r[3]==='not yet','not yet');
 ok(errs.length===0,'no page errors'); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

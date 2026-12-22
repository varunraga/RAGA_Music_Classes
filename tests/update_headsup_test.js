// A newer version found by the automatic check shows as a Heads Up card (opens by itself when idle) with Update now. node tests/update_headsup_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>{ window_dialog=d.message(); d.dismiss(); });
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(3000);
 await p.evaluate(()=>{ const m=document.getElementById('m-reminder'); if(m.classList.contains('open')) closeModal('m-reminder'); });
 await p.evaluate(()=>{ const f=window.fetch; window.fetch=(u,o)=>/index\.html/.test(String(u)) ? Promise.resolve(new Response('<!DOCTYPE html>\n<!-- Build: 2099-01-01a -->')) : f(u,o); });
 await p.evaluate(()=>{ window.__userTouched=true; window.__lastTouch=Date.now(); }); await p.evaluate(()=>window.__updAutoCheck(true)); await p.waitForTimeout(3500);
 ok(await p.evaluate(()=>!!window.__updReady),'the automatic check finds a newer build and remembers it');
 ok(await p.evaluate(()=>document.getElementById('m-reminder').classList.contains('open')),'Heads Up opens by itself when you are not busy');
 ok(await p.evaluate(()=>/A new version of the app is ready/.test(document.getElementById('remBody')?.innerText||document.getElementById('m-reminder').innerText)),'the card says a new version is ready');
 ok(await p.evaluate(()=>!!document.getElementById('remUpdNow')),'the card has an Update now button');
 await p.screenshot({path:'/tmp/mx/updhu.png'});
 const nav=p.waitForNavigation({timeout:8000}).then(()=>true).catch(()=>false); await p.click('#remUpdNow'); ok(await nav,'Update now restarts the app (no question asked, as nothing is playing)');
 await p.waitForTimeout(2500);
 // busy: a pop-up open means Heads Up does not open by itself, but the count shows
 await p.evaluate(()=>{ window.__updFound(null,'s:2099-01-01a'); });
 ok(await p.evaluate(()=>{ const c=document.getElementById('headsUpCount'); return c && c.style.display!=='none' && +c.textContent>=1; }),'the Heads Up count includes the update');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

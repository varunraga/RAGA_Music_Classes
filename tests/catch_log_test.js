// A caught error goes to the Debug panel log, the same one at most once in 10 seconds.
// usage: node catch_log_test.js [port]   (python3 -m http.server <port> in the app folder)
const { chromium } = require('playwright');
(async()=>{ const port=process.argv[2]||'8767'; let bad=0; const ok=(c,m,x)=>{ console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad++; };
const b=await chromium.launch(); const page=await (await b.newContext()).newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
await page.goto('http://localhost:'+port+'/index.html'); await page.waitForTimeout(2000);
ok(await page.evaluate(()=>typeof dbgCatch==='function'),'dbgCatch exists');
const n0=await page.evaluate(()=>DEBUG_LOG.length);
await page.evaluate(()=>{ dbgCatch('probe', new Error('boom')); dbgCatch('probe', new Error('boom')); dbgCatch('probe', new Error('other')); });
const L=await page.evaluate(n=>DEBUG_LOG.slice(n).map(x=>x.msg),n0);
ok(L.length===2 && /Caught in probe: boom/.test(L[0]),'logged once per message, with its tag',L);
// a real catch: the Drive-safety copy fails while saving
await page.evaluate(()=>{ window.__o=window.dataMirrorSave; window.dataMirrorSave=()=>{ throw new Error('mirror refused'); }; persist(); window.dataMirrorSave=window.__o; });
ok(await page.evaluate(()=>DEBUG_LOG.some(x=>/Caught in persist: mirror refused/.test(x.msg))),'a failing safety copy shows up in the Debug log');
ok(await page.evaluate(()=>DEBUG_LOG.length<=50),'the log stays capped');
ok(errs.length===0,'no page errors',errs); await b.close(); process.exit(bad?1:0);})();

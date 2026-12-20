// Saved download folder: a failed read at start is retried, and a missing folder gets an explanation. Run: node tests/folder_remember_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const port=process.argv[2];
 const ctx=await b.newContext({viewport:{width:1100,height:850}}); let p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2000);
 ok(await p.evaluate(()=>SM_FOLDER_OK),'folder picker supported here');
 // a real directory handle (browser-private folder) saved the way the app saves it
 await p.evaluate(async()=>{ const h=await navigator.storage.getDirectory(); await smHandlePut(h); });
 // 1) no saved folder -> explained as "browser has none"
 await p.evaluate(async()=>{ await smHandlePut(null); });
 p=await ctx.newPage(); await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500); await p.evaluate(()=>dlfRowRender());
 ok(await p.evaluate(()=>!smDir && dlfWhy==='empty' && /no saved folder/i.test(document.querySelector('#dlfInfo').textContent)),'empty store explained');
 // 2) saved folder, but the first two reads fail -> still found
 await p.evaluate(async()=>{ const h=await navigator.storage.getDirectory(); await smHandlePut(h); });
 await p.addInitScript(()=>{ const o=IDBObjectStore.prototype.get; let n=0; IDBObjectStore.prototype.get=function(k){ if(this.name==='h' && n++<2) throw new Error('simulated read failure'); return o.call(this,k); }; });
 const q=await ctx.newPage(); await q.goto('http://localhost:'+port+'/index.html'); await q.waitForTimeout(4000);
 ok(await q.evaluate(()=>!!smDir && dlfWhy===''),'folder found after two failed reads');
 // 3) every read fails -> "could not be read", not "no folder"
 const r=await ctx.newPage(); await r.addInitScript(()=>{ IDBObjectStore.prototype.get=function(){ throw new Error('always fails'); }; });
 await r.goto('http://localhost:'+port+'/index.html'); await r.waitForTimeout(4500); await r.evaluate(()=>dlfRowRender());
 ok(await r.evaluate(()=>!smDir && dlfWhy==='error' && /could not be read/i.test(document.querySelector('#dlfInfo').textContent)),'persistent failure explained differently');
 ok(await q.evaluate(async()=>{ const h=await smHandleGet(); return !!h; }),'saved folder still stored (never wiped by a failed read)');
 ok(errs.length===0,'no page errors '+errs.join('|')); await b.close(); process.exit(bad); })();

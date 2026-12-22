// Real service worker over https: no needless Update now, a quiet switch, Update now that works, nothing reappearing. node tests/update_https_test.js <siteDir> <port>
const { chromium } = require('playwright'); const fs=require('fs'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
const site=process.argv[2], port=process.argv[3]||'8791', url='https://127.0.0.1:'+port+'/index.html';
const src=fs.readFileSync(__dirname+'/../index.html','utf8'), swsrc=fs.readFileSync(__dirname+'/../sw.js','utf8');
const build=src.match(/Build:\s*([0-9A-Za-z\-]+)/)[1];
const put=(b,c)=>{ fs.writeFileSync(site+'/index.html', src.replace(/<!-- Build: [^ ]+ -->/,'<!-- Build: '+b+' -->').replace(/const RAGA_BUILD = '[^']+'/,"const RAGA_BUILD = '"+(b===build?build:build)+"'")); fs.writeFileSync(site+'/sw.js', swsrc.replace(/CACHE_NAME = '[^']+'/,"CACHE_NAME = '"+c+"'")); };
const st=p=>p.evaluate(()=>({upd:!!window.__updReady, bar:document.getElementById('pwaUpdateBar').style.display, btn:document.getElementById('appUpdBtn')&&document.getElementById('appUpdBtn').textContent, wait:!!(window.__pwaReg&&window.__pwaReg.waiting)}));
(async()=>{
 const b=await chromium.launch({args:['--ignore-certificate-errors']}); const ctx=await b.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 put(build,'raga-t1'); await p.goto(url); await p.waitForFunction(()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.active),null,{timeout:60000}).catch(()=>{}); await p.waitForTimeout(1500); await p.waitForTimeout(5000); await p.reload(); await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(1000);
 ok((await p.evaluate(()=>!!navigator.serviceWorker.controller)),'service worker controls the page');
 // S1: only the helper changed (same page build) -> quiet switch
 put(build,'raga-t2'); await p.evaluate(()=>{ window.__userTouched=true; window.__lastTouch=Date.now(); }); await p.evaluate(()=>window.__updAutoCheck(true)); await p.waitForTimeout(1500);
 let s=await st(p); ok(!s.upd && s.bar==='none' && !s.wait,'new helper but page already newest: nothing shown, switched quietly',s);
 const caches=await p.evaluate(async()=>await caches.keys()); ok(caches.includes('raga-t2') && !caches.includes('raga-t1'),'old cache replaced by new one',caches);
 // S2: the page itself is older than the server -> Update now, works, does not come back
 const newB=build+'x'; fs.writeFileSync(site+'/index.html', src.replace(/<!-- Build: [^ ]+ -->/,'<!-- Build: '+newB+' -->').replace(/const RAGA_BUILD = '[^']+'/,"const RAGA_BUILD = '"+newB+"'")); fs.writeFileSync(site+'/sw.js', swsrc.replace(/CACHE_NAME = '[^']+'/,"CACHE_NAME = 'raga-t3'"));
 await p.evaluate(()=>{ window.__userTouched=true; window.__lastTouch=Date.now(); sessionStorage.removeItem('raga_auto_update_at'); });
 await p.evaluate(()=>window.__updAutoCheck(true)); await p.waitForTimeout(1500);
 s=await st(p); ok(s.upd && s.bar==='flex','page older than server: top bar shown',s);
 await p.evaluate(()=>{ openModal('m-data-backup'); }); await p.waitForTimeout(300);
 const vb=await p.evaluate(()=>document.getElementById('appUpdBtn').textContent); ok(vb==='Update now','version row shows Update now',vb);
 await p.screenshot({path:'/tmp/upd_found.png'});
 await p.evaluate(()=>{ closeModal('m-data-backup'); });
 await Promise.all([p.waitForNavigation({timeout:15000}), p.evaluate(()=>window.__updApplyNow())]); await p.waitForTimeout(2500);
 s=await st(p); const running=await p.evaluate(()=>RAGA_BUILD); ok(running===newB,'after Update now the new build is running',running);
 ok(!s.upd && s.bar==='none' && !s.wait,'nothing offered again after updating',s);
 await p.evaluate(()=>{ window.__userTouched=true; }); await p.evaluate(()=>window.__updAutoCheck(true)); await p.waitForTimeout(1500); s=await st(p); ok(!s.upd && s.bar==='none','a later check finds nothing to offer',s);
 // S3: stale worker object -> Update now still restarts
 const newC=build+'y'; fs.writeFileSync(site+'/index.html', src.replace(/<!-- Build: [^ ]+ -->/,'<!-- Build: '+newC+' -->').replace(/const RAGA_BUILD = '[^']+'/,"const RAGA_BUILD = '"+newC+"'"));
 await p.evaluate(()=>{ window.__updFound({state:'redundant',postMessage(){}}, 'x'); });
 await Promise.all([p.waitForNavigation({timeout:15000}), p.evaluate(()=>window.__updApplyNow())]); await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>RAGA_BUILD)===newC,'a dead helper does not make the button do nothing');
 // S4: idle auto-apply
 const newD=build+'z'; fs.writeFileSync(site+'/index.html', src.replace(/<!-- Build: [^ ]+ -->/,'<!-- Build: '+newD+' -->').replace(/const RAGA_BUILD = '[^']+'/,"const RAGA_BUILD = '"+newD+"'")); fs.writeFileSync(site+'/sw.js', swsrc.replace(/CACHE_NAME = '[^']+'/,"CACHE_NAME = 'raga-t4'"));
 await p.evaluate(()=>{ window.__userTouched=true; window.__lastTouch=Date.now(); sessionStorage.removeItem('raga_auto_update_at'); }); await p.evaluate(()=>window.__updAutoCheck(true)); await p.waitForTimeout(1500);
 ok((await st(p)).upd,'found while in use: bar, no restart');
 await p.evaluate(()=>{ openModal('m-send'); window.__lastTouch=Date.now()-200000; window.__updAutoMaybe(); }); await p.waitForTimeout(800); ok((await p.evaluate(()=>RAGA_BUILD))===newC,'idle but a pop-up is open: waits');
 await p.evaluate(()=>{ closeModal('m-send'); sessionStorage.removeItem('raga_auto_update_at'); window.__lastTouch=Date.now()-200000; }); await p.waitForTimeout(700); await p.evaluate(()=>window.__updAutoMaybe()); await p.waitForTimeout(9000).catch(()=>{}); const dd=await p.evaluate(()=>({r:!!window.__updReady,ap:!!window.__updApplying,busy:userBusy(),mod:[...document.querySelectorAll('.modal-backdrop.open')].map(m=>m.id),pv:!!document.querySelector('#talaPv.open'),tp:typeof tpPlaying!=='undefined'&&tpPlaying,b:RAGA_BUILD})).catch(e=>'navigated'); console.log(JSON.stringify(dd)); await p.waitForTimeout(500);
 ok((await p.evaluate(()=>RAGA_BUILD))===newD,'idle with nothing open: updates by itself');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); fs.writeFileSync(site+'/index.html',src); fs.writeFileSync(site+'/sw.js',swsrc); process.exit(bad); })();

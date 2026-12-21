// Data & Backup shows the app version and "Check for updates" says plainly what it found. node tests/app_version_check_test.js <port>
const { chromium } = require('playwright'); const fs=require('fs'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 const build=fs.readFileSync(__dirname+'/../index.html','utf8').split('\n')[1].match(/Build:\s*(\S+)/)[1];
 await p.evaluate(()=>openModal('m-data-backup')); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.getElementById('appVerNum').textContent)===build,'the version shown matches the build ('+build+')');
 const state=()=>p.evaluate(()=>({msg:document.getElementById('appUpdMsg').textContent, reload:document.getElementById('appUpdBtn').textContent==='Update now', dis:document.getElementById('appUpdBtn').disabled}));
 await p.click('#appUpdBtn'); await p.waitForTimeout(1200); let s=await state(); ok(/latest version/.test(s.msg) && !s.reload && !s.dis,'same build on the server: "You have the latest version"',s);
 await p.evaluate(()=>{ const f=window.fetch; window.fetch=(u,o)=>/index\.html/.test(String(u)) ? Promise.resolve(new Response('<!DOCTYPE html>\n<!-- Build: 2099-01-01a -->')) : f(u,o); });
 await p.click('#appUpdBtn'); await p.waitForTimeout(1200); s=await state(); ok(/2099-01-01a is available/.test(s.msg) && s.reload,'a newer build on the server: says so and turns the button into Update now',s);
 { const nav=p.waitForNavigation({timeout:8000}).then(()=>true).catch(()=>false); await p.click('#appUpdBtn'); ok(await nav,'tapping Update now reloads the app when the new version is on the server'); await p.waitForTimeout(2500); await p.evaluate(()=>openModal('m-data-backup')); await p.waitForTimeout(300); }
 await p.evaluate(()=>{ window.fetch=()=>Promise.reject(new Error('x')); }); await p.click('#appUpdBtn'); await p.waitForTimeout(1200); s=await state(); ok(!s.dis && /./.test(s.msg),'a failed check ends cleanly',s);
 { const w={ postMessage:m=>{ window.__posted=m; } }; await p.evaluate(w0=>{ window.__pwaReg={waiting:{ postMessage:m=>{ window.__posted=m&&m.type; } },update:async()=>{},installing:null}; Object.defineProperty(navigator.serviceWorker||{}, 'controller',{get:()=>({}),configurable:true}); window.fetch=()=>Promise.reject(new Error('x')); },0);
   await p.click('#appUpdBtn'); await p.waitForTimeout(800); s=await state(); ok(s.reload && /new version is ready/.test(s.msg),'a new version waiting on the phone: the button becomes Update now',s);
   await p.screenshot({path:'/tmp/mx/upd.png'});
   await p.click('#appUpdBtn'); await p.waitForTimeout(300); ok(await p.evaluate(()=>window.__posted)==='SKIP_WAITING','Update now hands over to the new version (and the page reloads itself after)'); }
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

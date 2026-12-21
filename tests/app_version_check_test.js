// Data & Backup shows the app version and "Check for updates" says plainly what it found. node tests/app_version_check_test.js <port>
const { chromium } = require('playwright'); const fs=require('fs'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 const build=fs.readFileSync(__dirname+'/../index.html','utf8').split('\n')[1].match(/Build:\s*(\S+)/)[1];
 await p.evaluate(()=>openModal('m-data-backup')); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.getElementById('appVerNum').textContent)===build,'the version shown matches the build ('+build+')');
 const state=()=>p.evaluate(()=>({msg:document.getElementById('appUpdMsg').textContent, reload:getComputedStyle(document.getElementById('appUpdReloadRow')).display!=='none', dis:document.getElementById('appUpdBtn').disabled}));
 await p.click('#appUpdBtn'); await p.waitForTimeout(1200); let s=await state(); ok(/latest version/.test(s.msg) && !s.reload && !s.dis,'same build on the server: "You have the latest version"',s);
 await p.evaluate(()=>{ const f=window.fetch; window.fetch=(u,o)=>/index\.html/.test(String(u)) ? Promise.resolve(new Response('<!DOCTYPE html>\n<!-- Build: 2099-01-01a -->')) : f(u,o); });
 await p.click('#appUpdBtn'); await p.waitForTimeout(1200); s=await state(); ok(/2099-01-01a is available/.test(s.msg) && s.reload,'a newer build on the server: says so and offers Reload now',s);
 await p.evaluate(()=>{ window.fetch=()=>Promise.reject(new Error('x')); }); await p.click('#appUpdBtn'); await p.waitForTimeout(1200); s=await state(); ok(!s.dis && /./.test(s.msg),'a failed check ends cleanly',s);
 await p.evaluate(()=>{ window.__pwaOffer=(w)=>{ window.__offered=true; }; window.__pwaReg={waiting:{},update:async()=>{},installing:null}; Object.defineProperty(navigator.serviceWorker||{}, 'controller',{get:()=>({}),configurable:true}); });
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

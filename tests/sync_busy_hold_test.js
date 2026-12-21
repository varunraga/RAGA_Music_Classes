// Changes from another device wait while you are busy (tanpura/tala playing, a pop-up or viewer open, recording) and come in once you are not; the app never restarts itself on a new version. node tests/sync_busy_hold_test.js <port>
const { chromium } = require('playwright'); const fs=require('fs'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ window.__merged=0; window.__renders=0; gToken='x'; takeSyncLock=async()=>()=>{}; driveList=async()=>({mine:null,peers:[{id:'p',name:'raga-peer.json',modifiedTime:new Date().toISOString()}],legacy:null});
  changedSources=()=>[{f:{id:'p',name:'raga-peer.json'}}]; driveDownload=async()=>({}); mergeSource=()=>{ window.__merged++; return null; }; saveLocalBackup=()=>{}; localIsClean=()=>true; setCleanState=()=>{};
  const ra=renderAll; renderAll=()=>{ window.__renders++; return ra(); }; });
 const run=async()=>{ await p.evaluate(()=>{ driveBusy=false; syncHeld=false; return pushToDrive(); }); };
 // idle: the merge goes ahead
 await run(); ok(await p.evaluate(()=>window.__merged)===1,'nothing in progress: changes from the other device come in');
 // each busy situation holds the merge back
 const cases={ 'a pop-up is open':()=>{ openModal('m-send'); }, 'the tanpura is playing':()=>{ tpPlaying=true; }, 'the tala is playing':()=>{ talaPlaying=true; }, 'a recording is playing':()=>{ const a=document.createElement('audio'); a.id='__t'; a.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA='; a.loop=true; document.body.appendChild(a); Object.defineProperty(a,'paused',{get:()=>false}); } };
 const undo={ 'a pop-up is open':()=>{ closeModal('m-send'); }, 'the tanpura is playing':()=>{ tpPlaying=false; }, 'the tala is playing':()=>{ talaPlaying=false; }, 'a recording is playing':()=>{ document.getElementById('__t').remove(); } };
 for(const k of Object.keys(cases)){
  await p.evaluate(()=>{ window.__merged=0; window.__renders=0; }); await p.evaluate(cases[k]); await run(); await p.waitForTimeout(300);
  const r=await p.evaluate(()=>({m:window.__merged,r:window.__renders,h:syncHeld,st:driveStatusTxt})); ok(r.m===0 && r.r===0 && r.h===true,k+': changes wait and nothing is redrawn',r);
  await p.evaluate(undo[k]); await p.waitForTimeout(5500);
  const r2=await p.evaluate(()=>({m:window.__merged,h:syncHeld})); ok(r2.m>=1 && r2.h===false,k+' - then it stops: the changes come in by themselves',r2);
 }
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300));
 // the service worker never takes over by itself any more
 const sw=fs.readFileSync(__dirname+'/../sw.js','utf8'), ix=fs.readFileSync(__dirname+'/../index.html','utf8');
 ok(!/install[\s\S]*skipWaiting\(\)[\s\S]*activate/.test(sw.split("addEventListener('message'")[0]),'sw.js: install no longer calls skipWaiting by itself');
 ok(/type === 'SKIP_WAITING'\) self.skipWaiting\(\)/.test(sw),'sw.js: skipWaiting only when the app asks (Update now)');
 ok(/!window.__pwaUpdateAsked\) return;/.test(ix) && /__pwaUpdateAsked = true; worker.postMessage/.test(ix),'index.html: reloads only after you tap Update now');
 await b.close(); process.exit(bad); })();

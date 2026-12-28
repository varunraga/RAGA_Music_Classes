// The Tala video export is gone, and the one-time clean-up moves the old Drive folder to the trash only after a confirm.
// node tests/tala_video_removed_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 const ui=await p.evaluate(()=>({btn:!!document.getElementById('talaVMainBtn'),exp:!!document.getElementById('talaExportBtn'),list:!!document.getElementById('talaVideoList'),modal:!!document.getElementById('m-tala-export')||!!document.getElementById('m-tala-video-view'),
   html:/tala video|export video/i.test(document.body.innerText), fn:[typeof talaExportVideo,typeof renderTalaVideoList,typeof openTalaVideoView], sub:RAGA_DRIVE_SUBFOLDERS.join('|')}));
 ok(!ui.btn && !ui.exp && !ui.list && !ui.modal,'no export or video-list UI',ui);
 ok(!ui.html,'no "tala video" wording left in the page');
 ok(ui.fn.every(t=>t==='undefined'),'export functions are gone',ui.fn);
 ok(!/Tala Videos/.test(ui.sub),'the Drive "Tala Videos" folder is no longer made',ui.sub);
 // the tala tab still plays
 const play=await p.evaluate(()=>typeof talaPlayTick+typeof talaClassicPlay+typeof talaManjiraPlay); ok(play==='functionfunctionfunction','tick sounds still there');
 // clean-up with a fake Drive
 const run=async(answer,folder)=>p.evaluate(async([answer,folder])=>{
  window.__calls=[]; window.__conf=0; window.confirm=()=>{ window.__conf++; return answer; };
  gToken='x'; talaVideoCleanupAsked=false;
  S.talaExports=[{id:'TALX001',title:'old'}]; S.seq.talaExport=3; S.meta.driveFolders={root:'ROOT'}; 
  await mediaPut('tala-video:TALX001', new Blob(['v']), {size:1});
  window.dFetch=async(url,opt)=>{ window.__calls.push((opt&&opt.method||'GET')+' '+url.replace('https://www.googleapis.com/drive/v3/','')+(opt&&opt.body?' '+opt.body:'')); 
    if(!opt) return {json:async()=>({files:folder?[{id:'FOLD1',name:'Tala Videos'}]:[]})}; return {json:async()=>({})}; };
  await talaVideoCleanup();
  return {calls:window.__calls.map(c=>c.replace(/%[0-9A-F]{2}/g,'·')), conf:window.__conf, exps:S.talaExports, seq:S.seq.talaExport, media: !!(await mediaGet('tala-video:TALX001'))};
 },[answer,folder]);
 let r=await run(false,true);
 ok(r.conf===1 && !r.calls.some(c=>c.startsWith('PATCH')) && r.exps && r.media,'Cancel: nothing is trashed or removed',r);
 r=await run(true,true);
 ok(r.conf===1 && r.calls.some(c=>/^PATCH files\/FOLD1 \{"trashed":true\}/.test(c)),'OK: the folder is moved to the Drive trash (not deleted)',r);
 ok(!r.calls.some(c=>c.startsWith('DELETE')),'nothing is permanently deleted');
 ok(r.exps===undefined && r.seq===undefined && r.media===false,'list and device copies are cleared',r);
 r=await run(true,false);
 ok(r.conf===0 && r.exps===undefined && !r.calls.some(c=>c.startsWith('PATCH')),'no folder in Drive: no question, leftovers cleared',r);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

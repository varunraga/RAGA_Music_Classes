// Recording volume curve (squared, 100 = loudest clean), "Volume you hear" independent of the recording volume, old settings converted
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500); const w=ms=>p.waitForTimeout(ms);
 // old saved settings are converted
 await p.evaluate(()=>{ localStorage.setItem('raga.recMix', JSON.stringify({recTanpuraVol:'18',recMetroVol:'60',recMonitorVol:'8',recMetroBpm:'80',recTpScale:'C'})); }); await p.reload(); await w(2500);
 await p.evaluate(()=>openRecordingCapture()); await w(400);
 const m=await p.evaluate(()=>({tp:$('#recTanpuraVol').value, mt:$('#recMetroVol').value, mon:$('#recMonitorVol').value, saved:JSON.parse(localStorage.getItem('raga.recMix')).v}));
 console.log(m); ok(m.tp==='42','old tanpura 18 -> 42 (same loudness)'); ok(m.mt==='100','old metronome 60 (was clipping) -> 100 = loudest clean'); ok(m.mon==='30' && m.saved===2,'hear volume reset to 30; settings marked converted');
 const lv=await p.evaluate(()=>{ const o={}; for(const v of [0,1,5,25,100]){ $('#recMetroVol').value=v; $('#recTanpuraVol').value=v; o[v]=[recMetroMixLevel(), recTpRecLevel()]; } return o; });
 console.log(lv); ok(lv[0][0]===0 && lv[0][1]===0,'0 is silent'); ok(lv[100][0]*0.9<=0.96 && lv[100][1]<=0.88+1e-9,'100 never goes over full scale'); ok(lv[1][0]*0.9<0.0002 && lv[1][1]<0.0002,'1 point is below -70 dB');
 // measure in the mix: recorded level vs recording volume, monitor level vs recording volume (should not depend on it)
 const r=await p.evaluate(async()=>{ const out={}; $('#recTanpuraToggle').checked=true; $('#recMetroToggle').checked=false;
  for(const [v,mon] of [[0,50],[1,50],[42,50],[100,50],[42,10]]){
   $('#recTanpuraVol').value=v; $('#recMonitorVol').value=mon;
   await recStartTanpuraMix(true);
   const an=tpCtx.createAnalyser(), an2=tpCtx.createAnalyser(); an.fftSize=an2.fftSize=2048; const src=tpCtx.createMediaStreamSource(recMixDest.stream); src.connect(an); recMonitorGain.connect(an2);
   let pk=0,pk2=0; const buf=new Float32Array(2048), t0=Date.now();
   while(Date.now()-t0<3000){ await new Promise(r=>setTimeout(r,40)); an.getFloatTimeDomainData(buf); for(const x of buf) pk=Math.max(pk,Math.abs(x)); an2.getFloatTimeDomainData(buf); for(const x of buf) pk2=Math.max(pk2,Math.abs(x)); }
   out[v+'/'+mon]={rec:+pk.toFixed(5), hear:+pk2.toFixed(5)}; recStopTanpuraMix(); src.disconnect(); }
  return out; });
 console.log(r);
 ok(r['0/50'].rec<1e-6 && r['0/50'].hear>0.01,'recording volume 0: nothing recorded, but you still hear it');
 ok(r['1/50'].rec<0.001,'recording volume 1: barely anything recorded');
 ok(r['100/50'].rec>r['42/50'].rec*2 && r['100/50'].rec<=1,'100 is louder than 42 and stays under full scale');
 ok(Math.abs(r['1/50'].hear-r['100/50'].hear)/r['100/50'].hear<0.2,'what you hear does not depend on the recording volume');
 ok(r['42/10'].hear < r['42/50'].hear*0.4,'what you hear follows Volume you hear');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

// Calibration: tempo guard, refuses unsteady/unusable results, remembers the tempo with the sync, warns on a very different tempo
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const ctx=await b.newContext({viewport:{width:390,height:900},permissions:['microphone']}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500); const w=ms=>p.waitForTimeout(ms);
 const setBpm=v=>p.evaluate(v=>{ const e=$('#recMetroBpm'); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); },v);
 await p.evaluate(()=>{ localStorage.clear(); openRecordingCapture(); $('#recMetroToggle').checked=true; $('#recMetroToggle').dispatchEvent(new Event('change',{bubbles:true})); $('#recMetroSyncFold').open=true; }); await w(400);
 // guard
 await setBpm(125); await p.evaluate(()=>recCalibrateSync()); await w(300);
 const m1=await p.evaluate(()=>({msg:$('#recMetroCalMsg').textContent, dis:$('#recMetroCalBtn').disabled, sync:$('#recMetroSync').value}));
 console.log(m1.msg); ok(/80 BPM or slower/.test(m1.msg) && !m1.dis && m1.sync==='0','125 BPM: refused, nothing changed');
 // remembers the tempo with the sync (slider change by hand at 70)
 await setBpm(70);
 await p.evaluate(()=>{ const e=$('#recMetroSync'); e.value=150; e.dispatchEvent(new Event('input',{bubbles:true})); });
 ok(await p.evaluate(()=>localStorage.getItem('raga.metroSyncBpm'))==='70','tempo saved with the sync (70)');
 ok(!await p.evaluate(()=>$('#recMetroTempoNote').offsetParent!==null),'no warning at the same tempo');
 await setBpm(80); ok(!await p.evaluate(()=>$('#recMetroTempoNote').offsetParent!==null),'no warning at 80 (10 BPM apart)');
 await setBpm(50); await w(100);
 const n=await p.evaluate(()=>({vis:$('#recMetroTempoNote').offsetParent!==null, t:$('#recMetroTempoNote').textContent}));
 console.log(n.t); ok(n.vis && /set at 70 BPM/.test(n.t) && /At 50 BPM/.test(n.t),'warning at 50 BPM names both tempos');
 // profile stores tempo
 await p.evaluate(()=>{ recProf.list.push({id:'t1',name:'Test earphones',ms:150,bpm:100}); recProf.last='t1'; recProfRender(); recProfApply(); }); await w(100);
 ok(await p.evaluate(()=>$('#recMetroTempoNote').textContent.includes('100 BPM')),'a profile warns using its own tempo');
 await p.evaluate(()=>{ const e=$('#recMetroSync'); e.value=160; e.dispatchEvent(new Event('input',{bubbles:true})); });
 ok(await p.evaluate(()=>recProf.list.find(x=>x.id==='t1').bpm)===50,'adjusting the sync updates the profile tempo');
 // real calibration run with the fake mic (claps are not real): must finish without error and never save a bad number
 await setBpm(80); const before=await p.evaluate(()=>$('#recMetroSync').value);
 await p.evaluate(()=>{ window.__cal=recCalibrateSync(); }); await w(22000);
 const c=await p.evaluate(()=>({msg:$('#recMetroCalMsg').textContent, dis:$('#recMetroCalBtn').disabled, sync:$('#recMetroSync').value}));
 console.log(c); ok(!c.dis && c.msg.length>10,'calibration finished with a message');
 ok(/Done at 80 BPM|nothing was saved|Could not hear/.test(c.msg),'message is one of the new ones');
 if(!/Done/.test(c.msg)) ok(c.sync===before,'when refused, the saved sync is untouched');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

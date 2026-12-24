// Studio and Synth keep separate volumes; Now card Tanpura button matches the Pa/Ma/Sa chips. node tests/tanpura_vol_per_source_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+process.argv[2]+'/index.html'); await p.waitForTimeout(2500);
 const v=()=>p.evaluate(()=>$('#tpVol').value);
 const setSrc=async s=>{ await p.evaluate(s=>{ $('#tpSource').value=s; $('#tpSource').dispatchEvent(new Event('change')); },s); await p.waitForTimeout(300); };
 await p.evaluate(()=>{ window.tpStudioAvailableFor=()=>true; S.meta.tpPrefs={}; delete S.meta.tpPrefs.vol; $('#tpTuning').value='pa'; tpVolLoaded=null; tpVolSync(true); });
 await setSrc('synth'); ok(await v()==='70','Synth starts at 70',await v());
 await setSrc('studio');
 const studioOk=await p.evaluate(()=>tpShouldUseStudio()); // studio loops may be absent in the test profile
 if(studioOk){ ok(await v()==='60','Studio starts at 60',await v());
  await p.evaluate(()=>{ $('#tpVol').value=45; $('#tpVol').dispatchEvent(new Event('input',{bubbles:true})); });
  await setSrc('synth'); ok(await v()==='70','back on Synth: still 70',await v());
  await setSrc('studio'); ok(await v()==='45','back on Studio: its own 45 is remembered',await v());
 } else console.log('SKIP studio part: studio recording not available in test profile');
 await p.evaluate(()=>{ $('#tpSource').value='synth'; $('#tpSource').dispatchEvent(new Event('change')); $('#tpVol').value=33; $('#tpVol').dispatchEvent(new Event('input',{bubbles:true})); });
 ok(await p.evaluate(()=>S.meta.tpPrefs.volSynth===33),'Synth level saved separately');
 // Now card button size
 await p.evaluate(()=>{ const t=new Date(Date.now()+10*60000), hm=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
  S.students.push({id:'sT',name:'Test Stu',type:'personal',active:true,createdAt:Date.now(),shruti:{pitch:'C',tuning:'pa'}});
  S.classes.push({cid:'t1',date:dstr(new Date()),time:hm,kind:'personal',studentIds:['sT'],att:{sT:'Scheduled'},dur:30,mode:'Online',link:'https://x.y/z'}); renderAll(); renderJoinCard(); });
 await p.waitForTimeout(400);
 const m=await p.evaluate(()=>{ const q=s=>{const r=document.querySelector(s).getBoundingClientRect(); return {h:Math.round(r.height),w:Math.round(r.width),fs:getComputedStyle(document.querySelector(s)).fontSize}}; return {chip:q('#joinCard .card-str button'), tp:q('#joinCard .tp-shruti-btn')}; });
 ok(m.chip.h===m.tp.h && m.chip.fs===m.tp.fs,'Tanpura button same height and font as chips',m);
 await p.locator('#joinCard .card-tp').scrollIntoViewIfNeeded(); await p.screenshot({path:'/tmp/mx/tp_btn.png'});
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

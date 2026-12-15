// New recording: tanpura Listen button, and scale / volumes / tempo remembered from last time
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const ctx=await b.newContext({viewport:{width:390,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
 const w=ms=>p.waitForTimeout(ms);
 // 1. defaults, then change and see it saved
 await p.evaluate(()=>{ localStorage.removeItem('raga.recMix'); openRecordingCapture(); }); await w(400);
 const d0 = await p.evaluate(()=>({vol:$('#recTanpuraVol').value,bpm:$('#recMetroBpm').value}));
 await p.evaluate(()=>{ const set=(id,v)=>{ const e=$('#'+id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); };
   set('recTpScale','D'); set('recTpTuning','ma'); set('recTanpuraVol','37'); set('recMonitorVol','21'); set('recMetroBpm','96'); set('recMetroVol','44'); set('recMetroSound','high'); set('recMetroMonVol','33'); });
 const saved = await p.evaluate(()=>JSON.parse(localStorage.getItem('raga.recMix')));
 ok(saved && saved.recTpScale==='D' && saved.recTanpuraVol==='37' && saved.recMetroBpm==='96' && saved.recMetroVol==='44' && saved.recMetroSound==='high','changes are saved ('+JSON.stringify(saved)+')');
 // 2. reload: values come back; switches still off
 await p.reload(); await p.waitForTimeout(2500);
 await p.evaluate(()=>openRecordingCapture()); await w(500);
 const r = await p.evaluate(()=>({scale:$('#recTpScale').value,tun:$('#recTpTuning').value,vol:$('#recTanpuraVol').value,mon:$('#recMonitorVol').value,bpm:$('#recMetroBpm').value,bpmNum:$('#recMetroBpmNum').value,mvol:$('#recMetroVol').value,snd:$('#recMetroSound').value,mmon:$('#recMetroMonVol').value,tog:$('#recTanpuraToggle').checked,mtog:$('#recMetroToggle').checked}));
 console.log(d0, r);
 ok(d0.bpm==='80','first time: tempo default 80');
 ok(r.scale==='D'&&r.tun==='ma'&&r.vol==='37'&&r.mon==='21'&&r.bpm==='96'&&r.bpmNum==='96'&&r.mvol==='44'&&r.snd==='high'&&r.mmon==='33','all settings restored on the next open');
 ok(!r.tog && !r.mtog,'Tanpura and Metronome switches still start off');
 // 3. Listen
 const hidden = await p.evaluate(()=>getComputedStyle($('#recTpListen')).display==='none' || $('#recTpListen').offsetParent===null);
 ok(hidden,'Listen hidden while the tanpura switch is off');
 await p.evaluate(()=>{ $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change',{bubbles:true})); }); await w(300);
 await p.click('#recTpListen'); await w(1500);
 const on = await p.evaluate(()=>({txt:$('#recTpListen').textContent, playing: !!recTpPrev, ctxState: tpCtx && tpCtx.state}));
 ok(/Stop/.test(on.txt) && on.playing,'Listen starts and the button reads Stop ('+JSON.stringify(on)+')');
 await p.screenshot({path:'/tmp/nc/rec-listen.png'});
 await p.evaluate(()=>{ const e=$('#recTpScale'); e.value='E'; e.dispatchEvent(new Event('change',{bubbles:true})); }); await w(800);
 ok(await p.evaluate(()=>!!recTpPrev && /Stop/.test($('#recTpListen').textContent)),'changing the scale while playing keeps it playing');
 await p.click('#recTpListen'); await w(200);
 ok(await p.evaluate(()=>!recTpPrev && /Listen/.test($('#recTpListen').textContent)),'Stop stops it');
 await p.click('#recTpListen'); await w(800);
 await p.evaluate(()=>{ $('#recTanpuraToggle').checked=false; $('#recTanpuraToggle').dispatchEvent(new Event('change',{bubbles:true})); }); await w(900);
 ok(await p.evaluate(()=>!recTpPrev),'switching the tanpura off stops it');
 await p.evaluate(()=>{ $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change',{bubbles:true})); }); await w(200);
 await p.click('#recTpListen'); await w(600);
 await p.evaluate(()=>closeModal('m-recording-capture')); await w(900);
 ok(await p.evaluate(()=>!recTpPrev),'closing the pop-up stops it');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

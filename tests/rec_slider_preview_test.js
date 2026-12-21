// Moving an "Under my voice" slider plays that sound at the level it will have in the recording, follows the slider, and stops by itself. node tests/rec_slider_preview_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const p=await (await b.newContext({viewport:{width:390,height:900},permissions:['microphone']})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ goStudio('recordings'); }); await p.waitForTimeout(400); await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 await p.evaluate(()=>{ S.meta.tanpuraStudioLoops={}; $('#recTpScale').value='C'; $('#recTpTuning').value='pa';
  $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change')); $('#recMetroToggle').checked=true; $('#recMetroToggle').dispatchEvent(new Event('change')); $('#recMetroBpm').value=120; $('#recTanpuraVol').value=70; $('#recMetroVol').value=75;
  recEnsureTpCtx(); window.__an=tpCtx.createAnalyser(); window.__an.fftSize=2048; const oc=AudioNode.prototype.connect; AudioNode.prototype.connect=function(d,...a){ if(d===tpCtx.destination && this!==window.__an) oc.call(this,window.__an); return oc.call(this,d,...a); };
  window.__avg=async()=>{ let s=0; for(let i=0;i<40;i++){ const f=new Float32Array(2048); window.__an.getFloatTimeDomainData(f); let e=0; for(const x of f) e+=x*x; s+=e/2048; await new Promise(r=>setTimeout(r,40)); } return 10*Math.log10(Math.max(s/40,1e-12)); };
  window.__lvl=()=>{ const f=new Float32Array(2048); let s=0,c=0; for(let k=0;k<6;k++){ window.__an.getFloatTimeDomainData(f); for(const x of f){ s+=x*x; c++; } } return 10*Math.log10(Math.max(s/c,1e-12)); }; });
 ok(await p.evaluate(()=>!document.querySelector('#rsDuckRow')),'the "keep the tanpura out of the way" switch is gone');
 // a program setting the value does not make a sound
 await p.evaluate(()=>{ $('#recTanpuraVol').value=60; $('#recTanpuraVol').dispatchEvent(new Event('input',{bubbles:true})); }); await p.waitForTimeout(1200);
 ok(await p.evaluate(()=>window.__lvl())<-90,'setting the slider by code is silent');
 // the user moves the tanpura slider
 await p.evaluate(()=>{ $('#recTanpuraVol').value=70; }); await p.focus('#recTanpuraVol'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1800);
 const v71=await p.evaluate(async()=>({v:+$('#recTanpuraVol').value,l:await window.__avg()})); console.log(JSON.stringify(v71));
 ok(v71.l>-45 && v71.l<-22,'tanpura plays while moving the slider ('+v71.l.toFixed(1)+' dB, level it will have in the recording)');
 for(let i=0;i<30;i++) await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300);
 const v41=await p.evaluate(async()=>({v:+$('#recTanpuraVol').value,l:await window.__avg()})); console.log(JSON.stringify(v41));
 const drop=v71.l-v41.l; ok(drop>9 && drop<15,'moving the slider down 30 steps makes it about 12 dB quieter ('+drop.toFixed(1)+')');
 await p.waitForTimeout(3300); ok(await p.evaluate(()=>window.__lvl())<-90,'it stops by itself a moment after you let go');
 // metronome: ticks heard
 await p.focus('#recMetroVol'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
 const peak=await p.evaluate(async()=>{ let mx=-200; for(let i=0;i<40;i++){ mx=Math.max(mx,window.__lvl()); await new Promise(r=>setTimeout(r,40)); } return mx; });
 ok(peak>-45,'metronome ticks are heard while moving its slider ('+peak.toFixed(1)+' dB)'); await p.waitForTimeout(3000);
 ok(await p.evaluate(()=>window.__lvl())<-90,'ticks stop by themselves');
 // the +/- buttons also play; the slider at minimum is silent
 await p.evaluate(()=>{ $('#recTanpuraVol').value=5; }); await p.click('#recTanpuraVolDown'); await p.waitForTimeout(1200);
 ok(await p.evaluate(()=>+$('#recTanpuraVol').value)===0 && await p.evaluate(()=>window.__lvl())<-80,'at the lowest setting it is silent');
 await p.evaluate(()=>{ $('#recTanpuraVol').value=70; }); await p.click('#recTanpuraVolUp'); await p.waitForTimeout(1500); ok(await p.evaluate(()=>window.__lvl())>-50,'the + button plays it too');
 // starting a take stops the preview
 await p.click('#recMicBtn'); await p.waitForTimeout(1500); ok(await p.evaluate(()=>!rsPrev.tp && !rsPrev.mt),'starting a recording stops the preview'); await p.click('#recStopBtn'); await p.waitForTimeout(1000);
 // a finger on a phone: tapping the slider and gliding it both play, even on a slow phone
 { const ctx2=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true,permissions:['microphone']}); const q=await ctx2.newPage(); const cdp=await ctx2.newCDPSession(q); await cdp.send('Emulation.setCPUThrottlingRate',{rate:6});
  await q.goto('http://localhost:'+port+'/index.html'); await q.waitForTimeout(3000); await q.evaluate(()=>{ goStudio('recordings'); }); await q.waitForTimeout(400); await q.evaluate(()=>openRecordingCapture()); await q.waitForTimeout(500);
  await q.evaluate(()=>{ S.meta.tanpuraStudioLoops={}; $('#recTpScale').value='C'; $('#recTpTuning').value='pa'; $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change')); recEnsureTpCtx(); window.__an=tpCtx.createAnalyser(); const oc=AudioNode.prototype.connect; AudioNode.prototype.connect=function(d,...a){ if(d===tpCtx.destination && this!==window.__an) oc.call(this,window.__an); return oc.call(this,d,...a); };
   window.__maxl=-200; const f=new Float32Array(2048); setInterval(()=>{ window.__an.getFloatTimeDomainData(f); let s=0; for(const x of f) s+=x*x; window.__maxl=Math.max(window.__maxl,10*Math.log10(Math.max(s/2048,1e-12))); },40); document.querySelector('#recTanpuraVol').scrollIntoView({block:'center'}); });
  await q.waitForTimeout(400); const bb=await q.locator('#recTanpuraVol').boundingBox(), y=bb.y+bb.height/2, x0=bb.x+bb.width*0.7, x1=bb.x+bb.width*0.4;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y}]}); await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await q.waitForTimeout(3500);
  const tap=await q.evaluate(()=>window.__maxl); ok(tap>-50,'a tap on the slider plays it, even on a slow phone ('+tap.toFixed(1)+' dB)');
  await q.waitForTimeout(3000); await q.evaluate(()=>{ window.__maxl=-200; });
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y}]}); for(let i=1;i<=8;i++){ await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/8,y}]}); await q.waitForTimeout(50); } await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await q.waitForTimeout(2000);
  const glide=await q.evaluate(()=>window.__maxl); ok(glide>-50,'gliding the slider with a finger plays it ('+glide.toFixed(1)+' dB)'); }
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

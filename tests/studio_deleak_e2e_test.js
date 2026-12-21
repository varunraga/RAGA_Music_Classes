// A real recording where the earphone sound leaks into the mic (simulated inside the page on the same audio clock): the app records what the earphones played,
// takes that leak out of the voice, and the Studio Mix switch turns it on and off. node tests/studio_deleak_e2e_test.js <port> <voice.wav>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const [port,wav]=[process.argv[2],process.argv[3]];
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav,'--autoplay-policy=no-user-gesture-required']});
 const p=await (await b.newContext({viewport:{width:390,height:900},permissions:['microphone']})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{ window.__gum=[]; const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async c=>{ window.__gum.push(JSON.stringify(c)); const st=await o(c); if(!c.audio) return st;
   recEnsureTpCtx(); const ctx=tpCtx, src=ctx.createMediaStreamSource(st), dest=ctx.createMediaStreamDestination(); src.connect(dest);
   // the earphone sound reaching the mic: 140 ms later, a little smeared and toned down, at a low level
   const hook=(node)=>{ const d=ctx.createDelay(1); d.delayTime.value=0.14; const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=3000; const hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=120; const g=ctx.createGain(); g.gain.value=window.__leakGain; node.connect(d); d.connect(lp); lp.connect(hp); hp.connect(g); g.connect(dest); };
   const seen=new Set(); const iv=setInterval(()=>{ for(const nm of ['recMonitorGain','recMetroMon']){ let node=null; try{ node=eval(nm); }catch(e){} if(node && !seen.has(node)){ seen.add(node); hook(node); } } },10); setTimeout(()=>clearInterval(iv),60000);
   return dest.stream; }; });
 await p.addInitScript(()=>{ window.__leakGain=25; });
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ goStudio('recordings'); }); await p.waitForTimeout(400); await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 await p.evaluate(()=>{ resetCaptureUI(); S.meta.tanpuraStudioLoops={}; $('#recTpScale').value='C'; $('#recTpTuning').value='pa'; $('#recHeadphonesToggle').checked=true; $('#recHeadphonesToggle').dispatchEvent(new Event('change'));
  $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change')); $('#recMuteSpeakerToggle').checked=true; $('#recTanpuraVol').value=0; });
 await p.click('#recMicBtn'); await p.waitForTimeout(14000); await p.click('#recStopBtn');
 await p.waitForFunction(()=>typeof rsState!=='undefined' && rsState && rsState.mix && !rsBusy,null,{timeout:90000}); await p.waitForTimeout(500);
 const st=await p.evaluate(()=>({ref:!!rsState.ref, refPeak:rsState.ref?rsPeak(rsState.ref):0, dl:!!rsState.dl, info:rsState.dlInfo, deleak:rsState.p.deleak, rowShown:getComputedStyle(document.querySelector('#rsDeleakRow')).display!=='none', txt:$('#rsStatus').textContent, dbg:window.__dlDbg, ec:(window.__gum.filter(g=>/echoCancellation/.test(g)).pop()||'')}));
 console.log(JSON.stringify(st));
 if(process.env.DUMP){ const d=await p.evaluate(()=>{ const f=a=>{ const u=new Uint8Array(a.buffer); let s=''; for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode.apply(null,u.subarray(i,i+8192)); return btoa(s); }; return {v:f(rsState.voice), r:f(rsState.ref), sr:rsState.sr}; }); require('fs').writeFileSync('/tmp/mx/e2e_dump.json', JSON.stringify(d)); }
 ok(st.ref && st.refPeak>0.001,'the app recorded what the earphones played',st);
 ok(/"echoCancellation":false/.test(st.ec),'phone echo removal stayed off (voice untouched)',st.ec);
 ok(st.rowShown && st.deleak===true,'the Studio Mix switch shows and is on by default');
 ok(st.dl && st.info && st.info.dropDb>10,'the leak was found and removed',st.info);
 ok(st.info && Math.abs(st.info.lagMs-140)<45,'the earphone-to-mic delay was found (about 140 ms plus the phone latency)',st.info);
 ok(/leaked into the mic/.test(st.txt),'the panel says what was taken out',st.txt);
 const gap=()=>p.evaluate(()=>{ const d=rsState.mix.getChannelData(0), v=rsState.voice, sr=rsState.mix.sampleRate, w=Math.round(sr*0.1); let vm=0; const r=[]; for(let i=0;i+w<d.length;i+=w){ let s=0,t=0; for(let j=0;j<w;j++){ s+=d[i+j]**2; t+=v[i+j]**2; } r.push([Math.sqrt(s/w),Math.sqrt(t/w)]); if(r[r.length-1][1]>vm) vm=r[r.length-1][1]; }
   const g=r.filter(x=>x[1]<vm*0.12).map(x=>x[0]), s=r.filter(x=>x[1]>vm*0.5).map(x=>x[0]); const a=q=>Math.sqrt(q.reduce((x,y)=>x+y*y,0)/q.length); return {gap:20*Math.log10(a(g)), sung:20*Math.log10(a(s)), n:g.length}; });
 await p.evaluate(()=>{ window.__m0=rsState.mix; $('#rsTp').value=0; $('#rsMt').value=0; $('#rsTp').dispatchEvent(new Event('input')); }); await p.waitForFunction(()=>!rsBusy && rsState.p.tpV===0 && rsState.mix!==window.__m0,null,{timeout:90000}); await p.waitForTimeout(400);
 const on=await gap();
 if(process.env.SHOT){ await p.evaluate(()=>document.querySelector('#recStudioPanel').scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({path:process.env.SHOT}); }
 await p.evaluate(()=>{ window.__m0=rsState.mix; $('#rsDeleak').checked=false; $('#rsDeleak').dispatchEvent(new Event('change')); }); await p.waitForFunction(()=>!rsBusy && rsState.p.deleak===false && rsState.mix!==window.__m0,null,{timeout:90000}); await p.waitForTimeout(400);
 const off=await gap(); console.log(JSON.stringify({on,off}));
 ok(on.n>5,'there are quiet gaps to measure ('+on.n+')');
 ok((off.gap-off.sung)-(on.gap-on.sung)>3,'with the switch on the leaked sound in the gaps sits 3 dB or more lower relative to the voice',[off.gap-off.sung,on.gap-on.sung]);
 ok(Math.abs(on.sung-off.sung)<3,'the voice keeps its loudness',[on.sung,off.sung]);
 await p.evaluate(()=>{ $('#rsTp').value=20; $('#rsTp').dispatchEvent(new Event('input')); }); await p.waitForTimeout(800); await p.waitForFunction(()=>!rsBusy,null,{timeout:90000});
 ok(await p.evaluate(()=>!!rsState.mix && rsState.info.tpDb!==null),'the sliders still work after the leak removal');
 ok(errs.length===0,'no page errors '+errs.join('|')); await b.close(); process.exit(bad); })();

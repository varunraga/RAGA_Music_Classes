// A take whose mic picked up the earphone drone and hiss: echo cancellation is asked for (even with wired earphones), the noise reduction takes the leak out of the gaps, and the panel warns. node tests/studio_leak_e2e_test.js <port> <leak.wav>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const [port,wav]=[process.argv[2],process.argv[3]]; const ecOn=process.argv[4]==='ec';
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav,'--autoplay-policy=no-user-gesture-required']});
 const p=await (await b.newContext({viewport:{width:390,height:900},permissions:['microphone']})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{ window.__gum=[]; const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia=c=>{ window.__gum.push(JSON.stringify(c)); return o(c); }; });
 await p.addInitScript(e=>{ window.__ec=e; },ecOn);
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ goStudio('recordings'); }); await p.waitForTimeout(400); await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 await p.evaluate(()=>{ resetCaptureUI(); S.meta.tanpuraStudioLoops={}; $('#recTpScale').value='C'; $('#recTpTuning').value='pa'; $('#recHeadphonesToggle').checked=true; $('#recHeadphonesToggle').dispatchEvent(new Event('change')); $('#recEchoToggle').checked=(window.__ec===true);
  $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change')); $('#recMuteSpeakerToggle').checked=true; $('#recTanpuraVol').value=0; });
 await p.click('#recMicBtn'); await p.waitForTimeout(12000); await p.click('#recStopBtn');
 await p.waitForFunction(()=>typeof rsState!=='undefined' && rsState && rsState.mix && !rsBusy,null,{timeout:60000}); await p.waitForTimeout(500);
 const gums=await p.evaluate(()=>window.__gum); const rec=gums.filter(g=>/echoCancellation/.test(g)).pop()||'';
 ok(ecOn ? /"echoCancellation":true/.test(rec) : /"echoCancellation":false/.test(rec), ecOn ? 'wired earphones with Phone echo removal turned on: echo cancellation requested' : 'wired earphones, switch left off: echo cancellation NOT requested (the voice stays untouched)',rec);
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#recEchoRow')).display!=='none'),'the Phone echo removal switch shows with wired earphones');
 const gap=()=>p.evaluate(()=>{ const d=rsState.mix.getChannelData(0), v=rsState.voice, sr=rsState.mix.sampleRate, w=Math.round(sr*0.1); let vm=0; const r=[]; for(let i=0;i+w<d.length;i+=w){ let s=0,t=0; for(let j=0;j<w;j++){ s+=d[i+j]**2; t+=v[i+j]**2; } r.push([Math.sqrt(s/w),Math.sqrt(t/w)]); vm=Math.max(vm,Math.sqrt(t/w)); }
   const g=r.filter(x=>x[1]<vm*0.25).map(x=>x[0]), s=r.filter(x=>x[1]>vm*0.5).map(x=>x[0]); const a=q=>Math.sqrt(q.reduce((x,y)=>x+y*y,0)/q.length); return {gap:20*Math.log10(a(g)), sung:20*Math.log10(a(s)), n:g.length}; });
 const on=await gap(); await p.evaluate(()=>{ $('#rsPolish').checked=false; $('#rsPolish').dispatchEvent(new Event('change')); }); await p.waitForFunction(()=>!rsBusy && rsState.p.polish===false,null,{timeout:60000}); await p.waitForTimeout(400);
 const off=await gap(); console.log(JSON.stringify({on,off}));
 ok(on.n>5,'there are quiet gaps to measure ('+on.n+')');
 ok((off.gap-off.sung)-(on.gap-on.sung)>4,'the leaked drone and hiss in the gaps sit at least 4 dB lower relative to the voice (the finished mix also holds its own tanpura there)',[off.gap-off.sung,on.gap-on.sung]);
 await p.evaluate(()=>{ $('#rsPolish').checked=true; $('#rsPolish').dispatchEvent(new Event('change')); }); await p.waitForFunction(()=>!rsBusy && rsState.p.polish===true,null,{timeout:60000});
 const txt=await p.evaluate(()=>$('#rsStatus').textContent); ok(/reaching the mic/.test(txt),'panel warns that the earphone sound is reaching the mic',txt);
 // original voice switch: only changes what you hear, the saved recording stays the mix
 const before=await p.evaluate(()=>({src:$('#recPreviewAudio').src, blob:recBlob.size}));
 await p.evaluate(()=>{ $('#rsOrig').checked=true; $('#rsOrig').dispatchEvent(new Event('change')); }); await p.waitForTimeout(400);
 const mid=await p.evaluate(()=>({src:$('#recPreviewAudio').src, blob:recBlob.size, orig:rsState.orig, ob:rsState.origBlob&&rsState.origBlob.size}));
 ok(mid.src!==before.src && mid.orig===true && mid.blob===before.blob && mid.ob>1000,'Hear my original voice swaps what plays but the recording to keep is still the mix',[before,mid]);
 await p.evaluate(()=>{ $('#rsOrig').checked=false; $('#rsOrig').dispatchEvent(new Event('change')); }); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!rsState.orig),'switching back plays the mix again');
 ok(errs.length===0,'no page errors '+errs.join('|')); await b.close(); process.exit(bad); })();

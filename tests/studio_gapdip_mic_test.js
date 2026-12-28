// Gap-only cleanup in Studio Mix (never changes what is sung) and the Microphone choice. node tests/studio_gapdip_mic_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']}); const ctx=await b.newContext({viewport:{width:390,height:800},permissions:['microphone']}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 // ---- gap-only cleanup
 const r=await p.evaluate(()=>{
   const sr=44100, n=sr*8, x=new Float32Array(n);
   const sing=[[1.0,2.5],[3.2,5.0],[5.6,7.5]];   // seconds: three phrases; the middle one is a held note on exactly the leaking frequency
   for(let i=0;i<n;i++){ const t=i/sr; x[i]=0.012*Math.sin(2*Math.PI*196*t)+0.004*Math.sin(2*Math.PI*392*t); }   // tanpura leak all the time
   sing.forEach(([a,c],k)=>{ for(let i=Math.round(a*sr);i<Math.round(c*sr);i++){ const t=i/sr, env=Math.min(1,(t-a)/0.02)*Math.min(1,(c-t)/0.25); x[i]+=env*0.3*Math.sin(2*Math.PI*(k===1?196:330)*t+k); } });
   const y=rsGapDip(x,sr,18), rms=(a,s0,s1)=>{ let q=0; const i0=Math.round(s0*sr), i1=Math.round(s1*sr); for(let i=i0;i<i1;i++) q+=a[i]*a[i]; return Math.sqrt(q/(i1-i0)); };
   const db=v=>20*Math.log10(v);
   return {gapDrop:db(rms(x,0.1,0.8))-db(rms(y,0.1,0.8)), gap2Drop:db(rms(x,2.9,3.1))-db(rms(y,2.9,3.1)),
     onset1:rms(y,1.0,1.03)/rms(x,1.0,1.03), onset2:rms(y,3.2,3.23)/rms(x,3.2,3.23), onset3:rms(y,5.6,5.63)/rms(x,5.6,5.63),
     held:rms(y,3.4,4.8)/rms(x,3.4,4.8), p1:rms(y,1.1,2.2)/rms(x,1.1,2.2), tail:rms(y,4.75,4.95)/rms(x,4.75,4.95), steady:(()=>{ const z=new Float32Array(sr*3); for(let i=0;i<z.length;i++) z[i]=0.1*Math.sin(2*Math.PI*200*i/sr); const w=rsGapDip(z,sr,14); let m=0; for(let i=0;i<z.length;i++) m=Math.max(m,Math.abs(w[i]-z[i])); return m; })()};
 });
 console.log(JSON.stringify(r));
 ok(r.gapDrop>17 && r.gap2Drop>15,'the leak between phrases is turned down by about 18 dB',[r.gapDrop,r.gap2Drop]);
 ok(r.onset1>0.97&&r.onset2>0.97&&r.onset3>0.97,'the first 30 ms of every note is kept whole',[r.onset1,r.onset2,r.onset3]);
 ok(r.held>0.999&&r.p1>0.999,'sung notes are not changed, even a held note on the tanpura\'s own pitch',[r.held,r.p1]);
 ok(r.tail>0.9,'the fading end of a held note is not cut',r.tail);
 ok(r.steady<1e-6,'a take with no clear gaps is left exactly as it was',r.steady);
 ok(await p.evaluate(()=>typeof rsDeleakRun==='undefined' && typeof rsNoiseReduce==='undefined' && !document.querySelector('#rsDeleak')),'echo-removal code and its switch are gone');
 // ---- microphone choice
 await p.evaluate(()=>{ window.__cons=[]; const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia=c=>{ window.__cons.push(JSON.stringify(c.audio)); return o(c); };
   navigator.mediaDevices.enumerateDevices=async()=>[{kind:'audioinput',deviceId:'default',label:'Default'},{kind:'audioinput',deviceId:'phoneMic',label:'Phone microphone'},{kind:'audioinput',deviceId:'btMic',label:'Nothing Ear (2024)'},{kind:'audiooutput',deviceId:'o1',label:'Speaker'}]; });
 await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 const opts=await p.evaluate(()=>[...document.querySelectorAll('#recMicSel option')].map(o=>o.textContent));
 ok(opts.join('|')==='Automatic|Default|Phone microphone|Nothing Ear (2024)','the sheet lists the phone\'s microphones (no speakers)',opts);
 await p.screenshot({path:'/tmp/mx/mic_sheet.png'});
 await p.selectOption('#recMicSel','phoneMic'); await p.waitForTimeout(200);
 ok(await p.evaluate(()=>localStorage.getItem('raga.recMicId')==='phoneMic' && !document.getElementById('recEchoRow')),'the choice is remembered; there is no Phone echo removal switch any more');
 await p.evaluate(()=>{ $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change',{bubbles:true})); });
 await p.evaluate(()=>{ $('#recMicBtn').click(); }); await p.waitForTimeout(2500);
 const c1=await p.evaluate(()=>window.__cons.slice());
 ok(c1.length>=1 && /"deviceId":\{"exact":"phoneMic"\}/.test(c1[0]) && /"echoCancellation":false/.test(c1[0]),'recording asks for exactly the chosen mic, without forcing the phone\'s echo cancelling on',c1[0]);
 await p.evaluate(()=>{ try{ $('#recStopBtn').click(); }catch(e){} }); await p.waitForTimeout(2500);
 // reopen: remembered
 await p.evaluate(()=>{ closeModal('m-recording-capture'); }); await p.waitForTimeout(300); await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 ok(await p.evaluate(()=>$('#recMicSel').value==='phoneMic'),'the choice is still selected next time');
 // one mic only: honest note
 await p.evaluate(()=>{ navigator.mediaDevices.enumerateDevices=async()=>[{kind:'audioinput',deviceId:'default',label:'Default'}]; return recMicRefresh(); }); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>/only one microphone/.test($('#recMicNote').textContent) && $('#recMicSel').value===''),'with one mic the sheet says so and falls back to Automatic');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

// New recording: "Recorded with my voice" / "Only I hear it" for Tanpura and Metronome, state-aware notes
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const ctx=await b.newContext({viewport:{width:390,height:900},permissions:['microphone']}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{ window.__mr=[]; const MR=window.MediaRecorder; window.MediaRecorder=function(st,o){ const r=new MR(st,o); window.__mr.push({tracks:st.getAudioTracks().length,id:st.id}); return r; }; window.MediaRecorder.prototype=MR.prototype; window.MediaRecorder.isTypeSupported=MR.isTypeSupported.bind(MR); });
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500); const w=ms=>p.waitForTimeout(ms);
 const T=(id,on)=>p.evaluate(([id,on])=>{ const e=$('#'+id); e.checked=on; e.dispatchEvent(new Event('change',{bubbles:true})); },[id,on]);
 const vis=id=>p.evaluate(id=>{ const e=$('#'+id); return !!e && e.offsetParent!==null; },id);
 const txt=id=>p.evaluate(id=>$('#'+id).textContent,id);
 await p.evaluate(()=>{ localStorage.removeItem('raga.recMix'); try{closeAllModals&&closeAllModals();}catch(e){} openRecordingCapture(); }); await w(500);
 // 1. mixed mode notes make sense in each state
 await T('recTanpuraToggle',true); await T('recMetroToggle',true); await w(200);
 ok(await vis('recTpModeSeg') && await vis('recMetroModeSeg'),'both cards show the two-way choice');
 ok(await vis('recTanpuraVolField') && await vis('recMetroVolRow') && !await vis('recTpListenField'),'mixed: Recording volume rows shown');
 console.log(await txt('recMonitorVolNote')); console.log(await txt('recMetroNote'));
 ok(/speaker at this level.*added to the recording/.test(await txt('recMonitorVolNote')),'tanpura note (switch off) says what happens');
 ok(/from the speaker, and they are also added/.test(await txt('recMetroNote')),'metronome note (switch off) says what happens');
 await T('recMuteSpeakerToggle',true); await T('recMetroMuteSpk',true); await w(200);
 ok(/speaker is silent.*only added to the recording/.test(await txt('recMonitorVolNote')),'tanpura note (muted)');
 ok(/speaker is silent.*only added to the recording/.test(await txt('recMetroNote')),'metronome note (muted)');
 await T('recMuteSpeakerToggle',false); await T('recMetroMuteSpk',false);
 // 2. choose Only I hear it
 await p.click('#recTpModeSeg button[data-m=listen]'); await p.click('#recMetroModeSeg button[data-m=listen]'); await w(300);
 ok(await p.evaluate(()=>recTpMode()==='listen' && recMetroModeV()==='listen'),'both set to Only I hear it');
 ok(!await vis('recTanpuraVolField') && !await vis('recMonitorVolField') && await vis('recTpListenField'),'tanpura: recording volume + mute hidden, listen volume shown');
 ok(!await vis('recMetroVolRow') && !await vis('recMetroMuteRow') && await vis('recMetroMonRow'),'metronome: recording volume + mute hidden, volume you hear shown');
 await p.screenshot({path:'/tmp/nc/rec-listen-only.png',fullPage:true});
 // remembered
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('raga.recMix')));
 ok(saved.recTpMode==='listen' && saved.recMetroMode==='listen','choice saved');
 await p.reload(); await w(2500); await p.evaluate(()=>openRecordingCapture()); await w(500);
 ok(await p.evaluate(()=>recTpMode()==='listen' && recMetroModeV()==='listen'),'choice restored after reload');
 await T('recTanpuraToggle',true); await T('recMetroToggle',true); await w(200);
 ok(await vis('recTpListenField') && !await vis('recMetroVolRow'),'layout restored too');
 // 3. record: nothing mixed, one recorder, raw mic stream
 await p.evaluate(()=>{ window.__mr.length=0; });
 await p.click('#recMicBtn'); await w(2500);
 const st=await p.evaluate(()=>({rec:recRecorder&&recRecorder.state, mr:window.__mr.length, mix:!!recMixBus, mixDest:!!recMixDest, tp:!!recTpPrev, tpCtx:tpCtx&&tpCtx.state, ls:document.querySelector('#recMetroListen').classList.contains('on'), ec:recStream&&recStream.getAudioTracks()[0].getSettings().echoCancellation}));
 console.log(st);
 ok(st.rec==='recording','recording started');
 ok(st.mr===1,'only ONE recorder (no mix, no backup copy)');
 ok(!st.mix && !st.mixDest,'no mix engine created, nothing connected to the recording');
 ok(st.tp && st.ls,'tanpura and ticks are playing for the singer');
 await p.click('#recStopBtn'); await w(1500);
 const after=await p.evaluate(()=>({tp:!!recTpPrev, ls:document.querySelector('#recMetroListen').classList.contains('on')}));
 ok(!after.tp && !after.ls,'both stop when the take ends');
 // 4. mixed mode still mixes
 await p.evaluate(()=>{ resetCaptureUI&&resetCaptureUI(); });
 await p.evaluate(()=>{ $('#recTpMode').value='mix'; $('#recMetroMode').value='mix'; recSyncTanpuraControls(); window.__mr.length=0; }); await w(300);
 await p.click('#recMicBtn'); await w(2500);
 const m=await p.evaluate(()=>({rec:recRecorder&&recRecorder.state, mr:window.__mr.length, mix:!!recMixBus, ls:!!rsLive}));
 console.log(m); ok(m.rec==='recording' && m.mr===1 && m.ls,'mixed mode: studio mix capture + plain-mic safety copy');
 await p.click('#recStopBtn'); await w(1500);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

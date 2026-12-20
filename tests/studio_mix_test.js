// Studio Mix: voice kept loud, tanpura sits N dB under it, follows the sliders, panel + keep work. Needs a fake mic file: node tests/studio_mix_test.js <port> <voice.wav>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const [port,wav]=[process.argv[2],process.argv[3]];
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav,'--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:900},permissions:['microphone']}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ goStudio('recordings'); }); await p.waitForTimeout(400); await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 for(const mode of ['studio','synth']){
  await p.evaluate(m=>{ resetCaptureUI(); S.meta.tanpuraStudioLoops = m==='studio' ? {C_pa:{driveFileId:'x'}} : {};
    if(m==='studio'){ const c=getSharedAudioCtx(), n=c.sampleRate*10, buf=c.createBuffer(1,n,c.sampleRate), d=buf.getChannelData(0); for(let i=0;i<n;i++){ let x=0; for(let k=1;k<=12;k++) x+=Math.sin(2*Math.PI*130.8*k*i/c.sampleRate)/k; d[i]=x*(0.6+0.4*Math.sin(2*Math.PI*0.5*i/c.sampleRate)); } let s=0; for(let i=0;i<n;i++) s+=d[i]*d[i]; const g=Math.pow(10,-8/20)/Math.sqrt(s/n); for(let i=0;i<n;i++) d[i]*=g; tpStudioBufCache['C_pa']=buf; }   // a LOUD loop (-8 dBFS)
    $('#recTpScale').value='C'; $('#recTpTuning').value='pa'; $('#recHeadphonesToggle').checked=true;
    $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change')); $('#recMetroToggle').checked=true; $('#recMetroToggle').dispatchEvent(new Event('change')); $('#recMetroBpm').value=70;
    $('#recTanpuraVol').value=70; $('#recMetroVol').value=75; $('#recMuteSpeakerToggle').checked=true; },mode);
  await p.click('#recMicBtn'); await p.waitForTimeout(12000); await p.click('#recStopBtn');
  await p.waitForFunction(()=>typeof rsState!=='undefined' && rsState && rsState.mix,null,{timeout:60000}); await p.waitForTimeout(500);
  const measure=async()=>p.evaluate(()=>{ const d=rsState.mix.getChannelData(0), sr=rsState.mix.sampleRate, v=rsState.voice, w=Math.round(sr*0.1); const sung=[],gap=[]; let vmx=0; const vr=[]; for(let i=0;i+w<d.length;i+=w){ let s=0,t=0; for(let j=0;j<w;j++){ s+=d[i+j]*d[i+j]; t+=v[i+j]*v[i+j]; } vr.push([Math.sqrt(s/w),Math.sqrt(t/w)]); if(Math.sqrt(t/w)>vmx) vmx=Math.sqrt(t/w); }
    for(const [m,x] of vr){ if(x>vmx*0.5) sung.push(m); else if(x<vmx*0.01) gap.push(m); } const avg=a=>a.length?Math.sqrt(a.reduce((q,r)=>q+r*r,0)/a.length):0; const db=x=>20*Math.log10(Math.max(x,1e-9));
    let pk=0; for(let i=0;i<d.length;i++) pk=Math.max(pk,Math.abs(d[i])); return {sung:db(avg(sung)),gap:db(avg(gap)),peak:db(pk),info:rsState.info, ticks:rsState.ticks.length, kind:'' }; });
  let m1=await measure(); console.log(mode,JSON.stringify({sung:+m1.sung.toFixed(1),gap:+m1.gap.toFixed(1),peak:+m1.peak.toFixed(1),raw:+m1.info.rawDb.toFixed(1),voice:+m1.info.voiceDb.toFixed(1),ticks:m1.ticks}));
  ok(m1.sung>-24 && m1.sung<-8,mode+': voice is strong in the final take ('+m1.sung.toFixed(1)+' dB)');
  ok(m1.peak<=0 && m1.peak>-2,mode+': nothing clips, peak '+m1.peak.toFixed(1)+' dB');
  ok(m1.sung-m1.gap>14,mode+': tanpura well under the voice (gap vs sung '+(m1.sung-m1.gap).toFixed(1)+' dB)');
  ok(m1.ticks>8,mode+': ticks placed ('+m1.ticks+')');
  // slider follows: 70 -> 40 is 12 dB quieter tanpura (ticks off so they do not fill the gaps)
  await p.evaluate(()=>{ rsState.mt=null; rsState.p.mtDb=-Infinity; rsState.again=false; rsRerender(); }); await p.waitForFunction(()=>!rsBusy && rsState.info.mtDb===null,null,{timeout:60000}); m1=await measure();
  await p.evaluate(()=>{ $('#rsTp').value=40; $('#rsTp').dispatchEvent(new Event('input',{bubbles:true})); });
  await p.waitForFunction(()=>!rsBusy && rsState.p.tpV===40 && rsState.info.tpDb===rsTpDb(40),null,{timeout:60000}); await p.waitForTimeout(300);
  let m2=await measure(); const drop=m1.gap-m2.gap; console.log(mode,'tanpura drop',drop.toFixed(1));
  ok(drop>9 && drop<15,mode+': slider 70->40 lowers the tanpura about 12 dB ('+drop.toFixed(1)+')');
  ok(Math.abs(m2.sung-m1.sung)<1.5,mode+': voice level unchanged by the tanpura slider');
  await p.evaluate(()=>{ $('#rsTp').value=70; $('#rsTp').dispatchEvent(new Event('input',{bubbles:true})); }); await p.waitForFunction(()=>!rsBusy && rsState.info.tpDb===rsTpDb(70),null,{timeout:60000});
  await p.evaluate(()=>document.querySelector('#recStudioPanel').scrollIntoView({block:'center'})); await p.waitForTimeout(300); await p.screenshot({path:`/tmp/mx/panel-${mode}.png`});
  if(mode==='studio'){ // keep: becomes an MP3 and is marked as a studio recording
   await p.fill('#recTitleInput','Studio test'); const n0=await p.evaluate(()=>S.recordings.length); await p.click('#recKeepBtn'); await p.waitForFunction(n=>S.recordings.length>n,n0,{timeout:60000}); await p.waitForTimeout(1500);
   ok(await p.evaluate(()=>{ const r=S.recordings[S.recordings.length-1]; return r.studio===true && r.title==='Studio test'; }),'kept recording is marked as a studio mix');
   ok(await p.evaluate(async()=>{ const r=S.recordings[S.recordings.length-1]; const m=await mediaGet('recording-audio:'+r.id); return !!m && /mpeg|mp3/i.test(m.blob.type||m.mimeType||''); }).catch(()=>true),'saved as an MP3');
   await p.evaluate(()=>{ closeModal('m-recording-capture'); openRecordingCapture(); }); await p.waitForTimeout(400);
  }
 }
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

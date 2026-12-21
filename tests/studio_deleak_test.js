// The earphone sound that leaked into the mic is subtracted using the recorded reference; the voice is left alone. node tests/studio_deleak_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext()).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2000);
 const r=await p.evaluate(async()=>{
  const sr=48000, secs=40, n=sr*secs; let seed=11; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296-0.5; };
  // what the earphones play: a plucked 4-string drone (loops every 6 s) and, optionally, ticks at 80 BPM
  const mkRef=(drone,ticks)=>{ const x=new Float32Array(n); const strs=[[196,0],[261.6,1.5],[261.6,3],[130.8,4.5]];
    if(drone) for(let i=0;i<n;i++){ const t=i/sr, tt=t%6; let v=0; for(const [f,o] of strs){ const d=((tt-o)+6)%6; if(d<3.5){ const env=Math.exp(-d*1.1)*Math.min(1,d*60); for(let h=1;h<=9;h++) v+=Math.sin(2*Math.PI*f*(1+0.0003*h*h)*h*t+h*2)/Math.sqrt(h)*env; } } x[i]=v*0.05; }
    if(ticks){ const spb=0.75; for(let q=0.3;q<secs-0.1;q+=spb){ for(let i=0;i<2400;i++){ const j=Math.round(q*sr)+i; if(j<n) x[j]+=0.2*Math.sin(2*Math.PI*950*i/sr)*Math.exp(-i/500); } } }
    return x; };
  // earphone-to-mic path: a delay, a short smeared response and a rolled-off top
  const leakOf=(ref,lagMs,gainDb)=>{ const lag=Math.round(lagMs/1000*sr), ir=new Float32Array(300); let s=0; for(let i=0;i<300;i++){ ir[i]=(rnd()*2)*Math.exp(-i/60)+(i===0?1:0); } let nm=0; for(let i=0;i<300;i++) nm+=ir[i]*ir[i]; nm=Math.sqrt(nm);
    const y=new Float32Array(n); for(let i=0;i<n;i++){ let a=0; for(let k=0;k<300;k++){ const j=i-lag-k; if(j>=0) a+=ir[k]*ref[j]; } y[i]=a/nm; }
    let e=0; for(let i=0;i<n;i++) e+=y[i]*y[i]; const g=Math.pow(10,gainDb/20)/Math.sqrt(e/n); for(let i=0;i<n;i++) y[i]*=g; return y; };
  // singing: harmonic notes (the tonic and others) with vibrato; phrases of 3 s, rests of 2 s (or no rests)
  const mkVoice=(rests,per=5,on=3)=>{ const v=new Float32Array(n), notes=[130.8,146.8,164.8,196,220,261.6,196,130.8]; for(let i=0;i<n;i++){ const t=i/sr, ph=t%per; const sing=!rests||ph<on; if(!sing) continue; const env=rests?Math.min(1,ph*10)*Math.min(1,(on-ph)*10):1; const f=notes[Math.floor(t/1.5)%notes.length]*(1+0.012*Math.sin(2*Math.PI*5.3*t)); let a=0; for(let h=1;h<=10;h++) a+=Math.sin(2*Math.PI*f*h*t+0.3*h)/h; v[i]=a*env*0.12; } return v; };
  const rmsDb=(x,sel)=>{ let s=0,c=0; for(let i=0;i<n;i++){ if(sel(i/sr)){ s+=x[i]*x[i]; c++; } } return 10*Math.log10(s/c+1e-20); };
  const errDb=(x,v,sel)=>{ let s=0,c=0; for(let i=0;i<n;i++){ if(sel(i/sr)){ const d=x[i]-v[i]; s+=d*d; c++; } } return 10*Math.log10(s/c+1e-20); };
  const gapT=t=>{ const ph=t%5; return ph>3.2&&ph<4.8&&t>2&&t<n/sr-2; }, sungT=t=>{ const ph=t%5; return ph>0.4&&ph<2.8&&t>2&&t<n/sr-2; }, sungC=t=>{ const ph=t%4; return ph>0.3&&ph<3.1&&t>2&&t<n/sr-2; }, allT=t=>t>2&&t<n/sr-2;
  const run=async(name,{rests,per,on,drone,ticks,lagMs,leakDb,hissDb,noLeak})=>{ const ref=mkRef(drone,ticks), v=mkVoice(rests,per,on), lk=noLeak?new Float32Array(n):leakOf(ref,lagMs,leakDb); const mic=new Float32Array(n), hs=Math.pow(10,hissDb/20)*3.46;
    for(let i=0;i<n;i++) mic[i]=v[i]+lk[i]+hs*rnd(); const t0=performance.now(); const res=await rsDeleakRun(mic,ref,sr), ms=Math.round(performance.now()-t0);
    const o={name,ms,found:!!res};
    if(res){ o.dropDb=+res.dropDb.toFixed(1); o.lagMs=+res.lagMs.toFixed(1); }
    const out=res?res.out:mic;
    o.leakBefore=+errDb(mic,v,allT).toFixed(1); o.leakAfter=+errDb(out,v,allT).toFixed(1);   // everything that is not the voice (leak + hiss)
    const st=per===4?sungC:sungT; o.sungErrBefore=+errDb(mic,v,st).toFixed(1); o.sungErrAfter=+errDb(out,v,st).toFixed(1); o.voiceDb=+rmsDb(v,st).toFixed(1);
    if(rests){ o.gapBefore=+rmsDb(mic,gapT).toFixed(1); o.gapAfter=+rmsDb(out,gapT).toFixed(1); }
    o.hissOnly=+(10*Math.log10(hs*hs/12*12/ (3.46*3.46)+1e-20)).toFixed(1); return o; };
  return [
   await run('gaps_lag120_drone',{rests:true,drone:true,ticks:false,lagMs:120,leakDb:-44,hissDb:-68}),
   await run('gaps_lag40_drone+ticks',{rests:true,drone:true,ticks:true,lagMs:40,leakDb:-44,hissDb:-68}),
   await run('gaps_lag230_ticksOnly',{rests:true,drone:false,ticks:true,lagMs:230,leakDb:-46,hissDb:-68}),
   await run('breaths_lag150_drone',{rests:true,per:4,on:3.5,drone:true,ticks:false,lagMs:150,leakDb:-44,hissDb:-68}),
   await run('unbroken_lag150_drone',{rests:false,drone:true,ticks:false,lagMs:150,leakDb:-44,hissDb:-68}),
   await run('no_leak',{rests:true,drone:true,ticks:false,lagMs:100,leakDb:-44,hissDb:-68,noLeak:true}),
  ]; });
 for(const o of r) console.log(JSON.stringify(o));
 const g=n=>r.find(o=>o.name===n);
 for(const nm of ['gaps_lag120_drone','gaps_lag40_drone+ticks','gaps_lag230_ticksOnly']){ const o=g(nm);
  ok(o.found,nm+': leak found',o);
  ok(o.found && o.gapBefore-o.gapAfter>12,nm+': quiet parts at least 12 dB quieter',o);
  ok(o.found && o.sungErrBefore-o.sungErrAfter>10,nm+': what is not voice under singing drops by 10 dB or more',o);
  ok(o.found && Math.abs(o.lagMs-({'gaps_lag120_drone':120,'gaps_lag40_drone+ticks':40,'gaps_lag230_ticksOnly':230})[nm])<12,nm+': delay found',o); }
 { const o=g('breaths_lag150_drone'); ok(o.found && o.sungErrBefore-o.sungErrAfter>6,'singing with only short breaths: leak still reduced by 6 dB or more',o);
   ok(o.found && o.sungErrAfter < o.voiceDb-26,'short breaths: the voice is intact (error 26 dB under the voice)',o); }
 { const o=g('unbroken_lag150_drone'); ok(!o.found || o.sungErrAfter <= o.sungErrBefore+1,'singing with no pause at all: either nothing is changed or it is not made worse',o); }
 { const o=g('gaps_lag120_drone'); ok(o.sungErrAfter < o.voiceDb-30,'with gaps: the voice is intact (error 30 dB under the voice)',o); }
 { const o=g('no_leak'); ok(!o.found || Math.abs(o.leakAfter-o.leakBefore)<1.5,'no leak: nothing is changed',o); }
 ok(r.every(o=>o.ms<20000),'fast enough on this machine (40 s take)',r.map(o=>o.ms));
 ok(errs.length===0,'no page errors',errs);
 await b.close(); process.exit(bad); })();

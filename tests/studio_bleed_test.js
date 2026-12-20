// Steady hiss and a drone that leaked into the mic are taken out between phrases while the voice stays; leak is flagged. node tests/studio_bleed_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext()).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2000);
 const r=await p.evaluate(async()=>{
  const sr=48000, secs=30, n=sr*secs, mk=(drone,hiss)=>{ const x=new Float32Array(n); let seed=7; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296-0.5; };
   for(let i=0;i<n;i++){ const t=i/sr; let v=0;
    const ph=t%3; if(ph<1.8){ const env=Math.min(1,ph*8)*Math.min(1,(1.8-ph)*8); const f=196*(1+0.02*Math.sin(2*Math.PI*5*t)); for(let h=1;h<=8;h++) v+=Math.sin(2*Math.PI*f*h*t)/h; v*=env*0.1; }
    if(drone){ for(let h=1;h<=10;h++) v+=drone*Math.sin(2*Math.PI*130.8*h*t+h)/Math.sqrt(h); }
    v+=hiss*rnd()*3.46; x[i]=v; } return x; };
  const act=(x)=>{ let s=0,c=0; for(let i=0;i<n;i++){ const ph=(i/sr)%3; if(ph>0.3&&ph<1.5){ s+=x[i]*x[i]; c++; } } return 20*Math.log10(Math.sqrt(s/c)); };
  const gap=(x)=>{ let s=0,c=0; for(let i=0;i<n;i++){ const ph=(i/sr)%3; if(ph>2.0&&ph<2.9){ s+=x[i]*x[i]; c++; } } return 20*Math.log10(Math.sqrt(s/c)); };
  const out={};
  for(const [name,drone,hiss] of [['hiss',0,0.003],['drone',0.01,0.001],['clean',0,0.0002]]){
    const x=mk(drone,hiss), t0=performance.now(), y=await rsNoiseReduce(x,sr,24), ms=performance.now()-t0;
    out[name]={gapBefore:gap(x),gapAfter:gap(y),voiceBefore:act(x),voiceAfter:act(y),floor:rsFloorDb(x,sr),ms:Math.round(ms)}; }
  const tk=[]; for(let q=0.5;q<28;q+=1.5) tk.push(q); const tv=mk(0,0.0002); for(const q of tk){ for(let i=0;i<2400;i++){ const j=Math.round(q*sr)+i; if(j<n) tv[j]+=0.06*Math.sin(2*Math.PI*950*i/sr)*Math.exp(-i/600); } }
  const tvc=Float32Array.from(tv); const cut=rsTickScrub(tvc,sr,tk,rsActiveRms(tvc,sr)); const win=(x,q)=>{ let s=0; for(let i=0;i<2400;i++) s+=x[Math.round(q*sr)+i]**2; return 10*Math.log10(s/2400); };
  let tq=[],tu=[]; for(const q of tk){ if(((q%3)>1.9&&(q%3)<2.8)||(q%3)>2.95||(q%3)<0.05){ tq.push([win(tv,q),win(tvc,q)]); } else tu.push([win(tv,q),win(tvc,q)]); }
  out.ticks={cut,quiet:tq.map(a=>+(a[0]-a[1]).toFixed(1)),sung:tu.map(a=>+(a[0]-a[1]).toFixed(1))};
  // a long held note and continuous singing (no gaps) must not be eaten
  const held=new Float32Array(n), cont=new Float32Array(n); for(let i=0;i<n;i++){ const t=i/sr; let v=0; const f=(t>8&&t<20)?196:(220*Math.pow(2,Math.floor(t/1.2)%5/12)); for(let h=1;h<=8;h++) v+=Math.sin(2*Math.PI*f*h*t)/h; held[i]=(t%4>3.6?0:v*0.1)+0.001*(Math.sin(i*12.9898)*43758.5453%1); cont[i]=held[i]; }
  const heldY=await rsNoiseReduce(held,sr,24); let a=0,b=0,c=0; for(let i=sr*10;i<sr*18;i++){ a+=held[i]*held[i]; b+=heldY[i]*heldY[i]; c++; }
  out.held={before:10*Math.log10(a/c),after:10*Math.log10(b/c)};
  const cons=new Float32Array(n); for(let i=0;i<n;i++){ const t=i/sr; let v=0; const f=220*Math.pow(2,(Math.floor(t/1.2)%7)/12); for(let h=1;h<=8;h++) v+=Math.sin(2*Math.PI*f*h*t)/h; cons[i]=(t%4>3.6?0:v*0.1)+0.0005*(Math.sin(i*78.233)*43758.5453%1); }
  const consY=await rsNoiseReduce(cons,sr,24); a=0;b=0; for(let i=sr*3;i<sr*27;i++){ a+=cons[i]*cons[i]; b+=consY[i]*consY[i]; }
  out.cont={before:10*Math.log10(a),after:10*Math.log10(b)};
  return out; });
 console.log(JSON.stringify(r));
 ok(r.hiss.gapBefore-r.hiss.gapAfter>10,'hiss between phrases drops by more than 10 dB',r.hiss);
 ok(Math.abs(r.hiss.voiceBefore-r.hiss.voiceAfter)<1.5,'voice level stays the same with hiss',r.hiss);
 ok(r.drone.gapBefore-r.drone.gapAfter>10,'leaked drone between phrases drops by more than 10 dB',r.drone);
 ok(Math.abs(r.drone.voiceBefore-r.drone.voiceAfter)<1.5,'voice level stays the same with a drone',r.drone);
 ok(Math.abs(r.clean.voiceBefore-r.clean.voiceAfter)<0.8,'a clean take is left alone',r.clean);
 ok(Math.abs(r.held.before-r.held.after)<1.5,'a note held for 12 s (with breaths) keeps its level',r.held);
 ok(Math.abs(r.cont.before-r.cont.after)<1.5,'continuous singing with short breaths keeps its level',r.cont);
 ok(r.ticks.quiet.length>0 && r.ticks.quiet.every(d=>d>12),'leaked ticks in quiet parts are cut by more than 12 dB',r.ticks);
 ok(r.ticks.sung.every(d=>d<0.5),'ticks under singing leave the voice alone',r.ticks);
 ok(r.drone.floor>-48 && r.clean.floor<-60,'leak flag: drone take above -48 dB, clean take far below',[r.drone.floor,r.clean.floor]);
 ok(r.drone.ms<8000,'30 s take is processed in under 8 s here ('+r.drone.ms+' ms)');
 ok(errs.length===0,'no page errors '+errs.join('|')); await b.close(); process.exit(bad); })();

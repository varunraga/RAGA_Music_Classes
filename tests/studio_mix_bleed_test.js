// Studio mix with earphone leak: click delay is measured from the take (one click per beat, in line with the singing), and the leaked tanpura is dipped before/between phrases. node tests/studio_mix_bleed_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext()).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 const run=(o)=>p.evaluate(async(o)=>{
  const sr=48000, dur=24, n=sr*dur, voice=new Float32Array(n);
  for(let k=0;k*1.3<dur;k++){ const s0=Math.round(k*1.3*sr); for(let i=0;i<sr*2.2 && s0+i<n;i++){ const t=i/sr, e=Math.exp(-t*1.6); voice[s0+i]+=o.tp*e*(Math.sin(2*Math.PI*130*t)+0.6*Math.sin(2*Math.PI*195*t)+0.4*Math.sin(2*Math.PI*260*t)+0.3*Math.sin(2*Math.PI*1040*t)); } }
  const T=[]; for(let k=0;k*0.75<dur-1;k++) T.push(0.3+k*0.75);
  if(o.click) for(const t of T){ const s0=Math.round((t+o.delay)*sr); for(let i=0;i<sr*0.05;i++){ const tt=i/sr; if(s0+i<n) voice[s0+i]+=o.click*Math.exp(-tt*120)*Math.sin(2*Math.PI*1200*tt); } }
  const phr=[0.25,0.25,0.25*o.soft,0.25,0.25];
  for(let ph=0;ph<5;ph++){ const a=6+ph*3.6, e=a+2.6; for(let i=Math.round(a*sr);i<Math.round(e*sr);i++){ const t=i/sr; voice[i]+=phr[ph]*(Math.sin(2*Math.PI*260*t)+0.5*Math.sin(2*Math.PI*520*t)+0.3*Math.sin(2*Math.PI*780*t)+0.1*Math.sin(2*Math.PI*2600*t))*Math.min(1,(t-a)*8)*Math.min(1,(e-t)*8); } }
  const m=rsMeasureTickLag(voice,sr,T);
  const lag=m?m.lag:o.net;
  const st={voice,sr,ticks:T.map(t=>t+lag),p:{tpV:60,mtV:60,polish:true,tpDb:rsTpDb(60),mtDb:rsMtDb(60)},tp:null,mt:{high:false},stem:null,stemRms:0};
  const out=await rsRender(st), y=out.buf.getChannelData(0);
  const rms=(a,b)=>{ let s=0; for(let i=Math.round(a*sr);i<Math.round(b*sr);i++) s+=y[i]*y[i]; return 20*Math.log10(Math.sqrt(s/((b-a)*sr))+1e-9); };
  const clickE=(t0,w)=>{ let s=0; const a=Math.round(t0*sr), e=a+Math.round(w*sr); for(let i=a;i<e;i++){ const d=y[i]-y[i-1]; s+=d*d; } return Math.sqrt(s/(e-a)); };
  let atLag=0, atOld=0, atBase=0, c=0; for(const t of T.slice(0,6)){ atLag+=clickE(t+lag-0.003,0.03); atOld+=clickE(t+o.net-0.003,0.03); atBase+=clickE(t+0.45,0.03); c++; }
  return {lag:m?+m.lag.toFixed(4):null, conf:m?+m.conf.toFixed(1):null, lead:+rms(0.5,5).toFixed(1), sung:+rms(6.2,8.4).toFixed(1), softPhrase:+rms(6+2*3.6+0.3,6+2*3.6+2.3).toFixed(1), loudPhrase:+rms(6+3.6+0.3,6+3.6+2.3).toFixed(1), atLag:+(atLag/c).toFixed(4), atOld:+(atOld/c).toFixed(4), atBase:+(atBase/c).toFixed(4)};
 },o);
 let r=await run({tp:0.05,click:0.075,delay:0.14,net:0.04,soft:1});
 ok(r.lag!==null && Math.abs(r.lag-0.14)<0.006,'A: real click delay measured (0.14 s, estimate was 0.04)',r);
 ok(r.atLag>r.atBase*3 && r.atOld<r.atBase*2,'A: one click per beat, on the leaked one; nothing left at the old wrong spot',r);
 ok(r.sung-r.lead>18,'A: the tanpura leak before the voice is at least 18 dB below the singing',r);
 r=await run({tp:0.05,click:0.075,delay:0.08,net:0.25,soft:1});
 ok(r.lag!==null && Math.abs(r.lag-0.08)<0.006,'B: delay shorter than the estimate is measured too',r);
 r=await run({tp:0.05,click:0,delay:0,net:0.07,soft:1});
 ok(r.lag===null,'C: no click in the take: no measured delay, the estimate is kept',r);
 r=await run({tp:0.05,click:0.075,delay:0.14,net:0.04,soft:0.2});
 ok(r.loudPhrase-r.softPhrase<17,'D: a soft phrase (14 dB quieter) is not dipped away',r);
 r=await run({tp:0.12,click:0.1,delay:0.2,net:0.05,soft:1});
 ok(r.lag!==null && Math.abs(r.lag-0.2)<0.006,'E: stronger leak, 0.2 s delay',r);
 // F: the tanpura leaking in at the start does not pulse or drop out at the clicks, and the clicks are still taken out
 const F=await p.evaluate(async()=>{
  const sr=48000, dur=24, n=sr*dur, T=[]; for(let k=0;k*0.75<dur-1;k++) T.push(0.3+k*0.75);
  const mk=(click)=>{ const v=new Float32Array(n);
   for(let k=0;k*1.3<dur;k++){ const s0=Math.round(k*1.3*sr); for(let i=0;i<sr*2.2 && s0+i<n;i++){ const t=i/sr, e=Math.exp(-t*1.6); v[s0+i]+=0.06*e*(Math.sin(2*Math.PI*130*t)+0.6*Math.sin(2*Math.PI*195*t)+0.4*Math.sin(2*Math.PI*260*t)+0.3*Math.sin(2*Math.PI*390*t)); } }
   if(click) for(const t of T){ const s0=Math.round((t+0.14)*sr); for(let i=0;i<sr*0.05;i++){ const tt=i/sr; if(s0+i<n) v[s0+i]+=click*Math.exp(-tt*120)*Math.sin(2*Math.PI*1200*tt); } }
   for(let ph=0;ph<5;ph++){ const a=6+ph*3.6, e=a+2.6; for(let i=Math.round(a*sr);i<Math.round(e*sr);i++){ const t=i/sr; v[i]+=0.25*(Math.sin(2*Math.PI*260*t)+0.5*Math.sin(2*Math.PI*520*t)); } }
   return v; };
  const ref=mk(0), withC=mk(0.08), cleaned=Float32Array.from(withC), TT=T.map(t=>t+0.14);
  const cut=rsTickClean(cleaned,sr,TT,rsActiveRms(withC,sr));
  const rms=(x,a,b,y)=>{ let s=0; for(let i=Math.round(a*sr);i<Math.round(b*sr);i++){ const d=y?x[i]-y[i]:x[i]; s+=d*d; } return Math.sqrt(s/((b-a)*sr)); };
  const db=x=>20*Math.log10(x+1e-9);
  // click energy before/after (high-frequency detail) and the tanpura at the click spots
  const hf=(x,t0)=>{ let s=0; const a=Math.round(t0*sr); for(let i=a;i<a+Math.round(0.03*sr);i++){ const d=x[i]-x[i-1]; s+=d*d; } return Math.sqrt(s/(0.03*sr)); };
  let before=0, after=0, refHf=0, c=0; for(const t of TT.slice(0,6)){ before+=hf(withC,t-0.003); after+=hf(cleaned,t-0.003); refHf+=hf(ref,t-0.003); c++; }
  return {cut, resid:db(rms(cleaned,0.5,5,ref))-db(rms(ref,0.5,5)), clickBefore:db(before/c)-db(refHf/c), clickAfter:db(after/c)-db(refHf/c)};
 });
 ok(F.cut>=8 && F.resid<-20,'F: the leaked tanpura at the start is left whole (nothing missing at the clicks): difference '+F.resid.toFixed(1)+' dB under it',F);
 ok(F.clickBefore>12 && F.clickAfter<F.clickBefore-9,'F: the leaked clicks are still taken out (at least 9 dB less)',F);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); await b.close(); process.exit(bad); })();

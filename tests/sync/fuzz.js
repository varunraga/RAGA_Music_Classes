// Random multi-device test: 3 phones make random edits / creates / deletes and sync at random moments; at the end every phone must hold the same data and nothing written last may be lost.
const {APP,FakeDrive,device,seedFn,connect,quiet,chromium}=require('./harness');
const push=p=>p.evaluate(()=>{ clearTimeout(syncTimer); return pushToDrive(); });
const pull=p=>p.evaluate(()=>pullIfChanged(true));
function rng(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
async function run(b,seed,steps){
  const R=rng(seed), D=new FakeDrive(); const P=[await device(b,D,'A'),await device(b,D,'B'),await device(b,D,'C')];
  for(const p of P) await quiet(p);
  await P[0].evaluate(seedFn); await connect(P[0]); await P[0].waitForTimeout(200);
  for(const p of P.slice(1)){ await connect(p); await p.waitForTimeout(250); await quiet(p); }
  const oracle={}; // cid -> {alive, fields:{topic,hw}, deletedEver}
  ['C0001','C0002'].forEach(c=>oracle[c]={alive:true,fields:{},deletedEver:false});
  const log=[];
  for(let i=0;i<steps;i++){
    const d=Math.floor(R()*3), p=P[d], r=R();
    if(r<0.45){
      const res=await p.evaluate(([i,pick,f])=>{ if(!S.classes.length) return null; const c=S.classes[Math.floor(pick*S.classes.length)]; const val='v'+i; c[f]=val; persist(); return {cid:c.cid,f,val}; },[i,R(),R()<0.5?'topic':'hw']);
      if(res){ oracle[res.cid].fields[res.f]=res.val; oracle[res.cid].alive=true; log.push(i+' '+'ABC'[d]+' edit '+res.cid+'.'+res.f); }
    } else if(r<0.55){
      const cid='CN'+i+'-'+Math.random().toString(36).slice(2,5);
      await p.evaluate(cid=>{ S.classes.push({cid,kind:'teaching',studentIds:['STU001'],att:{STU001:'Scheduled'},date:'2026-12-20',time:'09:00',dur:60,mode:'Online',link:'',inr:{STU001:500},mat:{},rs:{},topic:'',hw:'',updatedAt:1}); persist(); },cid);
      oracle[cid]={alive:true,fields:{},deletedEver:false}; log.push(i+' '+'ABC'[d]+' create '+cid);
    } else if(r<0.62){
      const cid=await p.evaluate(pick=>{ if(S.classes.length<2) return null; const c=S.classes[Math.floor(pick*S.classes.length)]; S.classes=S.classes.filter(x=>x!==c); tombstone(c.cid); persist(); return c.cid; },R());
      if(cid){ oracle[cid].alive=false; oracle[cid].deletedEver=true; log.push(i+' '+'ABC'[d]+' delete '+cid); }
    } else if(r<0.80){ await push(p); log.push(i+' '+'ABC'[d]+' push'); }
    else if(r<0.95){ await pull(p); log.push(i+' '+'ABC'[d]+' pull'); }
    else { const e=Math.floor(R()*3); await Promise.all([push(p),push(P[e])]); log.push(i+' '+'ABC'[d]+'+'+'ABC'[e]+' push together'); }
    await p.waitForTimeout(4);
  }
  for(let k=0;k<4;k++){ for(const p of P){ await pull(p); await p.waitForTimeout(500); await push(p); await p.waitForTimeout(300); } }
  const strip=o=>JSON.stringify(o,(k,v)=>k==='_ft'||k==='updatedAt'?undefined:(v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,q)=>(a[q]=v[q],a),{}):v));
  const states=[]; for(const p of P) states.push(await p.evaluate(()=>{ const m={}; S.classes.forEach(c=>{ m[c.cid]={topic:c.topic||'',hw:c.hw||''}; }); return {m, n:S.classes.length, pend:pendingSyncChangeCount, clean:localIsClean(), errs:0}; }));
  const same=strip(states[0].m)===strip(states[1].m)&&strip(states[1].m)===strip(states[2].m);
  const probs=[];
  if(!same){ const keys=new Set(states.flatMap(s=>Object.keys(s.m))); keys.forEach(k=>{ const v=states.map(s=>s.m[k]?JSON.stringify(s.m[k]):'-'); if(new Set(v).size>1) probs.push('differ '+k+' '+v.join(' / ')); }); }
  for(const [cid,o] of Object.entries(oracle)){
    const has=states.map(s=>!!s.m[cid]);
    if(o.alive && !has.every(x=>x)) probs.push('lost '+cid+' present='+has);
    if(!o.alive && has.some(x=>x)){ /* a later edit on a phone that had not heard of the delete legitimately revives it */ const lastDelIdx=log.map((l,i)=>[l,i]).filter(([l])=>l.endsWith('delete '+cid)).pop(); probs.push('deleted but present '+cid+' present='+has+' (check revived)'); }
    if(o.alive && !o.deletedEver) for(const [f,v] of Object.entries(o.fields)){ const got=states.map(s=>s.m[cid]&&s.m[cid][f]); if(got.some(g=>g!==v)) probs.push('wrong '+cid+'.'+f+' want '+v+' got '+got.join(',')); }
  }
  const errs=P.flatMap(p=>p.errs);
  await Promise.all(P.map(p=>p.ctx.close()));
  return {seed,same,probs,log,errs,n:states.map(s=>s.n),clean:states.map(s=>s.clean)};
}
(async()=>{ const b=await chromium.launch(); const seeds=(process.argv[2]||'1,2,3').split(',').map(Number), steps=+process.argv[3]||45; let bad=0;
  for(const sd of seeds){ const r=await run(b,sd,steps); const ok=r.same&&r.probs.length===0&&r.errs.length===0&&r.clean.every(x=>x); if(!ok) bad++;
    console.log((ok?'PASS  ':'FAIL  ')+'seed '+sd+' devices equal='+r.same+' classes='+r.n+' clean='+r.clean+(r.probs.length?'\n   '+r.probs.join('\n   '):'')+(r.errs.length?'\n   page errors: '+r.errs.slice(0,3).join(' | '):'')); if(!ok&&process.env.LOG) console.log(r.log.join('\n')); }
  console.log(bad?bad+' seed(s) failed':'all seeds passed'); await b.close(); })();

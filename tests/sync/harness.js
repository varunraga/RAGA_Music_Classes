const { chromium, devices } = require('playwright');
const APP=process.env.RAGA_APP||'http://localhost:8767/index.html';
class FakeDrive{
  constructor(){ this.reset(); }
  reset(){ this.files=new Map(); this.n=0; this.snaps=0; this.log=[]; this.delay={find:0,download:0,upload:0}; this.hooks={}; this.lastMs=0; }
  iso(){ this.lastMs=Math.max(Date.now(), this.lastMs+1); return new Date(this.lastMs).toISOString(); }
  put(name,body,id){ const f=id?this.files.get(id):{id:'f'+(++this.n),name}; f.body=body; f.mt=this.iso(); this.files.set(f.id,f); return f; }
  async attach(ctx,who){
    await ctx.route('https://www.googleapis.com/**', async route=>{
      const req=route.request(), u=new URL(req.url()), m=req.method(), p=u.pathname, q=u.searchParams.get('q')||'';
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const json=(o,s)=>route.fulfill({status:s||200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(o)});
      if(m==='OPTIONS') return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
      if(p==='/drive/v3/files' && m==='GET'){
        if(q.includes('raga-snapshot-')) return json({files:[]});
        if(q.includes(DRIVE_FILE)||q.includes('raga-data-')){ this.log.push(who+' list'); if(this.hooks.find) await this.hooks.find(who); await sleep(this.delay.find);
          const fs=[...this.files.values()].filter(f=>(q.includes("name='"+f.name+"'"))||(q.includes("name contains 'raga-data-'")&&f.name.startsWith('raga-data-')));
          return json({files:fs.map(f=>({id:f.id,name:f.name,modifiedTime:f.mt}))}); }
        return json({files:[]});
      }
      if(p.startsWith('/drive/v3/files/') && m==='GET' && u.searchParams.get('alt')==='media'){ const f=this.files.get(p.split('/').pop()); this.log.push(who+' download '+(f?f.name:'?')); await sleep(this.delay.download); if(!f) return json({},404); return json(JSON.parse(f.body)); }
      if(p.startsWith('/upload/drive/v3/files/') && m==='PATCH'){ const id=p.split('/').pop(); const f=this.files.get(id); const nm=f?f.name:'?'; this.log.push(who+' upload '+nm);
        const h=this.hooks.upload&&await this.hooks.upload(who,nm); if(h==='fail') return json({error:{message:'boom'}},500); await sleep(this.delay.upload);
        const nf=this.put(nm,req.postData(),id); nf.by=who; return json({id,modifiedTime:nf.mt}); }
      if(p==='/upload/drive/v3/files' && m==='POST'){
        const pd=req.postData()||''; const parts=pd.split('\r\n\r\n'); const meta=JSON.parse(parts[1].split('\r\n')[0]); const body=parts.slice(2).join('\r\n\r\n').replace(/\r\n--[^\r\n]+--\s*$/,'');
        if(/raga-snapshot-/.test(meta.name)){ this.snaps++; return json({id:'snap'+this.snaps,modifiedTime:this.iso()}); }
        this.log.push(who+' create '+meta.name); const h=this.hooks.upload&&await this.hooks.upload(who,meta.name); if(h==='fail') return json({error:{message:'boom'}},500);
        const nf=this.put(meta.name,body); nf.by=who; return json({id:nf.id,modifiedTime:nf.mt});
      }
      if(m==='DELETE') return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
      return json({},404);
    });
  }
  names(){ return [...this.files.values()].map(f=>f.name); }
  newest(){ return [...this.files.values()].sort((a,b)=>b.mt<a.mt?-1:1)[0]; }
  data(){ const f=this.newest(); return f?JSON.parse(f.body):null; }
  union(){ const fs=[...this.files.values()]; return fs.map(f=>JSON.parse(f.body)); }
  get file(){ return this.newest(); }
}
const DRIVE_FILE='raga-music-classes-data.json';
async function device(browser, drive, who, opt={}){
  const ctx=await browser.newContext({...devices['Pixel 7']}); const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.errs=errs;
  const off=opt.clockOffsetMs||0;
  if(off) await page.addInitScript(o=>{ const D=Date, now=D.now; Date.now=()=>now.call(D)+o; const N=function(...a){ return a.length? new D(...a): new D(now.call(D)+o); }; N.prototype=D.prototype; N.now=Date.now; N.UTC=D.UTC; N.parse=D.parse; window.Date=N; },off);
  await drive.attach(ctx,who);
  await page.goto(APP); await page.waitForTimeout(1500);
  page.who=who; page.ctx=ctx;
  return page;
}
const seedFn=()=>{
  const y=dstr(new Date(Date.now()-86400000));
  S.students.push({id:'STU001',name:'Student One',cat:'Personal',archived:false,updatedAt:Date.now()},{id:'STU002',name:'Student Two',cat:'Personal',archived:false,updatedAt:Date.now()});
  S.seq.stu=3;
  S.classes.push({cid:'C0001',kind:'teaching',studentIds:['STU001'],att:{STU001:'Scheduled'},date:y,time:'10:00',dur:60,mode:'Online',link:'',inr:{STU001:500},mat:{},rs:{},topic:'',hw:'',updatedAt:Date.now()});
  S.classes.push({cid:'C0002',kind:'teaching',studentIds:['STU002'],att:{STU002:'Scheduled'},date:y,time:'12:00',dur:60,mode:'Online',link:'',inr:{STU002:500},mat:{},rs:{},topic:'',hw:'',updatedAt:Date.now()});
  S.seq.cls=3; persist();
};
async function connect(page){ await page.evaluate(()=>{ gToken='fake'; }); return page.evaluate(()=>initialSync()); }
async function quiet(page){ await page.evaluate(()=>{ $$('.modal-backdrop.open').forEach(m=>closeModal(m.id)); startupHeadsUpPending=false; }); }
module.exports={APP,FakeDrive,device,seedFn,connect,quiet,chromium};

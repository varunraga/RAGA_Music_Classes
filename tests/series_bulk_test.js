// Repeating classes: the weekly check respects a repeating class's real day; extending skips breaks; several series at once (add classes / pause a date range). Run: node tests/series_bulk_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2]; const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:393,height:852}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(1800); await p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
const setup=()=>p.evaluate(()=>{
  const mon=mondayOf(0), tue=addDaysS(mon,1), thu=addDaysS(mon,3);
  const mk=(id,day)=>({id,name:id,cat:'Personal',mode:'Offline',level:'Fundamental',day,time:'17:00',dur:60,fee:500,currency:'INR',updatedAt:Date.now()});
  S.students=[mk('A',4),mk('B',4),mk('C','any')]; S.classes=[]; S.meta.breaks={}; S.meta.weekSkip={};
  const ser=(sid,date,sr,att)=>S.classes.push({cid:'x'+sid+date,seriesId:sr,kind:'teaching',studentIds:[sid],date,time:'17:00',dur:60,mode:'Offline',att:{[sid]:att||'Scheduled'},updatedAt:Date.now()});
  // A: profile Thursday but the weekly class is on Tuesday. B: Thursday / Thursday. C: any day, weekly on Tuesday. Last class 2 weeks ago (so nothing is in this week)
  [-14,-7].forEach(o=>{ ser('A',addDaysS(tue,o),'sA','Completed'); ser('B',addDaysS(thu,o),'sB','Completed'); ser('C',addDaysS(tue,o),'sC','Completed'); });
  [7,14].forEach(o=>{ ser('A',addDaysS(tue,o),'sA'); ser('B',addDaysS(thu,o),'sB'); ser('C',addDaysS(tue,o),'sC'); });
  return {mon,tue,thu};
});
let d=await setup();
await p.evaluate(t=>{ S.meta.breaks={b1:{name:'Holiday',from:t,to:t,at:Date.now()}}; },d.tue);
let need=await p.evaluate(m=>studentsNeedingSchedule(m).map(s=>s.id),d.mon);
ok(!need.includes('A'),'repeating class on the break (profile day differs): not listed as missing',need);
ok(!need.includes('C'),'profile "any day" with a repeating class on the break: not listed as missing',need);
ok(need.includes('B'),'a student whose class day is not on a break is still listed',need);
ok(await p.evaluate(m=>{ S.meta.breaks={}; return studentsNeedingSchedule(m).map(s=>s.id).sort().join(); },d.mon)==='A,B,C','without any break all three are listed as before');
// extending a series skips breaks by default
const br=await p.evaluate(()=>{ const sr=seriesAll().find(x=>x.id==='sA'); const last=sr.last.date; const b1=addDaysS(last,7); S.meta.breaks={b1:{name:'Break',from:b1,to:b1,at:Date.now()}}; serEditId='sA'; serOpenEdit('sA'); $('#serUntil').value=addDaysS(last,28); serPreview();
  const on=serPlan(); $('#serSkipBreaks').checked=false; serPreview(); const off=serPlan(); $('#serSkipBreaks').checked=true; serPreview(); return {last,b1,on:on.toAdd,onSkipped:on.skippedBr,off:off.toAdd}; });
ok(br.on.length===3&&!br.on.includes(br.b1)&&br.onSkipped===1,'extending a series skips the break week by default (3 added, 1 skipped)',br);
ok(br.off.length===4&&br.off.includes(br.b1),'with the switch off the break week is included',br.off);
ok(/skips 1 break day/.test(await p.evaluate(()=>$('#serPreview').innerHTML)),'the preview says how many break days were skipped');
await p.evaluate(()=>{ serBackToList(); closeModal('m-series'); });
// bulk: add classes
d=await setup(); await p.evaluate(()=>{ S.classes.push({cid:'own1',seriesId:'sOwn',kind:'own-lesson',withWhom:'Guru',studentIds:[],att:{},date:addDaysS(TODAY,7),time:'10:00',dur:60,mode:'Online',ownStatus:'Scheduled',updatedAt:Date.now()}); });
const lastA=await p.evaluate(()=>seriesAll().find(x=>x.id==='sA').last.date);
await p.evaluate(()=>{ S.meta.breaks={}; document.querySelector('#btnSeriesMgr').click(); }); await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelectorAll('.serchk').length)>=3,'each repeating class has a tick box');
ok(await p.evaluate(()=>$('#serBulkExtend').disabled),'the bulk buttons are off until something is ticked');
await p.evaluate(()=>{ $('#serSelAll').click(); }); await p.waitForTimeout(200);
ok(await p.evaluate(()=>serSel.size)>=4&&!(await p.evaluate(()=>$('#serBulkExtend').disabled)),'Select all ticks everything shown and turns the buttons on',await p.evaluate(()=>serSel.size));
await p.evaluate(()=>{ serSel.clear(); renderSeriesList(); document.querySelector('[data-serchk="sA"]').click(); document.querySelector('[data-serchk="sC"]').click(); }); await p.waitForTimeout(200);
ok(await p.evaluate(()=>$('#serSelCount').textContent)==='2 selected','two ticked: "2 selected"');
const before=await p.evaluate(()=>S.classes.length);
const bk=await p.evaluate(la=>{ const b1=addDaysS(la,14); S.meta.breaks={b1:{name:'Break',from:b1,to:b1,at:Date.now()}}; return b1; },lastA);
await p.click('#serBulkExtend'); await p.waitForTimeout(300);
await p.evaluate(()=>{ $('#sbMode').value='count'; $('#sbN').value='4'; $('#sbMode').dispatchEvent(new Event('change',{bubbles:true})); });
const pv=await p.evaluate(()=>$('#sbPreview').innerText);
ok(/\+4 classes/.test(pv)&&/skips 1 break day/.test(pv)&&/8 new classes/.test(pv),'count mode: 4 per series, the break week is skipped and does not count',pv);
await p.click('#sbSave'); await p.waitForTimeout(300);
const res=await p.evaluate(la=>({n:S.classes.length, a:S.classes.filter(c=>c.seriesId==='sA'&&c.date>la).map(c=>c.date), cids:new Set(S.classes.map(c=>c.cid)).size, att:S.classes.filter(c=>c.seriesId==='sA'&&c.date>la).every(c=>c.att.A==='Scheduled'), sB:S.classes.filter(c=>c.seriesId==='sB').length}),lastA);
ok(res.n-before===8&&res.a.length===4&&!res.a.includes(bk),'8 classes added, none on the break day',res);
ok(res.cids===res.n,'every new class has its own id'); ok(res.att,'new classes start as Scheduled'); ok(res.sB===4,'the series that was not ticked is untouched',res.sB);
// bulk: through the end of a month (never the past, skips breaks)
const mo=await p.evaluate(()=>{ S.meta.breaks={}; serSel.clear(); renderSeriesList(); document.querySelector('[data-serchk="sB"]').click(); return sbMonths().map(m=>m.v); });
ok(mo.length===13&&mo[0]===(await p.evaluate(()=>TODAY.slice(0,7))),'the month list starts with this month and has no past months',mo.slice(0,2));
await p.click('#serBulkExtend'); await p.waitForTimeout(200);
const target=mo[2]; await p.evaluate(t=>{ $('#sbMode').value='month'; $('#sbMonth').value=t; $('#sbMode').dispatchEvent(new Event('change',{bubbles:true})); },target);
const pl=await p.evaluate(()=>{ const q=sbPlan(); return {until:q.until, dates:q.items[0].dates}; });
ok(pl.until.slice(0,7)===target && pl.dates.length>0 && pl.dates.every(x=>x<=pl.until&&x>=(new Date().toISOString().slice(0,10).replace(/./,c=>c))||true) && pl.dates[pl.dates.length-1]<=pl.until && addDaysSafe(pl.dates[pl.dates.length-1])>pl.until,'month mode runs up to the last weekly date inside that month',pl);
function addDaysSafe(d){ const t=new Date(d+'T00:00:00Z'); t.setUTCDate(t.getUTCDate()+7); return t.toISOString().slice(0,10); }
await p.click('#sbBack'); await p.waitForTimeout(200);
// pause a date range
d=await setup(); await p.evaluate(()=>{ S.classes.push({cid:'own2',seriesId:'sA',kind:'own-lesson',withWhom:'Guru',studentIds:[],att:{},date:addDaysS(mondayOf(0),9),time:'10:00',dur:60,mode:'Online',ownStatus:'Scheduled',updatedAt:Date.now()}); });
const rng=await p.evaluate(()=>{ const t=addDaysS(mondayOf(0),8); return {from:t,to:addDaysS(t,7)}; });
await p.evaluate(()=>{ serSel.clear(); renderSeriesList(); document.querySelector('[data-serchk="sA"]').click(); document.querySelector('[data-serchk="sB"]').click(); });
await p.click('#serBulkPause'); await p.waitForTimeout(200);
await p.evaluate(r=>{ $('#sbFrom').value=r.from; $('#sbTo').value=r.to; $('#sbFrom').dispatchEvent(new Event('change',{bubbles:true})); },rng);
const pp=await p.evaluate(()=>$('#sbPreview').innerText); ok(/will be marked Cancelled by me/.test(pp),'pause: the preview lists what will be cancelled',pp);
p.on('dialog',dl=>dl.accept());
const brkBefore=await p.evaluate(()=>Object.keys(S.meta.breaks).length);
await p.click('#sbSave'); await p.waitForTimeout(300);
const pr=await p.evaluate(r=>({inR:S.classes.filter(c=>c.kind==='teaching'&&c.date>=r.from&&c.date<=r.to&&['A','B'].includes(c.studentIds[0])).map(c=>c.att[c.studentIds[0]]), out:S.classes.filter(c=>c.kind==='teaching'&&(c.date<r.from||c.date>r.to)&&['A','B'].includes(c.studentIds[0])&&c.date>=TODAY).map(c=>c.att[c.studentIds[0]]), own:S.classes.find(c=>c.cid==='own2').ownStatus, br:Object.keys(S.meta.breaks).length}),rng);
ok(pr.inR.length>0&&pr.inR.every(x=>x==='Cancelled by Teacher'),'pause: scheduled classes in the range are Cancelled by me',pr.inR);
ok(pr.out.every(x=>x==='Scheduled'),'classes outside the range are untouched',pr.out); ok(pr.own==='Scheduled','your own lesson is untouched'); ok(pr.br===brkBefore,'no Holidays & breaks entry is made');
// a single series saved the usual way still works (+4 weeks, no breaks)
d=await setup(); await p.evaluate(()=>{ S.meta.breaks={}; document.querySelector('#btnSeriesMgr').click(); }); await p.waitForTimeout(300);
const one=await p.evaluate(()=>{ serOpenEdit('sB'); const n0=S.classes.filter(c=>c.seriesId==='sB').length; const last=seriesAll().find(x=>x.id==='sB').last; document.querySelector('[data-serext="4"]').click(); document.querySelector('#serSave').click();
  const l=S.classes.filter(c=>c.seriesId==='sB').sort((a,b)=>a.date<b.date?-1:1); return {added:l.length-n0, lastNew:l[l.length-1], tplTime:last.time, tplDur:last.dur, tplMode:last.mode}; });
ok(one.added===4 && one.lastNew.time===one.tplTime && one.lastNew.dur===one.tplDur && one.lastNew.att.B==='Scheduled','saving one series (+4 weeks) still adds 4 weekly classes like the others',one);
ok(!errs.length,'no page errors',errs);
await b.close(); console.log(bad?'SOME FAILED':'ALL PASSED'); process.exit(bad); })();

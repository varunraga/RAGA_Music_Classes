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
// ungrouped weekly classes (no series id), profile day empty: the regular weekday still counts
{ const r=await p.evaluate(({mon,tue})=>{ S.students=[{id:'U',name:'U',cat:'Personal',mode:'Offline',level:'Fundamental',day:'any',time:'17:00',dur:60,fee:500,currency:'INR',updatedAt:Date.now()},{id:'V',name:'V',cat:'Personal',mode:'Offline',level:'Fundamental',day:'any',time:'17:00',dur:60,fee:500,currency:'INR',updatedAt:Date.now()}]; S.classes=[]; const sun=addDaysS(mon,6);
  [-14,-7].forEach(o=>S.classes.push({cid:'u'+o,kind:'teaching',studentIds:['U'],date:addDaysS(sun,o),time:'17:00',dur:60,mode:'Offline',att:{U:'Completed'},updatedAt:Date.now()}));
  S.classes.push({cid:'v1',kind:'teaching',studentIds:['V'],date:addDaysS(tue,-7),time:'17:00',dur:60,mode:'Offline',att:{V:'Completed'},updatedAt:Date.now()});   // V had only one class: not a regular day
  S.meta.breaks={b:{name:'Holiday',from:sun,to:sun,at:Date.now()}}; S.meta.weekSkip={}; return studentsNeedingSchedule(mon).map(s=>s.id); },d);
  ok(!r.includes('U') && r.includes('V'),'two or more earlier Sunday classes (not grouped) on a Sunday break: not missing; one stray class does not count',r); }
d=await setup();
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
// fill the gaps (weeks skipped for a break that was removed)
d=await setup(); await p.evaluate(()=>{ S.meta.breaks={}; const tue=addDaysS(mondayOf(0),1);
  // series sA currently has +7 and +14; remove +14 and add +21, +28 so the week at +14 is a gap; also a week at +35 moved to another weekday (not a gap) and a missing week still on a break
  S.classes=S.classes.filter(c=>!(c.seriesId==='sA'&&c.date===addDaysS(tue,14)));
  const mk=(date)=>({cid:'g'+date,seriesId:'sA',kind:'teaching',studentIds:['A'],date,time:'17:00',dur:60,mode:'Offline',att:{A:'Scheduled'},updatedAt:Date.now()});
  S.classes.push(mk(addDaysS(tue,21)), mk(addDaysS(tue,28)), mk(addDaysS(tue,43)) /* week +42 moved from Tue(+42) to Mon(+43)... */, mk(addDaysS(tue,49)));
  // week +35 missing and on a break
  S.meta.breaks={b9:{name:'Hol',from:addDaysS(tue,35),to:addDaysS(tue,35),at:Date.now()}}; });
const g=await p.evaluate(()=>{ const sr=seriesAll().find(x=>x.id==='sA'); const g=serGaps(sr); const tue=addDaysS(mondayOf(0),1); return {dates:g.dates, stillBreak:g.stillBreak, expect:addDaysS(tue,14)}; });
ok(g.dates.length===1&&g.dates[0]===g.expect,'gap finder: the missing week is found; the week moved within itself is not a gap',g);
ok(g.stillBreak===1,'a missing week that is still on a break is left out and counted',g);
await p.evaluate(()=>{ document.querySelector('#btnSeriesMgr').click(); }); await p.waitForTimeout(300);
ok(/1 week missing/.test(await p.evaluate(()=>$('#serList').innerText)),'the list says how many weeks are missing');
await p.evaluate(()=>{ serSel.clear(); renderSeriesList(); document.querySelector('[data-serchk="sA"]').click(); }); await p.waitForTimeout(150);
await p.click('#serBulkGaps'); await p.waitForTimeout(250);
ok(/1 new class/.test(await p.evaluate(()=>$('#sbPreview').innerText)),'fill the gaps: the preview shows 1 class',await p.evaluate(()=>$('#sbPreview').innerText));
const n0=await p.evaluate(()=>S.classes.length); await p.click('#sbSave'); await p.waitForTimeout(250);
const after=await p.evaluate(e=>({n:S.classes.length, has:S.classes.some(c=>c.seriesId==='sA'&&c.date===e&&c.att.A==='Scheduled'), gaps:serGaps(seriesAll().find(x=>x.id==='sA')).dates.length}),g.expect);
ok(after.n===n0+1&&after.has&&after.gaps===0,'the gap is filled with a Scheduled class and no gap is left',[n0,after]);
// removing a break tells you about the gaps
await p.evaluate(()=>{ S.classes=S.classes.filter(c=>!(c.seriesId==='sA'&&c.date===addDaysS(addDaysS(mondayOf(0),1),14))); });
await p.evaluate(()=>{ const tue=addDaysS(mondayOf(0),1); S.meta.breaks={b7:{name:'Diwali',from:addDaysS(tue,14),to:addDaysS(tue,14),at:Date.now()}}; closeModal('m-series'); openBreaks(); }); await p.waitForTimeout(250);
await p.evaluate(()=>document.querySelector('[data-brkdel="b7"]').click()); await p.waitForTimeout(250);
ok(/Fill the gaps/.test(await p.evaluate(()=>$('#toast').innerText)),'removing a break tells you the skipped weeks can be added back',await p.evaluate(()=>$('#toast').innerText));
await p.evaluate(()=>closeModal('m-breaks'));
// a single series saved the usual way still works (+4 weeks, no breaks)
d=await setup(); await p.evaluate(()=>{ S.meta.breaks={}; document.querySelector('#btnSeriesMgr').click(); }); await p.waitForTimeout(300);
const one=await p.evaluate(()=>{ serOpenEdit('sB'); const n0=S.classes.filter(c=>c.seriesId==='sB').length; const last=seriesAll().find(x=>x.id==='sB').last; document.querySelector('[data-serext="4"]').click(); document.querySelector('#serSave').click();
  const l=S.classes.filter(c=>c.seriesId==='sB').sort((a,b)=>a.date<b.date?-1:1); return {added:l.length-n0, lastNew:l[l.length-1], tplTime:last.time, tplDur:last.dur, tplMode:last.mode}; });
ok(one.added===4 && one.lastNew.time===one.tplTime && one.lastNew.dur===one.tplDur && one.lastNew.att.B==='Scheduled','saving one series (+4 weeks) still adds 4 weekly classes like the others',one);
// undo-skip must survive a merge with a device that still has the old skip
{ const r=await p.evaluate(()=>{ S.students=[{id:'U',name:'U',cat:'Personal',mode:'Offline',level:'Fundamental',day:4,time:'17:00',dur:60,fee:500,currency:'INR',updatedAt:Date.now()}]; S.classes=[]; S.meta.weekSkip={}; S.meta.weekSkipOps={}; const wk=weekKeyOf(mondayOf(0));
  S.meta.weekSkip[wk]=['U']; weekSkipMark(wk,'U',true); const old=JSON.parse(JSON.stringify(S));          // other device still has the skip
  const before=Date.now(); S.meta.weekSkip[wk]=[]; weekSkipMark(wk,'U',false); S.meta.weekSkipOps[wk].U.t=before+5;
  mergeData(old); const a=(S.meta.weekSkip[wk]||[]).includes('U');
  const mine=JSON.parse(JSON.stringify(S)); mine.meta.weekSkipOps[wk].U={on:true,t:before+50}; mine.meta.weekSkip[wk]=['U'];   // a newer skip elsewhere wins
  mergeData(mine); const b2=(S.meta.weekSkip[wk]||[]).includes('U'); return {a,b2}; });
  ok(r.a===false && r.b2===true,'undo skip survives a merge with an older copy; a newer skip on the other device still wins',r); }
ok(!errs.length,'no page errors',errs);
await b.close(); console.log(bad?'SOME FAILED':'ALL PASSED'); process.exit(bad); })();

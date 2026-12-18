const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const errs=[];
 for(const [n,vp] of [['phone',{width:390,height:844}],['desktop',{width:1200,height:900}]]){
 const p=await (await b.newContext({viewport:vp})).newPage(); p.on('pageerror',e=>errs.push(e.message)); const w=ms=>p.waitForTimeout(ms), ev=f=>p.evaluate(f);
 await p.goto('http://localhost:8767/index.html'); await w(2500);
 const closeAll=()=>ev(()=>document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)));
 await ev(()=>{
  const T=TODAY, mk=(id,name,cat,fee,feeRaga,level)=>({id,name,cat,level:level||'Fundamental',fee,feeOnline:null,feeRaga,mode:'Offline',updatedAt:1,createdAt:1,mobile:''});
  S.students=[mk('sp','Pia Personal','Personal',660,0),mk('sr','Ravi Raga','RAGA',0,300)];
  const cls=(id,date,sid,att,inr)=>({id,date,time:'17:00',duration:60,mode:'Offline',studentIds:[sid],att:{[sid]:att},inr:inr?{[sid]:inr}:{},kind:'class'});
  S.classes=[cls('c1','2026-12-10','sp','Completed',660),cls('c2','2026-12-20','sp','Scheduled'),cls('c3','2026-12-10','sr','Completed',300),cls('c4','2026-12-20','sr','Scheduled')];
  S.payments=[]; S.withdrawals=[]; persist(); renderAll(); }); await closeAll();
 const before=await ev(()=>[sumCompleted(sById('sp'),null),sumCompleted(sById('sr'),null)]);
 // entry points
 await ev(()=>go('students')); await w(400);
 ok(await ev(()=>!!document.querySelector('#studentsTable [data-lvl="sp"]')),n+' Students list has Change level / rate button');
 if(n==='phone') ok(await ev(()=>getComputedStyle(document.querySelector('#studentsTable [data-lvl="sp"]')).display==='none'),n+' hidden until the ⋯ menu is open');
 await ev(()=>openStudentModal('sp')); await w(300);
 ok(await ev(()=>$('#lvlLinkRow').style.display!=='none'),n+' Edit pop-up has the link');
 await ev(()=>$('#stuLvlLink').click()); await w(300);
 ok(await ev(()=>document.querySelector('#m-lvl').classList.contains('open') && !document.querySelector('#m-student').classList.contains('open')),n+' link opens Change level / rate and closes Edit');
 await closeAll();
 await ev(()=>openProfile('sp')); await w(400);
 ok(await ev(()=>!!document.querySelector('#profLvl')),n+' profile has the button'); await closeAll();
 // Personal: change level + fee from 17 Dec
 await ev(()=>openLevelRate('sp')); await w(300);
 await ev(()=>{ $('#lvLevel').value='Intermediate'; $('#lvFee').value='840'; $('#lvFrom').value='2026-12-17'; $('#lvFrom').dispatchEvent(new Event('input')); });
 ok(await ev(()=>/1 scheduled class/.test($('#lvAffects').textContent)),n+' Affects line counts scheduled classes: '+await ev(()=>$('#lvAffects').textContent));
 await p.screenshot({path:`/tmp/nc/lv_${n}_form.png`});
 await ev(()=>$('#lvSave').click()); await w(300);
 ok(await ev(()=>{ const s=sById('sp'); return s.hist.length===2 && s.hist[0].from==='' && s.hist[0].fee===660 && s.hist[1].fee===840 && s.hist[1].level==='Intermediate'; }),n+' history has old and new lines');
 ok(await ev(()=>{ const s=sById('sp'); return s.level==='Intermediate' && s.fee===840; }),n+' current values updated (today is after 17 Dec)');
 ok(await ev(()=>unitFee(sById('sp'),'Offline','2026-12-10')===660 && unitFee(sById('sp'),'Offline','2026-12-20')===840),n+' unitFee is dated');
 ok(await ev(()=>sumCompleted(sById('sp'),null))===before[0],n+' totals already worked out unchanged');
 await p.screenshot({path:`/tmp/nc/lv_${n}_hist.png`});
 await closeAll();

 ok(await ev(()=>classFeeShown(sById('sp'),S.classes.find(c=>c.id==='c1'))==='₹660' || /660/.test(classFeeShown(sById('sp'),S.classes.find(c=>c.id==='c1')))),n+' old completed class shows old amount');
 ok(await ev(()=>/840/.test(classFeeShown(sById('sp'),S.classes.find(c=>c.id==='c2')))),n+' scheduled class shows new rate');
 ok(await ev(()=>levelLabelFor(sById('sp'),'2026-12').includes('Fundamental') && levelLabelFor(sById('sp'),'2026-12').includes('Intermediate')),n+' month with the change shows both levels');
 ok(await ev(()=>feeLabelFor(sById('sp'),'2026-12',false).includes('→')),n+' billing fee shows old → new');
 ok(await ev(()=>levelLabelFor(sById('sp'),'2026-11')==='Fundamental'),n+' earlier month shows old level');
 ok(await ev(()=>/Fundamental/.test(invoiceHTML(sById('sp'),'2026-12'))),n+' invoice renders with history');
 // fee only change
 await ev(()=>openLevelRate('sp')); await ev(()=>{ $('#lvFee').value='900'; $('#lvFrom').value='2027-03-01'; $('#lvSave').click(); }); await w(200);
 ok(await ev(()=>{ const s=sById('sp'); return s.hist.length===3 && s.hist[2].level==='Intermediate' && s.hist[2].fee===900 && s.fee===840; }),n+' fee-only change in the future keeps today\'s values');
 // no-op
 await ev(()=>{ $('#lvFee').value='900'; $('#lvLevel').value='Intermediate'; $('#lvFrom').value='2027-04-01'; $('#lvSave').click(); }); await w(200);
 ok(await ev(()=>sById('sp').hist.length===3),n+' a change that changes nothing is not added');
 // remove last line
 await ev(()=>{ window.confirm=()=>true; });
 await ev(()=>document.querySelector('[data-lvdel="2"]').click()); await w(100);
 await closeAll();
 // Edit corrects current entry
 await ev(()=>openStudentModal('sp')); await w(300); await ev(()=>{ $('#fFee').value='850'; }); await p.click('#stuSave'); await w(400);
 ok(await ev(()=>{ const s=sById('sp'); return s.fee===850 && s.hist.length===2 && s.hist[1].fee===850 && s.hist[0].fee===660; }),n+' Edit corrects the current line without adding history');
 // RAGA earlier flow
 await ev(()=>{ sById('sr').level='Intermediate'; sById('sr').feeRaga=400; persist(); renderAll(); openLevelRate('sr'); }); await w(300);
 ok(await ev(()=>$('#lvEarlier').offsetParent!==null && $('#lvFeeRF').style.display!=='none'),n+' RAGA: Add earlier button + rate field');
 await ev(()=>$('#lvEarlier').click());
 await ev(()=>{ $('#lvLevel').value='Fundamental'; $('#lvFeeR').value='300'; $('#lvFrom').value='2026-12-16'; $('#lvSave').click(); }); await w(300);
 ok(await ev(()=>{ const s=sById('sr'); return s.hist.length===2 && s.hist[0].level==='Fundamental' && s.hist[0].feeRaga===300 && s.hist[1].from==='2026-12-17' && s.hist[1].feeRaga===400 && s.feeRaga===400; }),n+' RAGA earlier flow builds two lines');
 ok(await ev(()=>ragaRate(sById('sr'),'2026-12-10')===300 && ragaRate(sById('sr'),'2026-12-20')===400),n+' ragaRate is dated');
 ok(await ev(()=>sumCompleted(sById('sr'),null))===before[1],n+' RAGA totals unchanged');
 await p.screenshot({path:`/tmp/nc/lv_${n}_raga.png`});
 await ev(()=>{ go('earnings'); }); await w(400); await closeAll();
 ok(await ev(()=>{ try{ return typeof statementDocHTML(sById('sr'),'2026-12')==='string'; }catch(e){ return false; } }),n+' RAGA statement renders');
 }
 ok(!errs.length,'no page errors '+errs.join(' | ')); await b.close(); process.exit(bad);
})();

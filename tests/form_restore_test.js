// A form you were typing in (class, student, payment, withdrawal) comes back after a refresh, and is checked against what changed meanwhile. Run: node tests/form_restore_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
const open=()=>[...document.querySelectorAll('.modal-backdrop.open')].map(m=>m.id).filter(i=>i!=='m-reminder'&&i!=='m-whatsnew');
(async()=>{ const port=process.argv[2]; const b=await chromium.launch(); const url='http://localhost:'+port+'/index.html';
async function fresh(){ const ctx=await b.newContext({viewport:{width:393,height:852}}); const p=await ctx.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.dialogs=[]; p.answer=true; p.on('dialog',d=>{ p.dialogs.push(d.message()); d.accept? (p.answer?d.accept():d.dismiss()):0; });
  await p.goto(url); await p.waitForTimeout(1800); await p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
  await p.evaluate(()=>{ if(!S.students.some(s=>s.id==='st_a')){ S.students.push({id:'st_a',name:'Asha Test',cat:'Personal',mode:'Offline',level:'Fundamental',day:1,time:'17:00',dur:60,fee:500,currency:'INR',createdAt:new Date().toISOString(),updatedAt:Date.now()}); } if(!S.classes.some(c=>c.cid==='cl_a')){ S.classes.push({cid:'cl_a',kind:'teaching',studentIds:['st_a'],date:'2030-03-04',time:'17:00',dur:60,mode:'Offline',att:{st_a:'Scheduled'},topic:'',hw:'',updatedAt:Date.now()}); } if(!S.payments.some(c=>c.pid==='pay_a')) S.payments.push({pid:'pay_a',studentId:'st_a',month:'2030-03',date:'2030-03-05',amount:500,mode:'UPI',ref:''}); if(!S.withdrawals.some(c=>c.wid==='wd_a')) S.withdrawals.push({wid:'wd_a',date:'2030-03-06',amount:1000,mode:'UPI',ref:'',remarks:''}); persist(); });
  return p; }
const type=async(p,sel,t)=>{ const vis=await p.isVisible(sel); if(vis){ await p.click(sel); await p.keyboard.press('Control+A'); await p.keyboard.type(t); } else await p.evaluate(([sel,t])=>{ const f=document.querySelector(sel); modalDirty.add(f.closest('.modal-backdrop').id); f.value=t; f.dispatchEvent(new Event('input',{bubbles:true})); },[sel,t]); };
const reload=async p=>{ await p.reload(); await p.waitForTimeout(3500); };
// 1 new class
{ const p=await fresh(); await p.evaluate(()=>openClassModal(null)); await p.waitForTimeout(300); await p.focus('#cDur'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(600);
  await reload(p); ok((await p.evaluate(open)).join()==='m-class','a new class form is open again after a refresh',await p.evaluate(open)); const dur0=await p.evaluate(()=>$('#cDur').value); ok(dur0!=='60','the picked duration came back (typed with the keyboard)',dur0);
  await p.evaluate(()=>closeModal('m-class')); await reload(p); ok((await p.evaluate(open)).length===0,'a closed form does not come back'); ok(!p.dialogs.length&&!p.errs.length,'no questions or errors',[p.dialogs,p.errs]); await p.context().close(); }
// 2 edit an existing class, unchanged
{ const p=await fresh(); await p.evaluate(()=>openClassModal('cl_a')); await p.waitForTimeout(300); await type(p,'#cHw','practise varnam'); await p.waitForTimeout(600);
  await reload(p); ok((await p.evaluate(open)).join()==='m-class' && await p.evaluate(()=>editingClassId)==='cl_a' && await p.evaluate(()=>$('#cHw').value)==='practise varnam','editing a class: the same class and the typed value come back',[await p.evaluate(open),await p.evaluate(()=>$('#cHw').value)]); ok(!p.dialogs.length,'no question when nothing changed',p.dialogs); await p.context().close(); }
// 3 changed on another device: keep my edits / discard
for(const keep of [true,false]){ const p=await fresh(); await p.evaluate(()=>openClassModal('cl_a')); await p.waitForTimeout(300); await type(p,'#cHw','practise varnam'); await p.waitForTimeout(600);
  await p.evaluate(()=>{ const c=S.classes.find(x=>x.cid==='cl_a'); c.topic='changed elsewhere'; c.updatedAt=Date.now(); persist(); }); p.answer=keep;
  await reload(p); const o=await p.evaluate(open);
  ok(p.dialogs.length===1&&/changed on another device/.test(p.dialogs[0]),'changed elsewhere: it asks',p.dialogs);
  ok(keep ? (o.join()==='m-class' && await p.evaluate(()=>$('#cHw').value)==='practise varnam') : o.length===0,keep?'keep: the form is back with my edits':'discard: nothing opens',o);
  ok(await p.evaluate(()=>S.classes.find(x=>x.cid==='cl_a').topic)==='changed elsewhere','the saved class is untouched either way');
  if(!keep){ await reload(p); ok((await p.evaluate(open)).length===0&&p.dialogs.length===1,'a discarded draft does not ask again'); } await p.context().close(); }
// 4 deleted on another device
{ const p=await fresh(); await p.evaluate(()=>openClassModal('cl_a')); await p.waitForTimeout(300); await type(p,'#cHw','practise varnam'); await p.waitForTimeout(600);
  await p.evaluate(()=>{ S.classes=S.classes.filter(x=>x.cid!=='cl_a'); persist(); });
  await reload(p); ok(p.dialogs.length===1&&/deleted on another device/.test(p.dialogs[0]),'deleted elsewhere: it asks',p.dialogs);
  ok((await p.evaluate(open)).join()==='m-class' && await p.evaluate(()=>editingClassId)===null,'accepting opens it as a NEW class, not the deleted one'); await p.context().close(); }
// 5 duplicate of a saved one
{ const p=await fresh(); await p.evaluate(()=>{ openClassModal(null); }); await p.waitForTimeout(300);
  await p.selectOption('#cStu1','st_a'); await p.fill('#cDate','2030-03-04'); await p.fill('#cTime','17:00'); await p.evaluate(()=>{ modalDirty.add('m-class'); $('#cTime').dispatchEvent(new Event('input',{bubbles:true})); }); await p.waitForTimeout(600);
  await p.answer; p.answer=false; await reload(p); ok(p.dialogs.length===1&&/already saved/.test(p.dialogs[0]),'a duplicate of a saved class: it asks',p.dialogs); ok((await p.evaluate(open)).length===0,'declining discards the duplicate form'); await p.context().close(); }
// 6 student, payment, withdrawal
{ const p=await fresh(); await p.evaluate(()=>openStudentModal(null)); await p.waitForTimeout(300); await type(p,'#fName','Typed Name'); await p.waitForTimeout(500); await reload(p);
  ok((await p.evaluate(open)).join()==='m-student' && await p.evaluate(()=>$('#fName').value)==='Typed Name','student form comes back with the typed name'); await p.context().close(); }
{ const p=await fresh(); await p.evaluate(()=>openPayNew()); await p.waitForTimeout(300); await type(p,'#payAmount','1234'); await type(p,'#payRef','abc'); await p.waitForTimeout(500); await reload(p);
  ok((await p.evaluate(open)).join()==='m-pay' && await p.evaluate(()=>$('#payAmount').value)==='1234' && await p.evaluate(()=>$('#payRef').value)==='abc','payment form comes back with the typed amount and reference'); await p.context().close(); }
{ const p=await fresh(); await p.evaluate(()=>openWdNew()); await p.waitForTimeout(300); await type(p,'#wdAmount','777'); await p.waitForTimeout(500); await reload(p);
  ok((await p.evaluate(open)).join()==='m-wd' && await p.evaluate(()=>$('#wdAmount').value)==='777','withdrawal form comes back with the typed amount'); ok(!(await p.errs.length),'no page errors',p.errs); await p.context().close(); }
// 7 editing a saved student, payment and withdrawal: unchanged records come back without a question; a changed one asks
for(const [name,openJs,field,val,mut] of [['student',"openStudentModal('st_a')",'#fNotes','typed note',"S.students.find(x=>x.id==='st_a').notes='x'"],['payment',"startPayEdit('pay_a')",'#payRef','R1',"S.payments.find(x=>x.pid==='pay_a').amount=999"],['withdrawal',"startWdEdit('wd_a')",'#wdRemarks','R2',"S.withdrawals.find(x=>x.wid==='wd_a').amount=5"]]){
  for(const changed of [false,true]){ const p=await fresh(); await p.evaluate(openJs); await p.waitForTimeout(400); await p.evaluate(([f,v])=>{ const e=document.querySelector(f); modalDirty.add(e.closest('.modal-backdrop').id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); },[field,val]); await p.waitForTimeout(500);
    if(changed) await p.evaluate(m=>{ eval(m); persist(); },mut); await reload(p);
    ok(changed ? p.dialogs.length===1 : (!p.dialogs.length && (await p.evaluate(open)).length===1 && await p.evaluate(f=>document.querySelector(f).value,field)===val), name+(changed?': changed elsewhere asks':': unchanged comes back without a question'),[p.dialogs.map(d=>d.slice(0,40)),await p.evaluate(open)]); await p.context().close(); } }
await b.close(); console.log(bad?'SOME FAILED':'ALL PASSED'); process.exit(bad); })();

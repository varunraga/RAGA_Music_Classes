// A refresh (or a sync reload) in the same session comes back to the same page, the same student and the same scroll position; a fresh launch opens the Dashboard; forms are not restored. Run: node tests/session_restore_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
const view=()=>document.querySelector('.view.active').id.replace('view-','');
(async()=>{ const port=process.argv[2]; const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:393,height:852}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await ctx.addInitScript(()=>{ document.addEventListener('DOMContentLoaded',()=>{ const d=document.createElement('div'); d.style.height='3000px'; const v=document.querySelector('#view-students'); if(v) v.appendChild(d); }); });
const url='http://localhost:'+port+'/index.html';
const closeAll=()=>p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
await p.goto(url); await p.waitForTimeout(1800); await closeAll();
ok(await p.evaluate(view)==='dashboard','a fresh launch opens the Dashboard');
await p.evaluate(()=>document.querySelector('.bnav[data-view="calendar"]').click()); await p.waitForTimeout(400);
await p.reload(); await p.waitForTimeout(2200); await closeAll();
ok(await p.evaluate(view)==='calendar','after a refresh the same page (Calendar) is open',await p.evaluate(view));
// scroll position
await p.evaluate(()=>document.querySelector('.bnav[data-view="students"]').click()); await p.waitForTimeout(400);
await p.evaluate(()=>{ const d=document.createElement('div'); d.id='tallPad'; d.style.height='3000px'; document.querySelector('#view-students').appendChild(d); window.scrollTo(0,700); }); await p.waitForTimeout(500);
const y0=await p.evaluate(()=>Math.round(scrollY)); ok(y0>=600,'the page is scrolled before the refresh',y0);
await p.reload(); await p.waitForTimeout(3200); await closeAll();
ok(await p.evaluate(view)==='students','Students page restored');
const y1=await p.evaluate(()=>Math.round(scrollY)); ok(Math.abs(y1-y0)<=40,'the scroll position is restored',[y0,y1]);
// a student's page
await p.evaluate(()=>{ if(!(S.students||[]).length){ S.students=S.students||[]; S.students.push({id:'sx1',name:'Test Student',createdAt:new Date().toISOString()}); persistLazy&&persistLazy(); } openProfile(S.students[0].id); }); await p.waitForTimeout(500);
const sid=await p.evaluate(()=>profileId);
await p.reload(); await p.waitForTimeout(2500); await closeAll();
ok(await p.evaluate(view)==='student' && await p.evaluate(()=>profileId)===sid,'the same student profile is open after a refresh',[await p.evaluate(view)]);
// forms are not restored
await p.evaluate(()=>{ openModal('m-class'); }); await p.waitForTimeout(300);
await p.reload(); await p.waitForTimeout(2500);
ok(await p.evaluate(()=>[...document.querySelectorAll('.modal-backdrop.open')].map(m=>m.id).filter(i=>i!=='m-reminder'&&i!=='m-whatsnew').length)===0,'an open form is not restored');
// a new session (nothing kept) opens the Dashboard
const p2=await (await b.newContext({viewport:{width:393,height:852}})).newPage(); await p2.goto(url); await p2.waitForTimeout(1800);
ok(await p2.evaluate(view)==='dashboard','a new session opens the Dashboard');
ok(!errs.length,'no page errors',errs);
await b.close(); console.log(bad?'SOME FAILED':'ALL PASSED'); process.exit(bad); })();

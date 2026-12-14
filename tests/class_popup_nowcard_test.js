const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch();
 for(const w of [390,1100]){ const p=await (await b.newContext({viewport:{width:w,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  let dlg=0; p.on('dialog',d=>{dlg++; d.dismiss();});
  await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
  const g=f=>p.evaluate(f);
  await g(()=>{ const hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); const now=new Date(), t1=new Date(now-5*60000);
   S.students.push({id:'s1',name:'Sample student',cat:'Personal',category:'Personal',mode:'Online',offlineFee:800,onlineFee:800,status:'active',createdAt:Date.now()});
   S.classes.push({cid:'c1',kind:'teaching',studentIds:['s1'],date:TODAY,time:hm(t1),dur:60,mode:'Online',mat:{},att:{s1:'Scheduled'},startedAt:+t1,link:'https://example.com/meet',createdAt:Date.now()});
   S.classes.push({cid:'c9',kind:'teaching',studentIds:['s1'],date:'2026-12-01',time:'17:00',dur:60,mode:'Online',mat:{},att:{s1:'Completed'},topic:'Topic text',hw:'Homework text',createdAt:Date.now()});
   renderAll(); renderJoinCard(); });
  await p.waitForTimeout(600);
  // ---- Now card
  ok(await g(()=>!!document.querySelector('#liveCard [data-cardhw]')),w+' now card: homework box present');
  ok((await g(()=>document.querySelector('#liveCard .live-manage').textContent)).includes('Manage'),w+' now card: Manage labelled');
  ok(await g(()=>{const j=document.querySelector('#liveCard .btn.join'),c=document.querySelector('#liveCard .live-card'); return j.getBoundingClientRect().width>c.getBoundingClientRect().width*0.8;}),w+' now card: Join full width');
  ok(await g(()=>{const d=document.querySelector('#liveCard .live-done'),c=document.querySelector('#liveCard .live-card'); return d.getBoundingClientRect().width>c.getBoundingClientRect().width*0.8;}),w+' now card: Class done full width');
  await p.fill('#liveCard [data-cardhw]','Practice the new item'); await p.waitForTimeout(900);
  ok(await g(()=>S.classes.find(c=>c.cid==='c1').hw==='Practice the new item'),w+' now card: homework saved after typing');
  await p.fill('#liveCard [data-cardhw]','Final homework'); await g(()=>document.querySelector('#liveCard .live-done').click()); await p.waitForTimeout(700);
  ok(await g(()=>{const c=S.classes.find(c=>c.cid==='c1'); return c.hw==='Final homework' && c.att.s1==='Completed';}),w+' now card: Class done keeps homework and completes class');
  await g(()=>closeModal('m-class')); await p.waitForTimeout(300);
  await g(()=>{ const hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); const t=new Date(Date.now()-3*60000); S.classes.push({cid:'c2',kind:'teaching',studentIds:['s1'],date:TODAY,time:hm(t),dur:60,mode:'Online',mat:{},att:{s1:'Scheduled'},startedAt:+t,link:'https://example.com/m',createdAt:Date.now()}); renderAll(); renderJoinCard(); });
  await p.waitForTimeout(500); await p.evaluate(()=>{window.scrollTo(0,0)}); await p.screenshot({path:`/tmp/nc/now-${w}.png`});
  await g(()=>document.querySelectorAll('.modal-backdrop.open').forEach(e=>e.classList.remove('open'))); await p.fill('#liveCard [data-cardhw]','From card'); await g(()=>document.querySelector('#liveCard .live-manage').click()); await p.waitForTimeout(700);
  ok(await g(()=>document.querySelector('#cHw').value==='From card'),w+' now card: Manage opens with the typed homework');
  // ---- Manage class (existing)
  ok(await g(()=>{const m=document.querySelector('#m-class .modal'); const ids=['clsDetailsWrap','attBlock','topicHwBlock','matBlock']; const pos=ids.map(i=>[...m.querySelectorAll('*')].indexOf(document.getElementById(i))); return pos.every((x,i)=>i===0||pos[i-1]<x);}),w+' manage: order details, attendance, topic/homework, material');
  ok(await g(()=>getComputedStyle(document.querySelector('#clsTopMore')).display!=='none'),w+' manage: top menu visible for existing class');
  ok(await g(()=>getComputedStyle(document.querySelector('#clsDelete')).display==='none'),w+' manage: footer delete hidden');
  ok(await g(()=>!document.querySelector('#clsBadges').textContent.match(/Scheduled|Completed/)),w+' manage: no repeated status chip');
  ok(await g(()=>!document.querySelector('#clsMoreOpts').open),w+' manage: scheduling fold closed');
  ok(await g(()=>document.querySelector('#clsMoreOpts #cAddStu2')&&document.querySelector('#clsMoreOpts #cFreeBtn')&&!document.querySelector('#clsDetailsBody #cAddStu2')),w+' manage: second student and free slots inside the fold');
  await p.screenshot({path:`/tmp/nc/cls-${w}.png`});
  await p.click('#clsTopMore #clsMoreBtn'); await p.click('#clsMoreDelete'); await p.waitForTimeout(400);
  ok(dlg>=1,w+' manage: Delete from top menu reaches the confirm');
  await p.click('#clsMoreOpts summary'); await p.waitForTimeout(200); await p.click('#cAddStu2'); await p.waitForTimeout(400);
  ok(await g(()=>document.querySelector('#cStu2Field').offsetHeight>0),w+' manage: Add second student opens details and shows the picker');
  await p.screenshot({path:`/tmp/nc/cls-${w}-stu2.png`});
  await g(()=>closeModal('m-class'));
  // ---- New class
  await g(()=>openClassModal()); await p.waitForTimeout(600);
  ok(await g(()=>document.querySelector('#clsDetailsBody').style.display!=='none'),w+' new class: details open');
  ok(await g(()=>!document.querySelector('#clsMoreOpts').open&&getComputedStyle(document.querySelector('#clsTopMore')).display==='none'),w+' new class: fold closed, no top menu');
  await p.selectOption('#cStu1','s1'); await p.fill('#cDate','2027-01-20'); await p.fill('#cTime','18:00'); await p.click('#clsSave'); await p.waitForTimeout(700);
  ok(await g(()=>S.classes.some(c=>c.date==='2027-01-20'&&c.time==='18:00')),w+' new class: still saves');
  await p.screenshot({path:`/tmp/nc/after-${w}.png`});
  ok(errs.length===0,w+' no page errors '+errs.join('|').slice(0,200)); }
 console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

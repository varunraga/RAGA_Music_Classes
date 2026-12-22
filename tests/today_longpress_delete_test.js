// Phone Today list: press and hold a scheduled class and drag it to the bin to delete it; a tap still opens it. node tests/today_longpress_delete_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); let dlg=null; p.on('dialog',d=>{ dlg=d.message(); d.accept(); });
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ S.students.push({id:'tS',name:'Test student',type:'personal',active:true,createdAt:Date.now()});
  const n=new Date(), d=dstr(n);
  S.classes.push({cid:'tC',date:d,time:'23:00',kind:'personal',studentIds:['tS'],att:{tS:'Scheduled'},topic:'T',dur:60,mode:'Online'});
  S.classes.push({cid:'tOld',date:d,time:'00:10',kind:'personal',studentIds:['tS'],att:{tS:'Present'},topic:'T',dur:30,mode:'Online'});
  document.querySelector('.bnav[data-view="calendar"],.nav-btn[data-view="calendar"]').click(); calMode='day'; renderCalendar(); });
 await p.waitForTimeout(600);
 await p.screenshot({path:'/tmp/mx/today_list.png'});
 const cdp=await ctx.newCDPSession(p);
 const box=async sel=>{ const r=await p.evaluate(s=>{const e=document.querySelector(s); if(!e) return null; if(s.indexOf('dvcid')>0) e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:s.indexOf('dvcid')>0?r.left+50:r.left+r.width/2,y:r.top+r.height/2};},sel); return r; };
 const touch=(t,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y}]});
 // a tap opens the class
 await p.waitForTimeout(100); let c=await box('[data-dvcid="tC"]'); await touch('touchStart',c.x,c.y); await p.waitForTimeout(60); await touch('touchEnd'); await p.waitForTimeout(500);
 ok(await p.evaluate(()=>!!document.querySelector('.modal-backdrop.open')),'a quick tap still opens the class'); await p.evaluate(()=>{ document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)); }); await p.waitForTimeout(300);
 // a finished class: hold does nothing
 c=await box('[data-dvcid="tOld"]'); await touch('touchStart',c.x,c.y); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>!document.body.classList.contains('cal-dragging')),'a completed class cannot be lifted'); await touch('touchEnd'); await p.waitForTimeout(300); await p.evaluate(()=>{ document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)); });
 // hold the scheduled one
 c=await box('[data-dvcid="tC"]'); await p.waitForTimeout(300); c=await box('[data-dvcid="tC"]'); await touch('touchStart',c.x,c.y); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>document.body.classList.contains('cal-dragging')),'holding a scheduled class lifts it and shows the bin');
 const bin=await box('.cal-bin'); await touch('touchMove',c.x,c.y+60); await touch('touchMove',bin.x,bin.y); await p.waitForTimeout(300);
 await p.screenshot({path:'/tmp/mx/today_drag.png'});
 ok(await p.evaluate(()=>document.querySelector('.cal-bin').classList.contains('hot')),'over the bin it turns red');
 await touch('touchEnd'); await p.waitForTimeout(600);
 ok(/Delete this class record/.test(dlg||''),'the usual delete question is asked',dlg);
 ok(await p.evaluate(()=>!S.classes.some(x=>x.cid==='tC')),'the class is deleted');
 ok(await p.evaluate(()=>S.classes.some(x=>x.cid==='tOld')),'the other class is untouched');
 ok(await p.evaluate(()=>!document.body.classList.contains('cal-dragging')),'drag state is cleared');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

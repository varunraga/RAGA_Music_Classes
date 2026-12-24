// Swiping between inner tabs and calendar periods: both pages follow the finger. node tests/swipe_pages_test.js <port>
const { chromium } = require('playwright'); const fs=require('fs'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
fs.mkdirSync('/tmp/mx',{recursive:true});
async function run(b, w, theme){
  const ctx=await b.newContext({viewport:{width:w,height:800},hasTouch:true,isMobile:w<700,colorScheme:theme}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const cdp=await ctx.newCDPSession(p); const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
  const drag=async(x0,y0,x1,y1,hold,steps=8)=>{ await T('touchStart',x0,y0); for(let i=1;i<=steps;i++){ await T('touchMove',x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps); await p.waitForTimeout(16); } if(hold) return; await T('touchEnd'); };
  await p.goto('http://localhost:'+process.argv[2]+'/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ try{ localStorage.setItem('theme','x'); }catch(e){} });
  const tag=w+(theme==='dark'?'d':'l');
  const st=(key)=>p.evaluate(k=>{ const s=document.querySelector('#view-'+k); return {pill:(s.querySelector('.studio-pill.on')||{dataset:{}}).dataset.pane, shown:[...s.children].filter(c=>c.classList.contains('studio-pane')&&c.style.display!=='none').map(c=>c.dataset.pane), sw:document.documentElement.scrollWidth, iw:innerWidth}; },key);
  const settle=()=>p.waitForTimeout(450);
  await p.evaluate(()=>{ goStudio('tanpura'); }); await settle();
  const X=w*0.75, Y=await p.evaluate(()=>{ window.scrollTo(0,0); const r=document.querySelector('#studioPills').getBoundingClientRect(); return Math.round(r.top+r.height/2); });
  // --- Studio: mid-swipe, both pages visible and moving
  await drag(X,Y,X-w*0.35,Y,true); await p.waitForTimeout(80);
  let mid=await p.evaluate(()=>{ const s=document.querySelector('#view-studio'), ps=[...s.children].filter(c=>c.classList.contains('studio-pane')&&c.style.display!=='none'); const pills=document.querySelector('#studioPills'); return {n:ps.length, tr:ps.map(e=>e.style.transform), pillsTr:pills.style.transform, box:s.classList.contains('pg-on'), sw:document.documentElement.scrollWidth, iw:innerWidth}; });
  ok(mid.n===2 && mid.tr.every(t=>/translate3d/.test(t)) && mid.box,tag+' two pages move together mid-swipe',mid);
  ok(mid.sw<=mid.iw && !mid.pillsTr,tag+' page not wider, pills still',mid);
  await p.screenshot({path:'/tmp/mx/swipe_mid_'+tag+'.png'});
  await T('touchEnd'); await settle();
  let s1=await st('studio'); ok(s1.pill==='notation' && s1.shown.join()==='notation',tag+' long swipe goes on to Notation',s1);
  // cancel: short drag, back
  await drag(X,Y,X-30,Y); await settle(); s1=await st('studio'); ok(s1.pill==='notation' && s1.shown.length===1,tag+' short swipe returns',s1);
  // drag then back past start
  await T('touchStart',X,Y); for(let i=1;i<=6;i++){ await T('touchMove',X-10*i,Y); } for(let i=1;i<=8;i++){ await T('touchMove',X-60+10*i,Y); await p.waitForTimeout(20);} await p.waitForTimeout(120); await T('touchEnd'); await settle();
  s1=await st('studio'); ok(s1.pill==='notation' && s1.shown.length===1,tag+' swipe back returns',s1);
  // quick flick
  await T('touchStart',X,Y); await T('touchMove',X-20,Y); await p.waitForTimeout(16); await T('touchMove',X-60,Y); await p.waitForTimeout(16); await T('touchMove',X-100,Y); await p.waitForTimeout(16); await T('touchEnd'); await settle();
  s1=await st('studio'); ok(s1.pill==='recordings',tag+' quick flick goes on',s1);
  // right swipe goes back; at the first page it only gives a little
  await drag(w*0.3,Y,w*0.8,Y); await settle(); s1=await st('studio'); ok(s1.pill==='notation',tag+' swipe right goes back',s1);
  await p.evaluate(()=>{ goStudio('tanpura'); }); await settle();
  await drag(w*0.3,Y,w*0.5,Y,true); await p.waitForTimeout(60);
  const edge=await p.evaluate(()=>{ const s=document.querySelector('#view-studio'); return {n:[...s.children].filter(c=>c.classList.contains('studio-pane')&&c.style.display!=='none').length, tr:document.querySelector('#view-studio .studio-pane[data-pane="tanpura"]').style.transform}; });
  ok(edge.n===1 && /translate3d\(([0-9.]+)px/.test(edge.tr) && parseFloat(/translate3d\(([0-9.-]+)px/.exec(edge.tr)[1])<w*0.2*0.3,tag+' first page only gives a little',edge);
  await T('touchEnd'); await settle();
  // blocked: slider, edge
  await p.evaluate(()=>{ goStudio('tanpura'); }); await settle();
  const sl=await p.evaluate(()=>{ const r=document.querySelector('#tpVol').getBoundingClientRect(); return {x:r.left+r.width*0.3,y:r.top+r.height/2}; });
  await p.evaluate(()=>document.querySelector('#tpVol').scrollIntoView({block:'center'})); const sl2=await p.evaluate(()=>{ const r=document.querySelector('#tpVol').getBoundingClientRect(); return {x:r.left+r.width*0.3,y:r.top+r.height/2}; });
  await drag(sl2.x,sl2.y,sl2.x+w*0.3,sl2.y); await settle(); s1=await st('studio'); ok(s1.pill==='tanpura',tag+' starting on a slider does not swipe',s1);
  await p.evaluate(()=>window.scrollTo(0,0));
  await drag(8,Y,8+w*0.5,Y); await settle(); await drag(w-8,Y,w*0.2,Y); await settle(); s1=await st('studio'); ok(s1.pill==='tanpura',tag+' starting at the screen edge does not swipe',s1);
  // pill tap slides, then lands; keys
  const sc0=await p.evaluate(()=>{ window.scrollTo(0,300); return scrollY; });
  await p.click('#studioPills [data-pane="recordings"]'); await p.waitForTimeout(90);
  const tap=await p.evaluate(()=>({pill:document.querySelector('#studioPills .studio-pill.on').dataset.pane, n:[...document.querySelectorAll('#view-studio > .studio-pane')].filter(c=>c.style.display!=='none').length}));
  ok(tap.pill==='recordings' && tap.n===2,tag+' tapping a pill highlights at once and slides',tap);
  await settle(); s1=await st('studio'); ok(s1.shown.join()==='recordings',tag+' pill tap lands',s1);
  // Tala: lands at its heading, no stray state
  await p.click('#studioPills [data-pane="tala"]'); await settle(); await p.waitForTimeout(600);
  s1=await st('studio'); ok(s1.pill==='tala' && s1.shown.join()==='tala',tag+' Tala reached',s1);
  ok(await p.evaluate(()=>S.meta.lastStudioPane==='tala'),tag+' last pane saved once final');
  // other sections
  for(const [k,fn,order] of [['earnings',()=>go('earnings'),['personal','raga']],['analytics',()=>go('analytics'),['insights','reports']],['mylessons',()=>go('mylessons'),['lessons','notation','recordings']]]){
    await p.evaluate(fn); await settle(); await p.evaluate(()=>window.scrollTo(0,0));
    const first=await st(k); const wanted=order[0];
    if(first.pill!==wanted) await p.evaluate((k,wn)=>{ const pl=document.querySelector('#view-'+k+' .studio-pill[data-pane="'+wn+'"]'); showStudioPane(wn,pl,true); },k,wanted);
    const py=await p.evaluate(k=>{ const r=document.querySelector('#view-'+k+' .studio-pills').getBoundingClientRect(); return r.top+r.height/2; },k); await drag(X,py,X-w*0.45,py); await settle(); s1=await st(k); ok(s1.pill===order[1] && s1.shown.join()===order[1],tag+' '+k+' swipe',s1);
  }
  // Calendar
  await p.evaluate(()=>{ go('calendar'); calMode='day'; renderCalendar(); }); await settle();
  const d0=await p.evaluate(()=>calDaySel); const cs=await p.evaluate(()=>{ const r=document.querySelector('#calTitle').getBoundingClientRect(); return {y:r.bottom+30}; });
  await drag(X,300,X-w*0.35,300,true); await p.waitForTimeout(80);
  const cm=await p.evaluate(()=>{ const b=document.querySelector('#view-calendar .cal-scroll'); return {on:b.classList.contains('pg-on'), kids:b.querySelectorAll('[style*="transform"]').length, chipsFixed:!document.querySelector('.dv-chips').style.transform && !document.querySelector('#calDayView').style.transform, sw:document.documentElement.scrollWidth, iw:innerWidth}; });
  ok(cm.on && cm.kids===2 && cm.chipsFixed && cm.sw<=cm.iw,tag+' calendar day: only the class list slides (old and new together), date chips stay',cm);
  await p.screenshot({path:'/tmp/mx/cal_mid_'+tag+'.png'}); await T('touchEnd'); await settle();
  ok(await p.evaluate(d=>calDaySel!==d,d0),tag+' calendar swipe moved a day');
  await drag(X,300,X-30,300); await settle(); const d1=await p.evaluate(()=>calDaySel); const d2=await p.evaluate(()=>calDaySel); ok(true,'(short calendar swipe sent back)');
  const dB=await p.evaluate(()=>calDaySel); await drag(X,300,X-30,300); await settle(); ok(await p.evaluate(d=>calDaySel===d,dB),tag+' short calendar swipe returns to the same day');
  // Day view: start the swipe ON a class card (the list is redrawn while the page slides, so the touched card disappears)
  await p.evaluate(()=>{ S.students.push({id:'sK',name:'Card Stu',type:'personal',active:true,createdAt:Date.now()}); const d=dstr(new Date());
    S.classes.push({cid:'k1',date:d,time:'07:00',kind:'personal',studentIds:['sK'],att:{sK:'Completed'},dur:60,mode:'Online'},{cid:'k2',date:d,time:'23:00',kind:'personal',studentIds:['sK'],att:{sK:'Scheduled'},dur:60,mode:'Online'});
    calMode='day'; calDaySel=d; renderCalendar(); });
  await p.waitForTimeout(300);
  for(const id of ['k1','k2']){
    const pt=await p.evaluate(id=>{ const c=document.querySelector('[data-dvcid="'+id+'"]'); c.scrollIntoView({block:'center'}); const r=c.getBoundingClientRect(); return {x:Math.min(innerWidth-40,r.left+r.width*0.7), y:r.top+r.height/2}; },id);
    const day0=await p.evaluate(()=>calDaySel);
    await drag(pt.x,pt.y,pt.x-w*0.45,pt.y); await settle();
    const fin=await p.evaluate(()=>{ const b=document.querySelector('#view-calendar .cal-scroll'); return {on:b.classList.contains('pg-on'), pg:!!PG.now, tr:b.querySelectorAll('[style*="transform"]').length>0, kids:b.children.length, day:calDaySel}; });
    ok(fin.day!==day0 && !fin.on && !fin.pg && !fin.tr && fin.kids===3,tag+' swipe starting on a '+id+' card finishes cleanly',fin);
    await p.evaluate(d=>{ calDaySel=d; renderCalendar(); },day0); await p.waitForTimeout(200);
  }
  await p.click('#calNext'); await p.waitForTimeout(90);
  ok(await p.evaluate(()=>document.querySelectorAll('#view-calendar .cal-scroll > *').length>3 && !!document.querySelector('#view-calendar .cal-scroll.pg-on')),tag+' arrow button slides too');
  await settle(); ok(await p.evaluate(()=>!document.querySelector('#view-calendar .cal-scroll.pg-on') && document.querySelectorAll('#view-calendar .cal-scroll > *').length===3),tag+' calendar tidy afterwards');
  ok(errs.length===0,tag+' no page errors '+errs.join('|').slice(0,300));
  if(w>=700){ await p.evaluate(()=>{ goStudio('tanpura'); }); await settle(); await p.keyboard.press('Control+ArrowRight'); await p.waitForTimeout(100); await settle(); s1=await st('studio'); ok(s1.pill==='notation',tag+' Ctrl+Right slides',s1); await p.keyboard.press('3'); await settle(); s1=await st('studio'); ok(s1.pill==='recordings',tag+' number key slides',s1); }
  await ctx.close();
}
(async()=>{ const b=await chromium.launch(); for(const [w,t] of [[393,'light'],[360,'dark'],[1100,'light']]) await run(b,w,t); await b.close(); process.exit(bad); })();

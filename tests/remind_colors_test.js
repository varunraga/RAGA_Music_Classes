// Message buttons: blue outline = not sent yet, amber = some of a batch sent, green = sent. node tests/remind_colors_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
const BLUE='rgb(59, 125, 216)', AMBER='rgb(201, 138, 0)', GREEN='rgb(46, 158, 91)';
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ const d=dstr(new Date()), mk=(id,n)=>({id,name:n,type:'personal',active:true,createdAt:Date.now()});
  S.students.push(mk('sA','Trivikram X'),mk('sB','Narayan Y'),mk('sC','Solo Z'),mk('sD','Gauri Q'),mk('sE','Hari R'));
  const cl=(cid,time,ids)=>({cid,date:d,time,kind:'personal',studentIds:ids,att:Object.fromEntries(ids.map(i=>[i,'Scheduled'])),topic:'T',dur:30,mode:'Online',link:'https://x.y/z'});
  S.classes.push(cl('c1','23:00',['sA','sB']),cl('c2','23:10',['sC']),cl('c3','23:20',['sD','sE']),cl('c4','23:30',['sC']));
  S.classes.find(c=>c.cid==='c3').remind={sD:Date.now()}; S.classes.find(c=>c.cid==='c4').remind={sC:Date.now()};
  document.querySelector('.bnav[data-view="calendar"],.nav-btn[data-view="calendar"]').click(); calMode='day'; renderCalendar(); });
 await p.waitForTimeout(400);
 const col=sel=>p.evaluate(s=>{const e=document.querySelector(s); return e?getComputedStyle(e).borderTopColor+'|'+e.textContent.trim():null;},sel);
 let r=await col('[data-dvcid="c1"] .dv-rem button'); ok(r.startsWith(BLUE),'batch, none sent: blue',r);
 r=await col('[data-dvcid="c2"] .dv-rem button'); ok(r.startsWith(BLUE),'single, not sent: blue',r);
 r=await col('[data-dvcid="c3"] .dv-rem button'); ok(r.startsWith(AMBER) && /1 of 2/.test(r),'batch, one of two sent: amber with 1 of 2',r);
 r=await col('[data-dvcid="c4"] .dv-rem button'); ok(r.startsWith(GREEN) && /Reminded/.test(r),'single, sent: green',r);
 await p.evaluate(()=>{ S.classes.find(c=>c.cid==='c1').remind={sA:Date.now(),sB:Date.now()}; renderCalendar(); }); await p.waitForTimeout(200);
 r=await col('[data-dvcid="c1"] .dv-rem button'); ok(r.startsWith(GREEN),'batch, both sent: green',r);
 await p.evaluate(()=>{ S.classes.find(c=>c.cid==='c3').remind={sD:Date.now()}; renderCalendar(); }); await p.waitForTimeout(200);
 await p.evaluate(()=>document.querySelector('[data-dvcid="c3"]').scrollIntoView({block:'center'})); await p.click('[data-dvcid="c3"] [data-rempick]'); await p.waitForTimeout(200);
 const rows=await p.evaluate(()=>[...document.querySelectorAll('#remPick .rem-pick-r button')].map(x=>getComputedStyle(x).borderTopColor)); ok(rows[0]===GREEN && rows[1]===BLUE,'list: reminded green, not yet blue',rows);
 await p.screenshot({path:'/tmp/mx/rem_colors_today.png'}); await p.mouse.click(8,300);
 // Heads Up
 await p.evaluate(()=>{ openModal('m-reminder'); fillReminder(true); }); await p.waitForTimeout(400);
 const hu=await p.evaluate(()=>[...document.querySelectorAll('#m-reminder [data-hmenu]')].map(x=>x.className.match(/rem-st-\w+/)&&x.className.match(/rem-st-\w+/)[0]));
 ok(hu.includes('rem-st-open') && hu.includes('rem-st-part') && hu.includes('rem-st-done'),'Heads Up Message button: open / part / done',hu);
 await p.screenshot({path:'/tmp/mx/rem_colors_heads.png'});
 await p.evaluate(()=>{ closeModal('m-reminder'); const c=S.classes.find(x=>x.cid==='c1'); c.studentIds=['sA']; });
 // material message button + credit reminder markup
 const mat=await p.evaluate(()=>{ S.students.find(s=>s.id==='sA').cat='RAGA'; const c=S.classes.find(x=>x.cid==='c1'); c.mat={sA:'sent'}; const h1=matCellHTML(c,'sA'); c.matMsg={sA:Date.now()}; return [h1,matCellHTML(c,'sA')]; });
 ok(/data-matwa[^>]*class="rem-st-open"/.test(mat[0]) && /data-matwa[^>]*class="rem-st-done"/.test(mat[1]),'material message button: blue then green');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

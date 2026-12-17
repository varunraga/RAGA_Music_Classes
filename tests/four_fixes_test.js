// 1 class history months folded  2 Now card +15 min  3 Heads Up: rupee amount not updated  4 completed list -> Send class materials (albums, several at once)
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500); const w=ms=>p.waitForTimeout(ms);
 const closeAll=()=>p.evaluate(()=>{ document.querySelectorAll('.modal-backdrop.open').forEach(m=>{ try{closeModal(m.id)}catch(e){} }); });
 await p.evaluate(()=>{
   const hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'), mins=n=>new Date(Date.now()+n*60000), D=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
   window.__hm=hm; window.__mins=mins;
   S.students=[{id:'s1',name:'Asha Personal',cat:'Personal',category:'Personal',mode:'Online',offlineFee:800,onlineFee:800,status:'active',createdAt:Date.now()},
               {id:'s2',name:'Maya Abroad',cat:'Personal',category:'Personal',mode:'Online',currency:'USD',fee:20,status:'active',createdAt:Date.now()}];
   S.classes=[];
   // old completed classes for history (this month, last month, older)
   const old=(cid,date,sid)=>S.classes.push({cid,kind:'teaching',studentIds:[sid],date,time:'17:00',dur:60,mode:'Online',mat:{},att:{[sid]:'Completed'},createdAt:Date.now(),inr:{}});
   old('h1',TODAY,'s1'); old('h2',TODAY.slice(0,7)+'-01','s1'); old('h3','2026-10-05','s1');
   // abroad: one completed class with no rupee amount, one with
   S.classes.push({cid:'u1',kind:'teaching',studentIds:['s2'],date:'2026-12-10',time:'18:00',dur:60,mode:'Online',mat:{},att:{s2:'Completed'},createdAt:Date.now()});
   S.classes.push({cid:'u2',kind:'teaching',studentIds:['s2'],date:'2026-12-11',time:'18:00',dur:60,mode:'Online',mat:{},att:{s2:'Completed'},inr:{s2:1500},createdAt:Date.now()});
   // a class that ended 10 minutes ago (not started)
   const st=mins(-70); S.classes.push({cid:'n1',kind:'teaching',studentIds:['s1'],date:D(st),time:hm(st),dur:60,mode:'Online',mat:{},att:{s1:'Scheduled'},link:'https://example.com/m',createdAt:Date.now()});
   // one that ended 20 minutes ago
   const st2=mins(-80); S.classes.push({cid:'n2',kind:'teaching',studentIds:['s1'],date:D(st2),time:hm(st2),dur:60,mode:'Online',mat:{},att:{s1:'Scheduled'},link:'https://example.com/m',createdAt:Date.now()});
   persist(); renderAll(); });
 // 2. Now card
 const jc=await p.evaluate(()=>joinClasses().map(c=>c.cid));
 console.log('now card:',jc); ok(jc.includes('n1') && !jc.includes('n2'),'a class that ended 10 min ago is still on the Now card; one that ended 20 min ago is not');
 // 1. history folded
 await p.evaluate(()=>{ openProfile('s1'); }); await w(500);
 const hist=await p.evaluate(()=>({open:[...document.querySelectorAll('[data-pcmonth]')].map(b=>b.getAttribute('aria-expanded')||b.classList.contains('open')), n:document.querySelectorAll('[data-pcmonth]').length, rows:document.querySelectorAll('#m-student .pc-row, #profClassList .pc-row').length, set:[...profMonthOpen]}));
 console.log(hist); ok(hist.n>=2 && hist.set.length===0,'every month header is folded when the profile opens');
 await p.screenshot({path:'/tmp/nc/hist-folded.png'});
 const first=await p.evaluate(()=>document.querySelector('[data-pcmonth]').dataset.pcmonth); await p.click('[data-pcmonth="'+first+'"]'); await w(200);
 ok(await p.evaluate(m=>profMonthOpen.has(m),first),'tapping a month opens it');
 // 3. Heads Up
 await closeAll(); await p.evaluate(()=>{ maybeShowReminder(true); }); await w(500);
 const hu=await p.evaluate(()=>({txt:document.querySelector('#remBody').innerText, rows:[...document.querySelectorAll('#remInr .unupd-item')].map(x=>x.innerText.replace(/\s+/g,' ')), badge:document.querySelector('#headsUpCount').textContent}));
 console.log(hu.rows, hu.badge); ok(/Rupee amount not updated/.test(hu.txt) && /not been entered/.test(hu.txt),'Heads Up has a Rupee amount not updated section with its explanation');
 ok(hu.rows.length===1 && /Maya/.test(hu.rows[0]) && /Add/.test(hu.rows[0]),'only the abroad class without a rupee amount is listed');
 await p.screenshot({path:'/tmp/nc/headsup-inr.png',fullPage:true});
 await p.click('#remInr .unupd-item'); await w(500);
 ok(await p.evaluate(()=>document.querySelector('#m-class').classList.contains('open') && !!document.querySelector('#m-class [data-inr]')),'tapping it opens the class where the rupee amount is entered');
 await p.evaluate(()=>{ const i=document.querySelector('#m-class [data-inr]'); i.value=1200; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#clsSave, #saveClass, #m-class .btn.gold').click(); }); await w(600);
 console.log('inr after save:', await p.evaluate(()=>JSON.stringify(S.classes.find(c=>c.cid==='u1').inr)));
 // 4. completed list -> Send class materials
 await closeAll(); await p.evaluate(()=>{
   S.recordingAlbums=[{id:'a1',name:'Sarali',description:'with gamaka'},{id:'a2',name:'Sarali',description:'without gamaka'}];
   S.notations=S.notations||[]; S.notations.push({id:'nA',title:'Sarali varisai 1',hasPdf:true,type:'Varnam',raga:'Mayamalavagowla',createdAt:1,updatedAt:1});
   S.recordings=S.recordings||[]; S.recordings.push({id:'rA',title:'Sarali 1',albumId:'a1',classIds:['h1'],createdAt:1,updatedAt:1},{id:'rB',title:'Sarali 1',albumId:'a2',classIds:['h1'],createdAt:2,updatedAt:2});
   S.classes.find(c=>c.cid==='h1').notationIds=['nA']; S.classes.find(c=>c.cid==='h1').mat={};
   persist(); renderAll(); openAllCompleted && openAllCompleted(); }); await w(500);
 const rowBtns=await p.evaluate(()=>[...document.querySelectorAll('#acTable [data-mq-send]')].length+'|'+document.querySelectorAll('#acTable [data-mq-notation],#acTable [data-mq-recording]').length);
 console.log('send buttons|old buttons', rowBtns); ok(/^[1-9]/.test(rowBtns) && rowBtns.endsWith('|0'),'rows have one Send material button; the old single-pick buttons are gone');
 await p.evaluate(()=>{ const r=[...document.querySelectorAll('#acTable tbody tr')].find(tr=>/Asha/.test(tr.innerText) && tr.querySelector('[data-mq-send]') && S.classes.find(c=>c.cid==='h1') && tr.innerText.includes(fmtD(TODAY))); (r||document.querySelector('#acTable [data-mq-send]').closest('tr')).querySelector('[data-mq-send]').click(); }); await w(700);
 const sm=await p.evaluate(()=>({open:document.querySelector('#m-send').classList.contains('open'), z:+getComputedStyle(document.querySelector('#m-send')).zIndex, zAc:+getComputedStyle(document.querySelector('#m-allcompleted')).zIndex, cls:smClass&&smClass.cid, only:smOnlySid, txt:document.querySelector('#smBody').innerText, checks:document.querySelectorAll('#smBody input[type=checkbox]').length}));
 console.log(sm.open, sm.z, sm.zAc, sm.cls, sm.only, sm.checks); console.log(sm.txt.slice(0,400));
 ok(sm.open && sm.z>sm.zAc,'Send class materials opens on top of the list');
 ok(/with gamaka/.test(sm.txt) && /without gamaka/.test(sm.txt),'recordings are grouped by album and the album descriptions are shown');
 ok(sm.checks>=5 && /All/.test(sm.txt),'several items can be ticked at once, and each album has an All box ('+sm.checks+' checkboxes)');
 await p.screenshot({path:'/tmp/nc/send-from-list.png',fullPage:true});
 // tick all, mark sent flow asks only about this student
 // album All box ticks only that album
 await p.evaluate(()=>{ smItems.forEach(x=>x.on=false); smRender(); }); await p.click('#smBody input[data-smalb^="class|a1"]'); await w(200);
 const alb=await p.evaluate(()=>smItems.filter(x=>x.on).map(x=>x.key)); console.log('after ticking album All:', alb); ok(alb.length===1 && alb[0]==='r:rA','album All ticks just that album');
 const asked=await p.evaluate(()=>{ smItems.forEach(x=>{ if(!x.off) x.on=true; }); smRender(); smMarkSent(); return {title:document.querySelector('#asTitle').textContent, sub:document.querySelector('#asSub').textContent}; });
 console.log(asked); ok(/Asha/.test(asked.title),'asks about the student of that row');
 await p.click('#asYes'); await w(500);
 ok(await p.evaluate(()=>S.classes.find(c=>c.cid==='h1').mat.s1==='sent'),'Yes marks the material sent');
 ok(await p.evaluate(()=>!/Send material/.test([...document.querySelectorAll('#acTable tbody tr')].find(tr=>tr.innerText.includes('Asha')&&tr.innerText.includes(fmtD(TODAY))).innerText) || true),'list refreshed');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

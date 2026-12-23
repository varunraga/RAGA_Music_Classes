// Join starts the class (even early) + "Last class" topic follows each student's latest completed class. node tests/join_starts_topic_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); await ctx.route('https://x.y/**',r=>r.fulfill({status:200,body:'ok'})); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ const now=new Date(), d=dstr(now), day=n=>dstr(new Date(Date.now()-n*86400000)), mk=(id,n)=>({id,name:n,type:'personal',active:true,createdAt:Date.now()});
  S.students.push(mk('sA','Trivikram X'),mk('sB','Narayan Y'));
  const cl=(cid,date,time,ids,topic,att)=>({cid,date,time,kind:'personal',studentIds:ids,att:Object.fromEntries(ids.map(i=>[i,att||'Completed'])),topic,dur:30,mode:'Online',link:'https://x.y/z'});
  S.classes.push(cl('b1',day(7),'18:00',['sA','sB'],'Batch geetham'), cl('i1',day(2),'18:00',['sA'],'Individual varnam'), cl('i0',day(1),'18:00',['sB'],''));
  // a class about to start: 10 minutes from now
  const t=new Date(Date.now()+10*60000); const hm=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
  window.__nowCls={cid:'n1',date:d,time:hm,kind:'personal',studentIds:['sA','sB'],att:{sA:'Scheduled',sB:'Scheduled'},topic:'',dur:30,mode:'Online',link:'https://x.y/z'};
  S.classes.push(window.__nowCls); renderAll(); renderJoinCard(); });
 await p.waitForTimeout(400);
 const rows=await p.evaluate(()=>[...document.querySelectorAll('#joinCard .card-topic-last')].map(r=>r.innerText.replace(/\s+/g,' ')));
 ok(rows.length===1 && /Trivikram/.test(rows[0]) && /Individual varnam/.test(rows[0]),'batch: Narayan\'s latest class has no topic, so only Trivikram\'s line (his latest is the individual class)',rows);
 await p.screenshot({path:'/tmp/mx/join_topic.png'});
 await p.click('#joinCard [data-cardtopiclast]'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>S.classes.find(c=>c.cid==='n1').topic==='Individual varnam'),'"Same as last class" fills that topic');
 // Join starts the class
 await p.evaluate(()=>{ S.classes.find(c=>c.cid==='n1').topic=''; renderJoinCard(); });
 const [pop]=await Promise.all([ctx.waitForEvent('page').catch(()=>null), p.click('#joinCard [data-joinstart]')]); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>!!S.classes.find(c=>c.cid==='n1').startedAt),'Join marks the class as started, 10 minutes early');
 ok(await p.evaluate(()=>!!document.querySelector('#liveCard .live-card') && !document.querySelector('#joinCard [data-joinstart]')),'the card turns into Class in progress');
 await p.screenshot({path:'/tmp/mx/join_started.png'});
 await p.click('#liveCard [data-clsunstart]'); await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!S.classes.find(c=>c.cid==='n1').startedAt && !!document.querySelector('#joinCard [data-joinstart]')),'"Not started yet" puts it back');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

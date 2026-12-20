// Heads Up: tapping a "Rupee amount not updated" row opens that class, even when no class lacks a status. Run: node tests/headsup_rupee_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:850}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+process.argv[2]+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ S.students.push({id:'u1',name:'Abroad student',cat:'Personal',category:'Personal',mode:'Online',currency:'USD',offlineFee:20,onlineFee:20,status:'active',createdAt:Date.now()});
  S.classes.push({cid:'cu1',kind:'teaching',studentIds:['u1'],date:'2026-12-10',time:'17:00',dur:60,mode:'Online',mat:{},att:{u1:'Completed'},createdAt:Date.now()});
  renderAll(); });
 ok(await p.evaluate(()=>inrMissingClasses().length===1 && unupdatedClasses().length===0),'only a rupee-missing class exists');
 await p.evaluate(()=>{ openModal('m-reminder'); fillReminder(true); }); await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!!document.querySelector('#remInr [data-unupd]')),'rupee row shown');
 await p.screenshot({path:'/tmp/rt/hu-inr.png'});
 await p.click('#remInr [data-unupd]'); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>document.querySelector('#m-class').classList.contains('open')),'tap opens Manage class');
 ok(errs.length===0,'no page errors '+errs.join('|')); await b.close(); process.exit(bad); })();

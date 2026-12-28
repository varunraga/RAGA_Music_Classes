// The Class pop-up has a "Tala practice link" button next to Quick share; it opens Send class materials with the tala panel open. node tests/class_popup_tala_link_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900},deviceScaleFactor:2})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500); await p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
 await p.evaluate(()=>{ S.students.push({id:'STUC1',name:'Anaya',cat:'Personal',archived:false,mobile:'9876543210',shruti:{pitch:'D',tuning:'pa'},updatedAt:1});
  const c={cid:'CC1',kind:'teaching',studentIds:['STUC1'],att:{STUC1:'Scheduled'},date:'2026-12-29',time:'17:00',dur:60,mode:'Online',link:'',inr:{},mat:{},rs:{},topic:'t',hw:'',updatedAt:1}; S.classes.push(c); openClassModal('CC1'); });
 await p.waitForTimeout(600);
 const names=await p.$$eval('#cRecs .cls-recs-acts button',bs=>bs.map(x=>x.innerText.trim()));
 ok(names.indexOf('Tala practice link')===names.indexOf('Quick share')+1 && names.includes('Quick share'),'tile sits right after Quick share',names);
 await p.screenshot({path:'/tmp/class_btn.png'});
 await p.click('#cTalaLink'); await p.waitForTimeout(500);
 ok(await p.$eval('#m-sm-tala',e=>e.classList.contains('open')) && await p.$('#smTlSel')!==null,'the tile opens the Tala practice link pop-up straight away');
 const row=await p.$$eval('#smTlRows .sm-item',r=>r.map(x=>x.innerText.replace(/\s+/g,' ')));
 ok(row.length===1 && /Anaya.*Sa D/.test(row[0]),'the class student with their scale',row);
 await p.screenshot({path:'/tmp/class_tala_open.png'});
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

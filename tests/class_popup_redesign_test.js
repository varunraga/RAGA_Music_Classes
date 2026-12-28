// Redesigned Class pop-up (sections, attendance grid, icon tiles) and Send class materials (row of three, tala in its own pop-up). node tests/class_popup_redesign_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900},deviceScaleFactor:2})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500); await p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
 await p.evaluate(()=>{ S.students.push({id:'R1',name:'A Very Long Student Name Bankapur',cat:'Personal',archived:false,mobile:'9876543210',shruti:{pitch:'C#',tuning:'pa'},updatedAt:1});
  S.classes.push({cid:'CR',kind:'teaching',studentIds:['R1'],att:{R1:'Scheduled'},date:'2026-12-29',time:'17:00',dur:60,mode:'Online',link:'',inr:{},mat:{},rs:{},topic:'x',hw:'',updatedAt:1}); openClassModal('CR'); });
 await p.waitForTimeout(600);
 const heads=await p.$$eval('#m-class .cls-sec-h',h=>h.filter(x=>x.offsetParent).map(x=>x.textContent));
 ok(['Before class','Attendance','Lesson notes','Recordings and sharing'].every(t=>heads.includes(t)),'section headings',heads);
 const order=await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect().top; return [q('#clsBeforeH'),q('#attBlock'),q('#topicHwBlock'),q('#cRecs')]; });
 ok(order.every((v,i)=>i===0||v>order[i-1]),'sections in order',order);
 ok(await p.$eval('#clsBefore',e=>e.previousElementSibling.id)==='clsDetailsWrap','Before class sits right after the class details');
 const att=await p.$$eval('#attRows .att-btn',b=>b.map(x=>x.textContent.trim()));
 ok(att.length===5 && /Completed/.test(att[0]) && /Absent/.test(att[1]) && /Scheduled/.test(att[2]) && /Student cancelled/.test(att[3]) && /I cancelled/.test(att[4]),'attendance chips',att);
 await p.click('#attRows .att-btn[data-v="Completed"]'); ok(await p.$eval('#attRows select',e=>e.value)==='Completed','tapping a chip still sets the status');
 const tiles=await p.$$eval('#cRecs .cls-tile',t=>t.map(x=>x.textContent.trim()));
 ok(tiles.join('|')==='Record now|Quick share|Tala practice link|Links…|Attach a recording','five tiles',tiles);
 ok(await p.$('#cRecs .cls-send-big#cSendMat')!==null,'Send materials is the big button');
 // Send class materials
 await p.click('#cSendMat'); await p.waitForTimeout(500);
 const row=await p.$$eval('.sm-addrow .sm-addtile',t=>t.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
 ok(row.length===3 && /Add files/.test(row[0]) && /Quick clip/.test(row[1]) && /Tala link/.test(row[2]),'row of three',row);
 await p.click('#smAddOpenBtn'); await p.waitForTimeout(300); ok(await p.$('#smAddQ')!==null,'Add files opens the picker'); await p.click('#smAdd [data-smadd="cancel"]');
 await p.click('#smTalaBtn'); await p.waitForTimeout(400);
 ok(await p.$eval('#m-sm-tala',e=>e.classList.contains('open')),'Tala link opens its own pop-up');
 const nm=await p.$eval('#smTlRows .tl-stu .sm-main b',e=>({t:e.textContent,sw:e.scrollWidth,cw:e.clientWidth}));
 ok(nm.t.length>20 && nm.sw<=nm.cw+1,'long name shows in full',nm);
 ok(await p.$eval('#smTlRows .tl-btns',e=>e.getBoundingClientRect().top)>await p.$eval('#smTlRows .tl-stu .sm-main',e=>e.getBoundingClientRect().bottom)-2,'buttons on their own line');
 await p.screenshot({path:'/tmp/rd_tala.png'});
 await p.click('#m-sm-tala [data-close]'); await p.waitForTimeout(300);
 ok(await p.$eval('#m-send',e=>e.classList.contains('open')),'back on Send class materials after closing');
 // own-lesson: no Send materials, no Tala tile
 await p.click('#m-send [data-close]'); await p.waitForTimeout(200);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

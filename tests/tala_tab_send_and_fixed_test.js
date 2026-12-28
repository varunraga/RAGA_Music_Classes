// Tala tab: the 7 fixed Alankara talas, and "Send practice link" for the tala on screen. node tests/tala_tab_send_and_fixed_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
const dec=u=>JSON.parse(Buffer.from(u.split('#tala=')[1].replace(/-/g,'+').replace(/_/g,'/'),'base64').toString('utf8'));
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900},deviceScaleFactor:2})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500); await p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
 await p.evaluate(()=>{ S.students.push({id:'T1',name:'Anaya',cat:'Personal',archived:false,mobile:'9876543210',shruti:{pitch:'D',tuning:'ma'},updatedAt:1},{id:'T2',name:'Ravi',cat:'Personal',archived:false,mobile:'9876500000',updatedAt:1},{id:'T3',name:'Old',cat:'Personal',archived:true,updatedAt:1}); goStudio('tala'); });
 await p.waitForTimeout(800);
 const cards=await p.$$eval('#talaFixedRow .tala-saved-chip',c=>c.map(x=>x.querySelector('.tsc-name').textContent+'|'+x.querySelector('.tsc-meta').textContent));
 ok(cards.length===7 && cards[0]==='Dhruva|Chatushra 14' && cards[3]==='Jhampa|Mishra 10' && cards[4]==='Triputa|Tisra 7' && cards[5]==='Ata|Khanda 14' && cards[6]==='Eka|Chatushra 4','7 fixed cards with their jaati and beats',cards);
 ok(await p.$$eval('#talaFixedRow button',b=>b.every(x=>/Play|Load/.test(x.textContent)))  ,'only Play and Load, no rename or delete');
 // load Jhampa
 await p.evaluate(()=>{ [...document.querySelectorAll('#talaFixedRow .tala-saved-chip')][3].querySelector('[data-tsc=load]').click(); });
 await p.waitForTimeout(300);
 ok(await p.$eval('#talaJaati',e=>e.value)==='mishra' && await p.evaluate(()=>talaAngas.map(a=>a.type).join())==='laghu,anudhruta,dhruta','Jhampa loads in Mishra jaati');
 ok(await p.$eval('#talaFixedRow .tala-saved-chip.loaded .tsc-name',e=>e.textContent)==='Jhampa','card shows Loaded');
 ok(await p.$eval('#talaLoadedLine',e=>e.style.display)==='none','no update/rename line for a fixed card');
 await p.screenshot({path:'/tmp/tt_fixed.png'});
 // send for Jhampa
 await p.evaluate(()=>{ document.getElementById('talaTempo').value=70; });
 await p.click('#talaSendLink'); await p.waitForTimeout(400);
 ok(await p.$eval('#m-tala-send',e=>e.classList.contains('open')),'send pop-up opens');
 ok(await p.$eval('#tsName',e=>e.textContent)==='Jhampa' && await p.$eval('#tsBpm',e=>e.value)==='70','shows the tala and tempo from the screen');
 const rows=await p.$$eval('#tsRows .sm-item',r=>r.map(x=>x.innerText.replace(/\s+/g,' ')));
 ok(rows.length===2 && /Anaya.*Sa D.*Ma/.test(rows[0]) && /Ravi.*tanpura starts off/.test(rows[1]),'active students only, with scales',rows);
 await p.fill('#tsSearch','rav'); ok(await p.$$eval('#tsRows .sm-item',r=>r.length)===1,'search filters'); await p.fill('#tsSearch','');
 await p.context().grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
 await p.evaluate(()=>{ window.__t=null; navigator.clipboard.writeText=t=>{window.__t=t; return Promise.resolve();}; });
 await p.fill('#tsBpm','90'); await p.dispatchEvent('#tsBpm','change');
 await p.click('[data-tsend="copy|T1"]'); await p.waitForTimeout(200);
 const txt=await p.evaluate(()=>window.__t); const d=dec(txt.match(/https:\S+/)[0]);
 ok(d.n==='Jhampa' && d.j==='mishra' && d.a.map(x=>x[0]).join()==='laghu,anudhruta,dhruta' && d.b===90 && d.p===1 && d.sa==='D' && d.u==='ma' && d.s==='classic','link: Jhampa Mishra, 90 BPM, Sa D Ma',d);
 await p.screenshot({path:'/tmp/tt_sheet.png'});
 await p.click('[data-close="m-tala-send"]');
 // unsaved custom tala
 await p.evaluate(()=>{ talaApplyPresetState({type:'suladi',chapuPreset:'',jaati:'chatushra',kalai:1,nadai:'normal',dwiNadai:false,mukhi:'off',angas:[{type:'dhruta',kalai:1,nadai:'normal'},{type:'dhruta',kalai:1,nadai:'normal'},{type:'laghu',kalai:1,nadai:'normal'}]}); talaSetTickSound('manjira'); });
 await p.click('#talaSendLink'); await p.waitForTimeout(300);
 await p.click('[data-tsend="copy|T2"]'); await p.waitForTimeout(200);
 const d2=dec((await p.evaluate(()=>window.__t)).match(/https:\S+/)[0]);
 ok(d2.a.length===3 && d2.s==='manjira' && d2.p===0 && !('sa' in d2),'unsaved custom tala sends, Manjira, tanpura off for Ravi',d2);
 await p.click('[data-close="m-tala-send"]');
 // empty pattern
 await p.evaluate(()=>{ talaAngas=[]; renderTalaSequence(); }); await p.click('#talaSendLink'); await p.waitForTimeout(200);
 ok(!(await p.$eval('#m-tala-send',e=>e.classList.contains('open'))),'empty pattern: no pop-up');
 // link picker has fixed group first
 const g=await p.evaluate(()=>{ const o=smTlOptions(); return [...new Set(o.map(x=>x.group))]; });
 ok(g.length>=2,'link options groups',g);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

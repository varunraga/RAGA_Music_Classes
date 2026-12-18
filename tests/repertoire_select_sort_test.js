const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:false}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(3000); const w=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{
  const mk=(id,t,ty)=>({id,title:t,type:ty,raga:'',tala:'',source:'teaching',hasPdf:false,createdAt:1,updatedAt:1});
  S.students=[{id:'s1',name:'Asha',status:'active',createdAt:1,repOwn:[{id:'ro_1',title:'Zeta piece',type:'Kriti',raga:'Sri'},{id:'ro_2',title:'Alpha piece',type:'Geetham',raga:''},{id:'ro_3',title:'No type piece',type:'',raga:''}]},
              {id:'s2',name:'Bala',status:'active',createdAt:1}];
  S.notations=[mk('n1','Sarali 1','Varase & Alankaras'),mk('n2','Kamalajadala','Varnam'),mk('n3','Jati one','Jatiswaram'),mk('n4','Swara one','Swarajathi'),mk('n5','Kriti B','Kriti')];
  S.recordings=[]; S.recordingAlbums=[];
  S.classes=['n1','n2','n3','n4','n5'].map((n,i)=>({cid:'c'+i,kind:'teaching',studentIds:['s1'],date:'2026-12-0'+(i+1),time:'17:00',dur:60,mode:'Online',mat:{},att:{s1:'Completed'},notationIds:[n],createdAt:1}));
  repSetStage(S.students[0],'n1','learnt','2026-12-10'); repSetStage(S.students[0],'n2','learnt','2026-12-12'); repSetStage(S.students[0],'ro_2','learnt','2026-12-11');
  persist(); renderAll(); openProfile('s1'); }); await w(500);
 const titles=()=>p.evaluate(()=>[...document.querySelectorAll('#profRepList .rep-item .rep-title')].map(x=>x.childNodes[0].textContent.trim()));
 const t1=await titles(); console.log(t1);
 ok(t1[t1.length-1]==='Sarali 1','Varase & Alankaras sits at the bottom');
 ok(t1.indexOf('Alpha piece')<t1.indexOf('Swara one') && t1.indexOf('Swara one')<t1.indexOf('Jati one') && t1.indexOf('Jati one')<t1.indexOf('Kamalajadala') && t1.indexOf('Kamalajadala')<t1.indexOf('Kriti B'),'Geetham, Swarajathi, Jatiswaram, Varnam, Kriti in school order');
 ok(t1.indexOf('No type piece')<t1.indexOf('Sarali 1') && t1.indexOf('No type piece')>t1.indexOf('Kriti B'),'untyped sits before Varase, after the rest');
 const ex=await p.evaluate(()=>repRepertoire('s1').sheets[0].aoa.map(r=>r[1]).slice(1)); ok(ex[ex.length-1]==='Sarali 1','Excel/PDF use the same order');
 // sort name
 await p.selectOption('#repSortSel','name'); await w(200); let t=await titles(); ok(t[0]==='Alpha piece' && !(await p.$('.rep-type')),'sort by name: A-Z, no type headings');
 await p.selectOption('#repSortSel','date'); await w(200); t=await titles(); console.log(t); ok(t[0]==='Kamalajadala' && t[1]==='Alpha piece' && t[2]==='Sarali 1','sort by date learnt: newest first, undated last');
 await p.selectOption('#repSortSel','type'); await w(200);
 // filters
 await p.click('[data-repf=learnt]'); await w(200); t=await titles(); ok(t.length===3,'Learnt filter shows 3 '+t.length);
 await p.click('[data-repf=nonot]'); await w(200); t=await titles(); ok(t.length===3 && t.every(x=>/piece/.test(x)),'No notation filter shows only repertoire-only items');
 await p.click('[data-repf=all]'); await w(200);
 // long press
 await p.evaluate(()=>document.querySelector('[data-repkey="n5"]').scrollIntoView({block:'center'})); await w(200); const box=await (await p.$('[data-repkey="n5"] .rep-title')).boundingBox();
 await p.mouse.move(box.x+10,box.y+8); await p.mouse.down(); await w(700); await p.mouse.up(); await w(300);
 ok(await p.evaluate(()=>repSelOn && repSel.has('n5')),'press & hold starts selection with that row');
 ok(await p.evaluate(()=>!document.querySelector('#m-notation-view.open') ),'press did not open the notation');
 // tap toggles
 await p.click('[data-repkey="n2"] .rep-title'); await w(200);
 ok(await p.evaluate(()=>repSel.has('n2') && repSel.size===2),'tap toggles in select mode');
 ok(await p.evaluate(()=>[...document.querySelectorAll('[data-repact=remove],[data-repact=copy],[data-repact=lib],[data-repact=cls]')].every(b=>b.disabled) && !document.querySelector('[data-repact=learnt]').disabled),'class-linked items: only Mark learnt/learning enabled');
 await p.screenshot({path:'/tmp/nc/rep-sel1.png',fullPage:false});
 await p.click('[data-repact=learning]'); await w(300);
 ok(await p.evaluate(()=>repStageOf(sById('s1'),'n5')==='learning' && repStageOf(sById('s1'),'n2')==='learning' && !repSelOn),'Mark learning applied and selection ended');
 // select own items via group heading
 await p.click('#repSelBtn'); await w(200);
 await p.click('[data-repkey="ro_1"] .rep-title'); await p.click('[data-repkey="ro_2"] .rep-title'); await p.click('[data-repkey="ro_3"] .rep-title'); await w(200);
 ok(await p.evaluate(()=>[...document.querySelectorAll('[data-repact]')].every(b=>!b.disabled)),'repertoire-only items: every action enabled');
 await p.screenshot({path:'/tmp/nc/rep-sel2.png'});
 // copy
 await p.click('[data-repact=copy]'); await w(300); await p.click('#pkList .pk-item'); await p.click('#pkDone'); await w(400);
 ok(await p.evaluate(()=>(sById('s2').repOwn||[]).length===3 && repStageOf(sById('s2'),(sById('s2').repOwn.find(x=>x.title==='Alpha piece')||{}).id)==='learnt'),'copied to Bala with stage');
 // remove + undo
 await p.click('#repSelBtn'); await p.click('[data-repkey="ro_1"] .rep-title'); await p.click('[data-repkey="ro_3"] .rep-title'); await p.click('[data-repact=remove]'); await w(400);
 ok(await p.evaluate(()=>sById('s1').repOwn.length===1),'removed 2');
 await p.click('#toast .undo'); await w(400);
 ok(await p.evaluate(()=>sById('s1').repOwn.length===3),'Undo restores them');
 await p.evaluate(()=>{ document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)); }); await w(200);
 // add to library
 await p.click('#repSelBtn'); await p.click('[data-repkey="ro_1"] .rep-title'); await p.click('[data-repact=lib]'); await w(400);
 ok(await p.evaluate(()=>sById('s1').repOwn.length===2 && notActive().some(n=>n.title==='Zeta piece')),'Add to library moves it into the Notation library');
 // link to a class
 await p.click('#repSelBtn'); await p.click('[data-repkey="ro_3"] .rep-title'); await p.click('[data-repact=cls]'); await w(300); await p.click('#pkList .pk-item'); await p.click('#pkDone'); await w(400);
 ok(await p.evaluate(()=>{ const n=notActive().find(x=>x.title==='No type piece'); return n && S.classes.some(c=>(c.notationIds||[]).includes(n.id)) && sById('s1').repOwn.length===1; }),'Link to a class creates the notation and links it');
 // select all + done
 await p.click('#repSelBtn'); await p.click('[data-repact=all]'); await w(200); ok(await p.evaluate(()=>repSel.size>=5),'Select all'); await p.click('[data-repact=done]'); await w(200);
 ok(await p.evaluate(()=>$('#repSelBar').hidden && !document.querySelector('.rep-selmode')),'Done leaves selection mode');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

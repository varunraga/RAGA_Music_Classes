const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(3000); const w=ms=>p.waitForTimeout(ms);
 const closeAll=()=>p.evaluate(()=>document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)));
 await p.evaluate(()=>{
  const mk=(id,t,ty,src)=>({id,title:t,type:ty,raga:'',tala:'',source:src,hasPdf:false,createdAt:1,updatedAt:1});
  S.students=[{id:'s1',name:'Asha',status:'active',createdAt:1}];
  S.notations=[mk('o1','Sarali varisai 1','Varase & Alankaras','own-practice'),mk('o2','Malahari geetham','Geetham','own-practice'),mk('o3','Unlinked own','Kriti','own-practice'),mk('t1','Teach one','Kriti','teaching')];
  S.recordingAlbums=[];
  S.recordings=[{id:'r1',title:'Sarali rec',classIds:['l1'],linkedNotationId:'o1',source:'own-practice',createdAt:5,updatedAt:5,durationSec:30},{id:'r2',title:'Old rec',classIds:[],source:'own-practice',createdAt:4,updatedAt:4},{id:'r3',title:'Teach rec',classIds:[],linkedNotationId:'t1',source:'teaching',createdAt:4,updatedAt:4}];
  S.classes=[{cid:'l1',kind:'own-lesson',ownStatus:'Completed',withWhom:'Ranjani',studentIds:[],att:{},date:'2026-12-01',time:'17:00',dur:60,topic:'Sarali varisai 1',notationIds:['o1'],createdAt:1},
             {cid:'l2',kind:'own-lesson',ownStatus:'Completed',withWhom:'Gayatri',studentIds:[],att:{},date:'2026-12-05',time:'17:00',dur:60,topic:'Malahari geetham',notationIds:[],createdAt:1}];
  persist(); renderAll(); });
 await closeAll(); await w(200);
 await p.evaluate(()=>{ document.querySelector('.nav-btn[data-view=studio]').click(); }); await w(300); await p.evaluate(()=>paneGo('studio','notation')); await w(300);
 // 1 piece suggestions for own lessons
 console.log(await p.evaluate(()=>pieceCandsFor(S.classes[1]).map(x=>[x.title,x.source])));
 ok(await p.evaluate(()=>pieceCandsFor(S.classes[1]).every(x=>x.source==='own-practice')),'own lesson suggestions carry the My Lessons source');
 // 2 Links: create from search
 await p.evaluate(()=>{ openLinksManager(null,'own-practice','class'); lkAddFor='l2'; renderLinksManager(); }); await w(300);
 await p.fill('#lkAddInput','Brand new piece'); await w(300);
 ok(await p.evaluate(()=>!!document.querySelector('[data-lknewname="l2"]')),'search with no match offers "+ New notation"');
 await p.click('[data-lknewname="l2"]'); await w(300);
 ok(await p.evaluate(()=>{ const n=notActive().find(x=>x.title==='Brand new piece'); return n && n.source==='own-practice' && S.classes[1].notationIds.includes(n.id); }),'created in My Lessons and linked to the lesson');
 // 3 Links notations view: recordings fold-out
 await p.evaluate(()=>{ openLinksManager(null,'own-practice','comp'); renderLinksManager(); }); await w(300);
 const det=await p.$('.lk-recdet summary'); ok(!!det,'linked recordings are a fold-out in the Notations view');
 await det.click(); await w(200);
 ok(await p.evaluate(()=>!!document.querySelector('.lk-recdet [data-rgplay]') && !!document.querySelector('.lk-recdet [data-rgopen]')),'each recording has play and open');
 await p.evaluate(()=>{ window.__opened=''; const o=openRecordingView; window.openRecordingView=function(id){ window.__opened=id; }; });
 await p.click('.lk-recdet [data-rgopen]'); await w(200);
 ok(await p.evaluate(()=>window.__opened==='r1'),'tapping the title opens that recording');
 await closeAll();
 // 4 notation page for own
 await p.evaluate(()=>openNotationView('o1')); await w(400);
 console.log(await p.evaluate(()=>{ const w=$('#notTaughtWrap'); return [w.style.display,w.innerText,$('#notLearntAll').style.display]; }));
 ok(await p.evaluate(()=>{ const w=$('#notTaughtWrap'); return w.style.display!=='none' && /lessons/i.test(w.innerText) && /Ranjani/.test(w.innerText) && $('#notLearntAll').style.display==='none'; }),'notation page shows Lessons with the Guru and no Learnt button');
 await closeAll();
 // 5 notation list filter + tag
 await p.evaluate(()=>{ setNotSourceFilter('own-practice'); }); await w(300);
 ok(await p.evaluate(()=>[...$('#notFilterTaught').options].map(o=>o.textContent).join('|')==='Any Guru|Gayatri|Ranjani'),'filter lists the Gurus');
 ok(await p.evaluate(()=>/Lesson\s*·\s*01 Dec|Lesson ·/.test(document.querySelector('#notationList').innerText) && /Ranjani/.test(document.querySelector('#notationList').innerText)),'card tag shows the lesson date and Guru');
 await p.evaluate(()=>{ notTaughtFilter='g:Ranjani'; renderNotationFilters(); renderNotationList(); }); await w(200);
 ok(await p.evaluate(()=>[...document.querySelectorAll('#notationList .not-title')].map(x=>x.textContent).join('|')==='Sarali varisai 1'),'Guru filter works');
 await p.evaluate(()=>{ notTaughtFilter=''; renderNotationFilters(); renderNotationList(); });
 // 6 earlier on notation + recording
 await p.evaluate(()=>erOpen('notation',['o3'])); await w(200);
 ok(await p.evaluate(()=>$('#erTitle').textContent==='Earlier lessons' && /Guru/.test($('#erWhoLbl').textContent)),'dialog says Earlier lessons and asks for the Guru');
 await p.fill('#erWhen','2019'); await p.fill('#erWho','Gayatri'); await p.click('#erSave'); await w(300);
 ok(await p.evaluate(()=>{ const n=notById('o3'); return n.earlier && n.earlier.when==='2019' && n.earlier.who==='Gayatri'; }),'notation marked');
 ok(await p.evaluate(()=>/Earlier lessons/.test(document.querySelector('#notationList').innerText)),'card shows the Earlier lessons tag');
 await p.evaluate(()=>erOpen('recording',['r2'])); await w(200); await p.click('#erSave'); await w(300);
 ok(await p.evaluate(()=>!!(S.recordings.find(r=>r.id==='r2').earlier)),'recording marked');
 ok(await p.evaluate(()=>{ lkSrc='own-practice'; rlSrc='own-practice'; return lkState(!!notById('o3').earlier, 0)==='norec'; }),'earlier counts as linked in the link state');
 const rep=await p.evaluate(()=>{ const r=repLibCheck(); const sh=r.sheets.find(s=>s.name==='My Lessons - Notations'); return {h:sh.aoa[0], row:sh.aoa.find(x=>x[0]==='Unlinked own')}; }); console.log(JSON.stringify(rep));
 ok(rep.row && /Yes/.test(rep.row[rep.row.length-1]) && rep.row[6]!=='Nothing linked','Material link check: earlier counted, shown in its column');
 // teaching wording
 await p.evaluate(()=>erOpen('notation',['t1'])); await w(200);
 ok(await p.evaluate(()=>$('#erTitle').textContent==='Earlier classes' && /Student/.test($('#erWhoLbl').textContent)),'teaching says Earlier classes / Student'); await p.click('#erClear').catch(()=>{}); await closeAll();
 // selection bar
 await p.evaluate(()=>{ libEnter('notation','o3'); }); await w(200);
 ok(await p.evaluate(()=>!$('#libActEarlier').disabled && $('#libActEarlier').textContent==='Earlier lessons'),'selection bar has Earlier lessons'); await p.evaluate(()=>libExitAll());
 // 7 My repertoire
 await p.evaluate(()=>{ setNotSourceFilter('own-practice'); }); await w(200);
 ok(await p.evaluate(()=>$('#notMyRepBtn').offsetParent!==null),'My repertoire button shows in My Lessons');
 await p.evaluate(()=>myRepOpen()); await w(300);
 const items=await p.evaluate(()=>myRepItems().map(x=>x.title+'|'+x.guru)); console.log(items);
 ok(items.some(x=>x==='Sarali varisai 1|Ranjani') && items.some(x=>x==='Unlinked own|Gayatri'),'lists lesson-linked and earlier items with their Guru');
 await p.click('#mrAdd'); await w(200); await p.fill('#maName','Old piece'); await p.selectOption('#maType','Kriti'); await p.fill('#maGuru','Ranjani'); await p.click('#maSaveMore'); await w(200);
 await p.fill('#maName','Second old piece'); await p.click('#maSave'); await w(300);
 ok(await p.evaluate(()=>S.myRep.length===2 && !notActive().some(n=>n.title==='Old piece')),'added without a notation (not in the library)');
 await p.click('[data-mrg="Ranjani"]'); await w(200);
 ok(await p.evaluate(()=>[...document.querySelectorAll('#mrList .rep-title')].every(x=>/Ranjani/.test(x.textContent))),'Guru chip filters');
 await p.click('[data-mrg=""]'); await p.selectOption('#mrSortSel','name'); await w(200);
 ok(await p.evaluate(()=>!document.querySelector('#mrList .rep-type')),'sort by name has no headings');
 await p.click('#mrSelBtn'); await p.click('[data-mrkey^="mr_"] .rep-title'); await w(200);
 ok(await p.evaluate(()=>mrSel.size===1),'tap selects in select mode');
 await p.click('[data-mract=remove]'); await w(300);
 ok(await p.evaluate(()=>S.myRep.length===1),'Remove works for repertoire-only items'); await p.click('#toast .undo'); await w(300);
 ok(await p.evaluate(()=>S.myRep.length===2),'Undo restores');
 await p.evaluate(()=>{ if(!$('#m-myrep').classList.contains('open')) myRepOpen(); }); await w(200);
 await p.click('[data-mrmk]'); await w(300);
 ok(await p.evaluate(()=>notActive().some(n=>/old piece/i.test(n.title) && n.source==='own-practice')),'Make this a notation adds it to the My Lessons library');
 await p.screenshot({path:'/tmp/nc/myrep.png'});
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

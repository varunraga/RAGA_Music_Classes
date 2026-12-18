const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const errs=[];
 for(const vp of [{width:390,height:844,n:'phone'},{width:1200,height:900,n:'desktop'}]){
 const ctx=await b.newContext({viewport:vp}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); const w=ms=>p.waitForTimeout(ms), n=vp.n;
 const ev=(f,a)=>p.evaluate(f,a);
 await p.goto('http://localhost:8767/index.html'); await w(2500);
 const closeAll=()=>ev(()=>document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)));
 await closeAll();
 await ev(()=>{
  const nt=(id,t,src)=>({id,title:t,type:'Kriti',raga:'',tala:'',source:src,hasPdf:false,createdAt:1,updatedAt:1});
  S.notations=[nt('t1','Teach notation','teaching'),nt('o1','Own notation','own-practice')];
  S.recordingAlbums=[]; S.myRep=[];
  S.recordings=[{id:'rt',title:'Teach rec',classIds:[],source:'teaching',createdAt:5,updatedAt:5},{id:'ro',title:'Own rec',classIds:[],source:'own-practice',createdAt:4,updatedAt:4}];
  S.students=[{id:'s1',name:'Asha',status:'active',createdAt:1}];
  S.classes=[{cid:'l1',kind:'own-lesson',ownStatus:'Completed',withWhom:'Ranjani',studentIds:[],att:{},date:'2026-12-01',time:'17:00',dur:60,topic:'Own notation',notationIds:['o1'],createdAt:1}];
  persist(); renderAll(); });
 await closeAll();
 // ---- bottom bar and side bar
 ok(await ev(()=>[...document.querySelectorAll('.bnav')].map(b=>b.dataset.view).join()==='dashboard,students,calendar,earnings,mylessons,studio,analytics'),n+' bottom bar: 7 tabs in the agreed order');
 ok(await ev(()=>[...document.querySelectorAll('.nav-btn')].map(b=>b.dataset.view).join()==='dashboard,students,calendar,earnings,mylessons,studio,analytics'),n+' side bar: same tabs');
 ok(await ev(()=>document.querySelectorAll('#earningsPills .studio-pill').length===2),n+' Earnings has only Personal and RAGA');
 ok(await ev(()=>!document.querySelector('#view-earnings #myLessonsTable')),n+' the lessons table left Earnings');
 // ---- My Lessons: Lessons pill
 await p.click('.bnav[data-view=mylessons], .nav-btn[data-view=mylessons]:visible').catch(async()=>{ await ev(()=>go('mylessons')); }); await w(400); await closeAll();
 ok(await ev(()=>document.querySelector('.view.active').id==='view-mylessons'),n+' My Lessons opens');
 ok(await ev(()=>[...document.querySelectorAll('#mylessonsPills .studio-pill')].map(x=>x.textContent).join()==='Lessons,Notations,Recordings'),n+' pills: Lessons, Notations, Recordings');
 ok(await ev(()=>{ const t=$('#myLessonsTable'), r=$('#myRepPanel'); return t.offsetParent!==null && r.offsetParent!==null && r.getBoundingClientRect().top > t.getBoundingClientRect().top; }),n+' lessons list on top, repertoire below it');
 ok(await ev(()=>/Ranjani/.test($('#myLessonsTable').innerText)),n+' the lessons list shows the lesson');
 ok(await ev(()=>/Own notation/.test($('#mrList').innerText) && /Ranjani/.test($('#mrList').innerText)),n+' repertoire shows the learnt notation under its Guru');
 // ---- Notations / Recordings pills = my lessons library only
 await ev(()=>showStudioPane('notation', document.querySelector('#mylessonsPills [data-pane=notation]'))); await w(400);
 ok(await ev(()=>$('#notPane').parentNode.id==='view-mylessons' && $('#notPane').style.display!=='none' && notSourceFilter==='own-practice'),n+' Notations pill: shared screen sits in My Lessons, own library');
 ok(await ev(()=>[...document.querySelectorAll('#notationList .not-title')].map(x=>x.textContent.trim()).join()==='Own notation'),n+' shows only lesson notations');
 ok(await ev(()=>getComputedStyle($('#notSrcSeg')).display==='none'),n+' no My Teaching / My Lessons switch');
 await ev(()=>showStudioPane('recordings', document.querySelector('#mylessonsPills [data-pane=recordings]'))); await w(400);
 ok(await ev(()=>recSourceFilter==='own-practice' && $('#recPane').parentNode.id==='view-mylessons' && /Own rec/.test($('#recordingsList').innerText) && !/Teach rec/.test($('#recordingsList').innerText)),n+' Recordings pill: only lesson recordings');
 ok(await ev(()=>[...document.querySelectorAll('#view-mylessons > .studio-pane')].filter(x=>x.style.display!=='none').length===1),n+' exactly one pane visible in My Lessons');
 // ---- Links pop-up from here: lessons only, no switch
 await ev(()=>$('#notLinksBtn')&&0); await ev(()=>openRecLinks()); await w(500);
 ok(await ev(()=>lkSrc==='own-practice' && getComputedStyle($('#lkSrcSeg')).display==='none'),n+' Links (from lesson recordings): lessons only, no switch');
 ok(await ev(()=>!/Teach rec|Teach notation/.test($('#m-links').innerText)),n+' Links shows none of the teaching material');
 await closeAll();
 // ---- Studio: teaching library
 await ev(()=>go('studio')); await w(400); await closeAll();
 ok(await ev(()=>[...document.querySelectorAll('#view-studio > .studio-pane')].filter(x=>x.style.display!=='none').map(x=>x.dataset.pane).join()==='tanpura'),n+' Studio opens on Tanpura only (no stray pane)');
 ok(await ev(()=>$('#notPane').parentNode.id==='view-studio' && $('#recPane').parentNode.id==='view-studio' && notSourceFilter==='teaching' && recSourceFilter==='teaching'),n+' panes moved back to Studio, teaching library');
 await ev(()=>goStudio('notation')); await w(400);
 ok(await ev(()=>[...document.querySelectorAll('#notationList .not-title')].map(x=>x.textContent.trim()).join()==='Teach notation'),n+' Studio Notation shows only teaching notations');
 await ev(()=>goStudio('recordings')); await w(400);
 ok(await ev(()=>/Teach rec/.test($('#recordingsList').innerText) && !/Own rec/.test($('#recordingsList').innerText)),n+' Studio Recordings shows only teaching recordings');
 await ev(()=>openRecLinks()); await w(500);
 ok(await ev(()=>lkSrc==='teaching' && getComputedStyle($('#lkSrcSeg')).display==='none'),n+' Links (from Studio): teaching only, no switch'); await closeAll();
 ok(await ev(()=>{ goStudio('tala'); goStudio('notation'); return [...document.querySelectorAll('#view-studio > .studio-pane')].filter(x=>x.style.display!=='none').length===1; }),n+' Studio switching keeps one pane visible');
 // ---- go back and forth many times
 const seq=await ev(()=>{ const out=[]; for(const [f,a] of [['goMyLessons','notation'],['goStudio','notation'],['goMyLessons','recordings'],['goStudio','tanpura'],['goMyLessons','lessons'],['goStudio','recordings']]){ window[f](a); const v=document.querySelector('.view.active'); out.push(v.id+':'+[...v.children].filter(c=>c.classList.contains('studio-pane')&&c.style.display!=='none').map(c=>c.dataset.pane).join('+')); } return out.join(' '); });
 console.log(seq);
 ok(seq==='view-mylessons:notation view-studio:notation view-mylessons:recordings view-studio:tanpura view-mylessons:lessons view-studio:recordings',n+' hopping between tabs always shows exactly the right pane');
 // ---- opening an item goes to the tab it belongs to
 await ev(()=>{ goLib('notation','o1'); }); await w(300); ok(await ev(()=>document.querySelector('.view.active').id==='view-mylessons'),n+' a lesson notation opens in My Lessons'); await closeAll();
 await ev(()=>{ goLib('notation','t1'); }); await w(300); ok(await ev(()=>document.querySelector('.view.active').id==='view-studio'),n+' a teaching notation opens in Studio'); await closeAll();
 await ev(()=>{ goLib('recordings','ro'); }); await w(300); ok(await ev(()=>document.querySelector('.view.active').id==='view-mylessons'),n+' a lesson recording opens in My Lessons'); await closeAll();
 // ---- keyboard / swipe pane switching
 await ev(()=>goMyLessons('lessons')); await closeAll(); await p.keyboard.press('Control+ArrowRight'); await w(300);
 ok(await ev(()=>document.querySelector('#mylessonsPills .studio-pill.on').dataset.pane==='notation'),n+' Ctrl+Right moves to the next pill in My Lessons');
 await p.keyboard.press('3'); await w(300); ok(await ev(()=>document.querySelector('#mylessonsPills .studio-pill.on').dataset.pane==='recordings'),n+' number key 3 opens Recordings');
 // ---- Analytics
 await ev(()=>go('analytics')); await w(400); await closeAll();
 ok(await ev(()=>[...document.querySelectorAll('#analyticsPills .studio-pill')].map(x=>x.textContent).join()==='Insights,Reports'),n+' Analytics pills: Insights, Reports');
 ok(await ev(()=>$('#insCards').offsetParent!==null && $('#view-reports').offsetParent===null),n+' Insights shown first, Reports hidden');
 await ev(()=>document.querySelector('#analyticsPills [data-pane=reports]').click()); await w(300);
 ok(await ev(()=>$('#view-reports').offsetParent!==null && $('#insCards').offsetParent===null && document.querySelectorAll('#view-reports [data-report]').length>5),n+' Reports pill shows the report list');
 await ev(()=>go('studio')); await ev(()=>go('insights')); await w(300);
 ok(await ev(()=>document.querySelector('.view.active').id==='view-analytics' && document.querySelector('#analyticsPills .studio-pill.on').dataset.pane==='insights' && document.querySelector('#pageTitle').textContent==='Analytics'),n+' go("insights") lands on Analytics > Insights (older shortcuts keep working)');
 await ev(()=>go('reports')); await w(300);
 ok(await ev(()=>document.querySelector('#analyticsPills .studio-pill.on').dataset.pane==='reports'),n+' go("reports") lands on Analytics > Reports');
 // ---- restoring the last screen from an older save
 ok(await ev(()=>{ S.meta.lastView='reports'; go(S.meta.lastView,true); return document.querySelector('.view.active').id==='view-analytics'; }),n+' an old saved "reports" screen restores to Analytics');
 // ---- repertoire panel works inline
 await ev(()=>goMyLessons('lessons')); await closeAll(); await w(200);
 await ev(()=>{ $('#mrAdd').scrollIntoView({block:'center'}); }); await p.click('#mrAdd'); await w(250); await p.fill('#maName','Inline piece'); await p.selectOption('#maType','Geetham'); await p.fill('#maGuru','Gayatri'); await p.click('#maSave'); await w(300);
 ok(await ev(()=>/Inline piece/.test($('#mrList').innerText) && S.myRep.length===1),n+' Add to my repertoire works inside the tab');
 await ev(()=>{ $('#mrSelBtn').scrollIntoView({block:'center'}); }); await p.click('#mrSelBtn'); await w(200);
 ok(await ev(()=>!$('#mrSelBar').hidden && getComputedStyle($('#mrSelBar')).position==='fixed'),n+' selection bar appears (fixed at the bottom)');
 await ev(()=>{ const t=[...document.querySelectorAll('#mrList [data-mrkey]')].find(x=>/Inline/.test(x.innerText)); t.querySelector('.rep-title').scrollIntoView({block:'center'}); }); await w(100);
 await p.click('#mrList [data-mrkey^="mr_"] .rep-title'); await w(200);
 ok(await ev(()=>mrSel.size===1),n+' tap selects'); await ev(()=>{ document.querySelector('#mrSelBar [data-mract=done]').click(); }); await w(200);
 ok(await ev(()=>$('#mrSelBar').hidden),n+' Done hides the bar');
 await p.screenshot({path:`/tmp/nc/t_${n}_lessons.png`});
 await ev(()=>goMyLessons('notation')); await w(300); await p.screenshot({path:`/tmp/nc/t_${n}_notations.png`});
 await ev(()=>go('studio')); await w(300); await p.screenshot({path:`/tmp/nc/t_${n}_studio.png`});
 await ctx.close();
 }
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

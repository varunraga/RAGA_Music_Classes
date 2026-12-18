const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const errs=[];
 for(const [n,vp] of [['phone',{width:390,height:844}],['desktop',{width:1200,height:900}]]){
 const p=await (await b.newContext({viewport:vp})).newPage(); p.on('pageerror',e=>errs.push(e.message)); const w=ms=>p.waitForTimeout(ms), ev=f=>p.evaluate(f);
 await p.goto('http://localhost:8767/index.html'); await w(2500); const closeAll=()=>ev(()=>document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id))); await closeAll();
 await ev(()=>{ const nt=(id,t,src)=>({id,title:t,type:'Kriti',raga:'',tala:'',source:src,hasPdf:false,createdAt:1,updatedAt:1});
  S.notations=[nt('t1','Teach notation','teaching'),nt('o1','Own notation','own-practice')]; S.recordingAlbums=[]; S.myRep=[]; S.students=[];
  S.recordings=[{id:'rt',title:'Teach rec',classIds:[],source:'teaching',createdAt:5,updatedAt:5},{id:'ro',title:'Own rec',classIds:[],source:'own-practice',createdAt:4,updatedAt:4},{id:'rl',title:'Linked rec',classIds:[],linkedNotationId:'o1',source:'own-practice',createdAt:3,updatedAt:3}];
  S.classes=[]; persist(); renderAll(); }); await closeAll();
 ok(await ev(()=>[...document.querySelectorAll('.bnav')].map(x=>x.textContent.trim()).join()==='Home,Students,Calendar,Earnings,Learning,Studio,Analytics'),n+' bottom bar names: Learning');
 ok(await ev(()=>/Learning/.test(document.querySelector('.nav-btn[data-view=mylessons]').textContent)),n+' side bar: Learning');
 ok(await ev(()=>{ const t=document.querySelector('.bnav[data-view=mylessons]'); const r=document.createRange(); r.selectNodeContents(t); const rs=[...r.getClientRects()].filter(x=>x.width>0); return new Set(rs.map(x=>Math.round(x.top))).size<=2; }),n+' the Learning label sits on one line');
 ok(await ev(()=>getComputedStyle(document.querySelector('.bnav[data-view=mylessons] svg')).color==='rgb(138, 43, 43)'),n+' Learning icon is maroon in light mode');
 ok(await ev(()=>/M7 5h10/.test(document.querySelector('.bnav[data-view=earnings] svg').innerHTML) && /M7 5h10/.test(document.querySelector('.nav-btn[data-view=earnings] svg').innerHTML)),n+' Earnings icon is the rupee sign (both bars)');
 await ev(()=>go('mylessons')); await w(300); await closeAll();
 ok(await ev(()=>document.querySelector('#pageTitle').textContent==='Learning'),n+' page title says Learning');
 await ev(()=>showStudioPane('notation',document.querySelector('#mylessonsPills [data-pane=notation]'))); await w(300);
 ok(await ev(()=>$('#notPane .studio-banner-wrap').offsetParent===null && $('#notPane .panel-head h3').textContent==='My notations'),n+' Learning > Notations: no banner, heading "My notations"');
 await ev(()=>showStudioPane('recordings',document.querySelector('#mylessonsPills [data-pane=recordings]'))); await w(300);
 ok(await ev(()=>$('#recPane .studio-banner-wrap').offsetParent===null && $('#recPane .panel-head h3').textContent==='My recordings'),n+' Learning > Recordings: no banner, heading "My recordings"');
 await ev(()=>goStudio('notation')); await w(300);
 ok(await ev(()=>$('#notPane .studio-banner-wrap').offsetParent!==null && $('#notPane .panel-head h3').textContent==='Notation library'),n+' Studio > Notation keeps its banner and heading');
 await ev(()=>goStudio('recordings')); await w(300);
 ok(await ev(()=>$('#recPane .studio-banner-wrap').offsetParent!==null && $('#recPane .panel-head h3').textContent==='Recordings'),n+' Studio > Recordings keeps its banner and heading');
 // New notation on a single recording (Links > Recordings)
 await ev(()=>{ openLinksManager(null,'own-practice','rec'); }); await w(500);
 ok(await ev(()=>!!document.querySelector('[data-rlrid="ro"] [data-rlnnew]') && !document.querySelector('[data-rlrid="rl"] [data-rlnnew]')),n+' Links > Recordings: "+ New notation…" only on a recording with no notation');
 await ev(()=>document.querySelector('[data-rlrid="ro"] [data-rlnnew]').click()); await w(500);
 ok(await ev(()=>document.querySelector('#m-newnot').classList.contains('open')),n+' it opens the New notation pop-up');
 await ev(()=>{ $('#nnName').value='Created from recording'; }); await p.click('#nnSave'); await w(500);
 ok(await ev(()=>{ const r=S.recordings.find(x=>x.id==='ro'), n=r&&r.linkedNotationId&&notById(r.linkedNotationId); return !!n && n.title==='Created from recording' && n.source==='own-practice'; }),n+' saving creates the notation in My lessons and links the recording');
 ok(await ev(()=>!document.querySelector('[data-rlrid="ro"] [data-rlnnew]')),n+' the row now shows the notation, no New notation button');
 await ev(()=>openLinksManager(null,'teaching','rec')); await w(500);
 ok(await ev(()=>!!document.querySelector('[data-rlrid="rt"] [data-rlnnew]')),n+' same button in the teaching list'); await closeAll();
 // card menu in the library
 await ev(()=>goMyLessons('recordings')); await w(400); await closeAll();
 await ev(()=>{ S.recordings.find(x=>x.id==='ro').linkedNotationId=''; renderAll(); }); await w(300);
 ok(await ev(()=>{ const m=document.querySelector('#recordingsList').innerHTML; return /data-recact="newn" data-id="ro"/.test(m) && !/data-recact="newn" data-id="rl"/.test(m); }),n+' recording card menu offers New notation only when none is linked');
 await p.screenshot({path:`/tmp/nc/p_${n}_rec.png`});
 await ev(()=>{ go('dashboard'); }); await w(300); await p.screenshot({path:`/tmp/nc/p_${n}_bar_light.png`});
 await ev(()=>{ applyTheme&&0; document.documentElement.setAttribute('data-theme','dark'); }); await w(300); await ev(()=>go('mylessons')); await w(300); await p.screenshot({path:`/tmp/nc/p_${n}_bar_dark.png`});
 }
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

// Repertoire-only items, no dates; Excel formatting; Material link check report
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(3000); const w=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{
   S.students=[{id:'s1',name:'Asha Personal',cat:'Personal',category:'Personal',mode:'Online',offlineFee:800,onlineFee:800,status:'active',createdAt:Date.now()}];
   S.recordingAlbums=[{id:'a1',name:'Sarali',description:'with gamaka in all 3 speeds'}];
   S.notations=[{id:'n1',title:'Sarali varisai 1',type:'Varase & Alankaras',raga:'Mayamalavagowla',hasPdf:true,createdAt:1,updatedAt:1},{id:'n2',title:'Janta varisai with a very long title that goes on and on',type:'Varase & Alankaras',raga:'Mayamalavagowla',hasPdf:false,createdAt:1,updatedAt:1},{id:'n3',title:'Lonely notation',type:'Geetham',hasPdf:false,createdAt:1,updatedAt:1}];
   S.recordings=[{id:'r1',title:'Sarali 1',albumId:'a1',classIds:['c1'],linkedNotationId:'n1',createdAt:5,updatedAt:5,durationSec:65},{id:'r2',title:'Loose recording',classIds:[],createdAt:4,updatedAt:4,durationSec:10},{id:'r3',title:'Class only',classIds:['c2'],createdAt:3,updatedAt:3}];
   S.classes=[{cid:'c1',kind:'teaching',studentIds:['s1'],date:'2026-12-01',time:'17:00',dur:60,mode:'Online',mat:{},att:{s1:'Completed'},notationIds:['n1'],topic:'Sarali varisai 1 to 4 in three speeds, with a very long topic text that should wrap inside its cell rather than being cut off',createdAt:1},
     {cid:'c2',kind:'teaching',studentIds:['s1'],date:'2026-12-02',time:'17:00',dur:60,mode:'Online',mat:{},att:{s1:'Completed'},createdAt:1},
     {cid:'c3',kind:'teaching',studentIds:['s1'],date:'2026-12-03',time:'17:00',dur:60,mode:'Online',mat:{},att:{s1:'Completed'},noNotation:true,createdAt:1},
     {cid:'c4',kind:'teaching',studentIds:['s1'],date:'2026-12-04',time:'17:00',dur:60,mode:'Online',mat:{},att:{s1:'Completed'},notationIds:['n2'],createdAt:1}];
   persist(); renderAll(); openProfile('s1'); }); await w(500);
 // repertoire: add names that are not in the library
 await p.click('#profRepAdd'); await w(300);
 ok(await p.evaluate(()=>!document.querySelector('#raDate') && document.querySelector('#raTitle').textContent==='Add to repertoire'),'Add pop-up has no date field');
 const nBefore=await p.evaluate(()=>notActive().length);
 await p.fill('#raName','Maha Ganapathim'); await p.selectOption('#raStage','learnt'); await p.click('#raSaveMore'); await w(300);
 ok(await p.evaluate(()=>document.querySelector('#m-rep-add').classList.contains('open') && $('#raName').value===''),'Add and add another keeps the pop-up open and clears the name');
 await p.fill('#raName','Endaro Mahanubhavulu'); await p.fill('#raRaga','Sri'); await p.click('#raSave'); await w(400);
 const st1=await p.evaluate(()=>({own:(sById('s1').repOwn||[]).map(x=>x.title), lib:notActive().length, txt:document.querySelector('#profRepList').innerText}));
 console.log(st1.own); ok(st1.own.length===2 && st1.lib===nBefore,'typed names are kept only in the student\u2019s repertoire (library unchanged)');
 ok(/Maha Ganapathim/.test(st1.txt) && /Endaro Mahanubhavulu/.test(st1.txt),'they show in the repertoire list');
 ok(!/since/i.test(st1.txt),'no "since" dates in the list');
 ok(await p.evaluate(()=>repAllItems(sById('s1')).find(x=>x.title==='Maha Ganapathim').sg)==='learnt','stage Learnt kept');
 await p.screenshot({path:'/tmp/nc/rep-own.png',fullPage:true});
 // edit + stage dropdown + remove
 await p.click('[data-repown]'); await w(300);
 ok(await p.evaluate(()=>$('#raTitle').textContent==='Edit repertoire item' && $('#raDel').offsetParent!==null),'tapping an item opens Edit with Remove');
 await p.fill('#raName','Endaro Mahanubhavulu (Pancharatna)'); await p.click('#raSave'); await w(300);
 ok(await p.evaluate(()=>sById('s1').repOwn.some(x=>x.title==='Endaro Mahanubhavulu (Pancharatna)')),'edit saved');
 // make a notation
 await p.click('[data-repownmk]'); await w(300);
 ok(await p.evaluate(()=>notActive().length===1+3 && (sById('s1').repOwn||[]).length===1),'Make this a notation moves it into the library');
 // library pick still works
 await p.click('#profRepAdd'); await p.fill('#raName','Lonely'); await w(200); await p.click('[data-rapick]'); await p.click('#raSave'); await w(300);
 ok(await p.evaluate(()=>(sById('s1').repExtra||[]).includes('n3')),'picking from the library still adds that notation');
 // remove
 await p.click('[data-repown]'); await w(200); await p.click('#raDel'); await w(300);
 ok(await p.evaluate(()=>(sById('s1').repOwn||[]).length===0),'Remove deletes the item');
 // repertoire report has no date columns and includes own items
 await p.evaluate(()=>{ sById('s1').repOwn=[{id:'ro_x',title:'Old piece',type:'Kriti',raga:'Sri'}]; persist(); });
 const rr=await p.evaluate(()=>{ const r=repRepertoire('s1'); return {head:r.sheets[0].aoa[0], rows:r.sheets[0].aoa.map(x=>x[1])}; });
 console.log(rr); ok(!rr.head.includes('Learning since') && !rr.head.includes('Learnt on') && rr.rows.includes('Old piece'),'repertoire report: no date columns, includes the repertoire-only item');
 // ---- Excel files
 const save=async(label,fn)=>{ const [d]=await Promise.all([p.waitForEvent('download'), p.evaluate(fn)]); const path='/tmp/nc/'+label+'.xlsx'; await d.saveAs(path); return path; };
 const f1=await save('matlink',()=>{ const r=repLibCheck(); aoaDownload(r.file, r.title, r.sheets); });
 const f2=await save('repertoire',()=>{ const r=repRepertoire('s1'); aoaDownload(r.file, r.title, r.sheets); });
 console.log(JSON.stringify(await p.evaluate(()=>{ const r=repLibCheck(); return {sheets:r.sheets.map(s=>s.name+' ('+(s.aoa.length-1)+')'), title:r.title, file:r.file}; })));
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

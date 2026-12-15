// Links pop-up: Notations search works; chips split by what is missing (class/notation and recording)
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
 const r = await p.evaluate(async()=>{ const o={}, w=ms=>new Promise(r=>setTimeout(r,ms));
   S.students=[{id:'s1',name:'Asha',fee:500,active:true}];
   S.notations=[{id:'n1',title:'Vatapi Ganapatim',type:'Kriti',raga:'Hamsadhwani',source:'teaching'},{id:'n2',title:'Mayamalavagowla Alankaras',type:'Varisai',source:'teaching'},{id:'n3',title:'Datu Varase',type:'Varisai',source:'teaching'},{id:'n4',title:'Lonely Piece',type:'Kriti',source:'teaching'}];
   const cls=(id,nots)=>({cid:id,kind:'class',studentIds:['s1'],date:'2026-12-01',time:'10:00',dur:60,att:{s1:'Completed'},notationIds:nots,topic:id});
   S.classes=[cls('c1',['n1']),cls('c2',['n2']),cls('c3',[]),cls('c4',[]),Object.assign(cls('c5',[]),{noNotation:true}),Object.assign(cls('c6',[]),{noNotation:true})];
   // recordings: n1+c1 (full), n3 only (needs a class), c4 only (class needs a notation), c6 only (no-notation class + recording)
   const rec=(id,nid,cids)=>({id,title:'Rec '+id,linkedNotationId:nid||null,classIds:cids||[],createdAt:Date.now(),source:'teaching'});
   S.recordings=[rec('r1','n1',['c1']),rec('r2','n3',[]),rec('r3',null,['c4']),rec('r4',null,['c6'])];
   openLinksManager(null,'teaching','comp'); await w(300);
   const click=v=>{ document.querySelector('#lkLinkSeg [data-v="'+v+'"]').click(); };
   const titles=()=>[...document.querySelectorAll('#lkList .lk-gtitle')].map(x=>x.textContent).sort();
   o.compChips=[...document.querySelectorAll('#lkLinkSeg button')].map(x=>x.textContent);
   const states={}; for(const v of ['none','needs','norec','full']){ click(v); await w(150); states[v]=titles(); } o.compStates=states; click(''); await w(150);
   const i=document.querySelector('#lkSearch'); i.value='vatapi'; i.dispatchEvent(new Event('input',{bubbles:true})); await w(200); o.compSearch=titles(); o.compCount=document.querySelector('#lkCount').textContent;
   i.value='hamsa'; i.dispatchEvent(new Event('input',{bubbles:true})); await w(200); o.compSearchRaga=titles();
   i.value='zzz'; i.dispatchEvent(new Event('input',{bubbles:true})); await w(200); o.compSearchNone=titles(); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true}));
   // class view
   document.querySelector('#lkViewSeg [data-v="class"]').click(); await w(300);
   o.clsChips=[...document.querySelectorAll('#lkLinkSeg button')].map(x=>x.textContent);
   const cs=()=>[...document.querySelectorAll('#lkList [data-cid], #lkList .lk-row')].length;
   const cstates={}; for(const v of ['none','needs','norec','full','nonote']){ click(v); await w(200); cstates[v]=document.querySelector('#lkCount').textContent+' | '+[...document.querySelectorAll('#lkList .lk-topic, #lkList .lk-top')].map(x=>x.textContent.trim()).join(','); } o.cstates=cstates;
   o.classCount={}; for(const v of ['none','needs','norec','full','nonote','']){ lkLinkF=v; o.classCount[v]=lnkFiltered().map(c=>c.cid).sort().join(','); }
   // library check route
   lkLinkF='lacknot'; renderLinksManager(); o.lack=lnkFiltered().map(c=>c.cid).sort().join(','); o.lackStays = lkLinkF;
   return o; });
 console.log(JSON.stringify(r,null,1));
 ok(JSON.stringify(r.compChips)==='["All","Nothing linked","Needs a class","Needs a recording","Fully linked"]','Notations chips');
 ok(r.compStates.none.join()==='Lonely Piece','Notations: nothing linked = no class and no recording');
 ok(r.compStates.needs.join()==='Datu Varase','Notations: needs a class = has a recording, no class');
 ok(r.compStates.norec.join()==='Mayamalavagowla Alankaras','Notations: needs a recording = has a class, no recording');
 ok(r.compStates.full.join()==='Vatapi Ganapatim','Notations: fully linked = class and recording');
 ok(r.compSearch.join()==='Vatapi Ganapatim' && r.compSearchRaga.join()==='Vatapi Ganapatim' && r.compSearchNone.length===0,'Notations search by title and raga; no match shows none');
 ok(JSON.stringify(r.clsChips)==='["All","Nothing linked","Needs a notation","Needs a recording","Fully linked","No notation needed"]','Classes chips');
 ok(r.classCount.none==='c3' && r.classCount.needs==='c4' && r.classCount.norec==='c2,c5' && r.classCount.full==='c1,c6' && r.classCount.nonote==='c5,c6' && r.classCount['']==='c1,c2,c3,c4,c5,c6','Classes: states split as agreed (No notation needed counts as fully linked once it has a recording)');
 ok(r.lack==='c3,c4' && r.lackStays==='lacknot','Library check route: classes without a notation stay listed');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

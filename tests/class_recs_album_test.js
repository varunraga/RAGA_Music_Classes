// Class pop-up: recordings from an album with 2+ linked show as one album card ("N of M linked"); a lone one stays a plain row; "Choose the ones taught in this class" attaches notation recordings. node tests/class_recs_album_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:800}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{
  S.recordingAlbums=S.recordingAlbums||[]; S.recordingAlbums.push({id:'tA',name:'Test album A',description:'Slow and fast'},{id:'tB',name:'Test album B',description:'Other'});
  S.notations=S.notations||[]; S.notations.push({id:'tN',title:'Test notation',source:'teaching'});
  const mk=(id,al,cls,nid)=>({id,title:'Rec '+id,albumId:al||undefined,classIds:cls?['tC']:[],linkedNotationId:nid,durationSec:100,createdAt:Date.now()-1e6,source:'teaching'});
  S.recordings=S.recordings||[]; S.recordings.push(mk('a1','tA',1,'tN'),mk('a2','tA',1,'tN'),mk('a3','tA',1,'tN'),mk('a4','tA',0,'tN'),mk('b1','tB',1,'tN'),mk('b2','tB',0,'tN'),mk('c1','',1,''),mk('n1','',0,'tN'),mk('n2','tB',0,'tN'));
  S.students=S.students||[]; S.students.push({id:'tS',name:'Test student',type:'personal',active:true,createdAt:Date.now()}); const st=S.students[S.students.length-1];
  S.classes.push({cid:'tC',date:'2026-12-21',time:'18:00',kind:'personal',studentIds:[st.id],att:{[st.id]:'Scheduled'},topic:'Test',notationIds:['tN'],notationOk:['tN'],durationMin:60});
  });
 await p.evaluate(()=>{ openClassModal('tC'); }); await p.waitForTimeout(600);
 await p.evaluate(()=>{ renderClsRecs(S.classes.find(c=>c.cid==='tC')); });
 console.log(await p.evaluate(()=>JSON.stringify({eff:clsEffIds(S.classes.find(c=>c.cid==='tC')),picked:clsNotPicked,open:document.getElementById('m-class').classList.contains('open')})));
 const info=await p.evaluate(()=>{ const q=s=>[...document.querySelectorAll('#cRecs '+s)].map(e=>e.textContent.trim().replace(/\s+/g,' ')); return {heads:q('.rg-ah'), rows:q('.rg-row b')}; });
 console.log(JSON.stringify(info));
 ok(info.heads.some(h=>/Test album A/.test(h) && /3 of 4 linked/.test(h) && /Slow and fast/.test(h)),'album A with 3 linked shows one album card: name, description, "3 of 4 linked"');
 ok(!info.heads.some(h=>/Test album B/.test(h) && info.heads.indexOf(h)===0),'a lone recording from album B is not given an album card in the "from this class" list');
 ok(info.rows.includes('Rec b1') && info.rows.includes('Rec c1'),'single recordings stay as plain rows');
 await p.evaluate(()=>{ document.querySelector('#cRecs details').open=true; document.querySelector('#cRecs').scrollIntoView(); });
 await p.screenshot({path:'/tmp/mx/crecs.png'});
 await p.click('#cRecViaAttach'); await p.waitForTimeout(400);
 const pk=await p.evaluate(()=>[...document.querySelectorAll('#pkList .pk-item b')].map(e=>e.textContent));
 ok(pk.length>0 && pk.every(t=>/Rec (a4|b2|n1|n2)/.test(t)),'the picker offers only the notation recordings not yet in this class',pk);
 await p.click('#pkList input[data-pkm="n1"]'); await p.click('#pkDone'); await p.waitForTimeout(500);
 ok(await p.evaluate(()=>S.recordings.find(r=>r.id==='n1').classIds.includes('tC')),'ticked recording is now linked to this class');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

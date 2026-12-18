const {chromium}=require('playwright');let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad=1};
(async()=>{const b=await chromium.launch();const er=[];for(const [n,vp] of [['phone',{width:390,height:844}],['desktop',{width:1200,height:900}]]){
const p=await (await b.newContext({viewport:vp})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8767/index.html');await p.waitForTimeout(2500);const ev=f=>p.evaluate(f);
ok(await ev(()=>!!$('#rRepSrc')&&!!$('#rLibSrc')),n+' both dropdowns exist');
ok(await ev(()=>{const t=repLibCheck('teaching'),o=repLibCheck('own-practice'),a=repLibCheck();const nm=x=>x.sheets.map(s=>s.name).join();
 return /Teaching - /.test(nm(t))&&!/My Lessons - /.test(nm(t))&&/Most taught/.test(nm(t))&&/My Lessons - /.test(nm(o))&&!/Teaching - /.test(nm(o))&&!/Most taught/.test(nm(o))&&/Most taught/.test(nm(a))&&/Teaching - /.test(nm(a))&&/My Lessons - /.test(nm(a))&&/My Lessons/.test(o.file)&&/Teaching/.test(t.file);}),n+' material check: separate reports, no "most taught" for My Lessons');
await ev(()=>{S.myRep=[{id:'m1',title:'Varna',type:'Varnam',raga:'',guru:'G',createdAt:1,updatedAt:1}];persist();});
ok(await ev(()=>{const r=repMyRepertoire();return !!r&&r.title==='My repertoire';}),n+' My repertoire report builds');
await ev(()=>{go('analytics')}); 
await ev(()=>{$('#rRepSrc').value='own-practice';$('#rRepSrc').dispatchEvent(new Event('change'));});
ok(await ev(()=>$('#rRepStudent').style.display==='none'),n+' student picker hidden for My Lessons');
ok(await ev(()=>{$('#rRepSrc').value='teaching';$('#rRepSrc').dispatchEvent(new Event('change'));return $('#rRepStudent').style.display!=='none';}),n+' and back for Teaching');
}
ok(!er.length,'no page errors '+er.join('|'));await b.close();process.exit(bad)})();

// Damaged or lost saved data: the safety copy, the start-up prompt and the unreadable original. Run: python3 -m http.server 8767 &  then  node tests/data_safety_test.js
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
const URL='http://localhost:8767/index.html'; const w=ms=>p.waitForTimeout(ms);
const load=async()=>{ errs.push('--load'); await p.goto(URL); await w(2500); };
const modalOpen=()=>p.evaluate(()=>document.querySelector('#m-data-problem').classList.contains('open'));
const stu=n=>Array.from({length:n},(_,i)=>({id:'s'+i,name:'Student '+i,cat:'Personal',category:'Personal',mode:'Online',offlineFee:800,onlineFee:800,status:'active',createdAt:Date.now()}));
await load();
ok(!(await modalOpen()),'a first open shows no data prompt');
await p.evaluate(s=>{ S.students=s; persist(); }, stu(3)); await w(2500);
ok(await p.evaluate(async()=>{ const r=await (await caches.open('raga-data-v1')).match('https://raga-data.invalid/state'); return !!r && JSON.parse(await r.text()).students.length===3; }),'a safety copy with 3 students is saved after a save');
await load(); ok(!(await modalOpen()),'normal reload: no prompt');
// unreadable
await p.evaluate(()=>{ localStorage.setItem('ragaMusicClasses.v1','{"students":[{"id":"s0"'); }); await load();
ok(await modalOpen(),'unreadable data: the prompt opens');
ok(/3 students/.test(await p.textContent('#dpBody')) && /could not be read/.test(await p.textContent('#dpSub')),'it names the safety copy (3 students) and the problem',await p.textContent('#dpBody'));
ok(await p.evaluate(()=>localStorage.getItem('ragaMusicClasses.v1.unreadable')==='{"students":[{"id":"s0"'),'the unreadable original is kept');
await p.click('#dpRestore'); await w(2500);
ok(await p.evaluate(()=>S.students.length)===3 && !(await modalOpen()),'Restore brings the 3 students back, no prompt after');
await p.evaluate(()=>sessionStorage.removeItem('raga_data_restored'));
// storage cleared
await p.evaluate(()=>localStorage.removeItem('ragaMusicClasses.v1')); await load();
ok(await modalOpen() && /Nothing was found/.test(await p.textContent('#dpSub')),'storage cleared: the prompt opens');
await p.click('#dpKeep'); await w(400);
ok(!(await modalOpen()),'Keep closes it');
await p.evaluate(()=>{ persist(); }); await w(2500);
await load(); ok(!(await modalOpen()) && await p.evaluate(()=>S.students.length)===0,'after Keep, a reload does not ask again and the app is empty');
ok(await p.evaluate(async()=>{ const r=await (await caches.open('raga-data-v1')).match('https://raga-data.invalid/before-drop'); return !!r && JSON.parse(await r.text()).students.length===3; }),'the 3-student copy is kept as before-drop when the new copy is empty');
// wrong kind
await p.evaluate(()=>{ localStorage.setItem('ragaMusicClasses.v1', JSON.stringify({students:'abc',classes:[null,{cid:'c1',studentIds:[],att:{},mat:{},date:'2026-12-01',time:'10:00',status:'Scheduled'}],payments:[],seq:5,meta:[]})); sessionStorage.removeItem('raga_data_restored'); }); await load();
ok(await modalOpen() && /removed/.test(await p.textContent('#dpSub')),'wrong-kind parts: it repaired and asks',await p.textContent('#dpSub'));
ok(await p.evaluate(()=>Array.isArray(S.students) && S.classes.length===1 && typeof S.seq==='object' && S.seq.stu>=1),'the app started with a usable state (no crash)');
await p.click('#dpRestore'); await w(2500);
ok(await p.evaluate(()=>S.students.length)===3,'Restore from the repaired state works');
// no safety copy at all
await p.evaluate(async()=>{ await caches.delete('raga-data-v1'); localStorage.setItem('ragaMusicClasses.v1','{bad'); sessionStorage.removeItem('raga_data_restored'); }); await load();
ok(!(await modalOpen()) && await p.evaluate(()=>/could not be read/.test(document.querySelector('#toast').textContent)),'no safety copy: a plain message, no empty prompt');
ok(await p.evaluate(()=>localStorage.getItem('ragaMusicClasses.v1.unreadable')==='{bad'),'the original is still kept');
ok(errs.filter(x=>x!=='--load').length===0,'no page errors',errs.filter(x=>x!=='--load').slice(0,3));
await b.close(); process.exit(bad);})();

const {chromium}=require('playwright');let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad=1};
(async()=>{const b=await chromium.launch();const er=[];for(const [n,vp] of [['phone',{width:390,height:844}],['desktop',{width:1200,height:900}]]){
const p=await (await b.newContext({viewport:vp})).newPage();p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:8767/index.html');await p.waitForTimeout(2500);const ev=f=>p.evaluate(f);
const names=(t,titles)=>p.evaluate(([t,titles])=>{S.notations=titles.map((x,i)=>({id:'n'+i,title:x,type:'Varisai',raga:'',tala:'',source:'teaching',hasPdf:false,createdAt:1,updatedAt:1}));return clsSugMatches(t,[],'teaching').map(x=>x.title).join('|');},[t,titles]);
for(const titles of [['Janta Varisai','Datu Varisai','Sarali Varisai'],['Jhanti Varisai 1','Dhatu Varisai (Sarali)','Sarali Varisai']]){
 const a=titles[0],d=titles[1];
 for(const t of ['jhanti','jhantai','varasai','Revised Jhanti','Revised Jhanti varasai','Revised Jhanti varasai - 5th and Datu','Revised Jhanti varasai - 5th and Datu Varasai - 1st and 2nd','Revised Jhanti varasai - 5th and Dhaatu varasai - 1st and 2nd'])
  { const r=await names(t,titles); const want=/(Datu|Dhatu|Dhaatu)\s+varasai - 1st/i.test(t)||/Datu$/i.test(t)?d:a;
    if(/varasai$/.test(t)&&t==='varasai') ok(r.includes('Varisai'),n+' ['+a+'] "'+t+'" → '+r); else ok(r.split('|').includes(want),n+' ['+a+'] "'+t+'" → '+r); }
}
ok(await names('xyz qwerty',['Janta Varisai'])==='',n+' unrelated text suggests nothing');
ok(await names('Revised 5th',['Janta Varisai'])==='',n+' only filler suggests nothing');
}
ok(!er.length,'no page errors '+er.join('|'));await b.close();process.exit(bad)})();

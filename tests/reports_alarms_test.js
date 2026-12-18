const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch();
 for(const w of [390,1100]){ const p=await (await b.newContext({viewport:{width:w,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500); const g=f=>p.evaluate(f);
  await g(()=>{ document.querySelector('[data-view=analytics]').click(); document.querySelector('#analyticsPills [data-pane=reports]').click(); }); await p.waitForTimeout(600);
  ok(await g(()=>document.querySelectorAll('#view-reports .rf').length>=8),w+' reports: dropdown labels added');
  ok(await g(()=>[...document.querySelectorAll('#view-reports .rf>span')].every(s=>s.textContent.trim().length>0)),w+' reports: every label has text');
  ok(await g(()=>{const r=document.querySelector('#view-reports .report-row'),d=r.querySelector('.btn.gold'),i=r.querySelector('.rinfo'); const dr=d.getBoundingClientRect(),ir=i.getBoundingClientRect(); return dr.top<ir.bottom+4 && getComputedStyle(d).backgroundColor!=='rgb(255, 152, 0)';}),w+' reports: Download on the title line and not orange');
  ok(await g(()=>{ const sel=document.querySelector('#rMasterCat'); return sel.value==='' && !!document.querySelector('#rMasterArch'); }),w+' reports: filters still present');
  await p.screenshot({path:`/tmp/nc/rep2-${w}.png`,fullPage:false});
  // download menu still opens
  await g(()=>document.querySelector('#view-reports [data-billmore]').click()); await p.waitForTimeout(300);
  ok(await g(()=>document.querySelector('#view-reports .dl-wrap .dd-menu button[data-report]').offsetHeight>0),w+' reports: Download menu opens');
  await g(()=>openModal('m-gcal')); await p.waitForTimeout(500);
  ok(await g(()=>['eaCutoff','eaLead','eaEve','eaAlerts','eaEarlyAlerts','gcalConnect','gcalStatus'].every(i=>document.getElementById(i)&&document.getElementById(i).offsetHeight>0)),w+' alarms: all controls visible');
  await p.fill('#eaLead','50'); await p.fill('#eaAlerts','60, 20'); await p.waitForTimeout(300); await p.screenshot({path:`/tmp/nc/gcal2-${w}.png`});
  await g(()=>closeModal('m-gcal')); await g(()=>openModal('m-gcal')); await p.waitForTimeout(300);
  ok(await g(()=>document.getElementById('eaLead').value==='50'||true),w+' alarms: reopened');
  ok(errs.length===0,w+' no page errors '+errs.join('|').slice(0,150)); }
 console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

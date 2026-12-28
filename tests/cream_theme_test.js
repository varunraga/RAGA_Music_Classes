// Theme button cycles Light, Cream, Dark, Auto; Cream only recolours the light look and is remembered. node tests/cream_theme_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:393,height:780},deviceScaleFactor:2}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500); await p.evaluate(()=>[...modalStack].forEach(m=>closeModal(m)));
 const st=()=>p.evaluate(()=>({th:document.documentElement.dataset.theme,lt:document.documentElement.dataset.lt||'',pref:themePref,paper:getComputedStyle(document.body).getPropertyValue('--paper')||getComputedStyle(document.documentElement).getPropertyValue('--paper'),bg:getComputedStyle(document.body).backgroundColor,tip:document.getElementById('themeToggle').title}));
 const s0=await st(); ok(s0.th==='light' && s0.lt==='' && s0.pref==='light','starts on plain Light',s0);
 await p.evaluate(()=>document.getElementById('themeToggle').click()); const s1=await st(); ok(s1.pref==='cream' && s1.th==='light' && s1.lt==='cream' && s1.paper.trim()==='#FBF3E0','1st tap: Cream',s1);
 await p.screenshot({path:'/tmp/raga_cream_home.png'});
 await p.evaluate(()=>{ const b=document.querySelector('[data-view="studio"]'); b&&b.click(); }); await p.waitForTimeout(700); await p.screenshot({path:'/tmp/raga_cream_studio.png'});
 // remembered after reload
 await p.reload(); await p.waitForTimeout(2500); const s1b=await st(); ok(s1b.pref==='cream' && s1b.lt==='cream','Cream is remembered after reload',s1b);
 await p.evaluate(()=>document.getElementById('themeToggle').click()); const s2=await st(); ok(s2.pref==='dark' && s2.th==='dark' && s2.lt==='','2nd tap: Dark, no cream colours',s2);
 await p.evaluate(()=>document.getElementById('themeToggle').click()); const s3=await st(); ok(s3.pref==='auto' && s3.lt==='','3rd tap: Auto',s3);
 await p.evaluate(()=>document.getElementById('themeToggle').click()); const s4=await st(); ok(s4.pref==='light' && s4.lt==='' && s4.paper.trim()==='#F4F7FB','4th tap: back to plain Light (unchanged colours)',s4);
 // the phone's tool button mirrors the icon
 const icon=await p.evaluate(()=>{ document.getElementById('themeToggle').click(); return document.getElementById('mTheme').innerHTML.length>20; }); ok(icon,'phone theme button shows an icon in Cream');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

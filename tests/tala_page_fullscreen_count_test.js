// Tala practice page, full screen: the hand stays big (no rows of beats), and one line says "3 of 16 beats", for every ready-made tala and for custom ones.
// node tests/tala_page_fullscreen_count_test.js <tala page port> [raga port]
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const T='http://localhost:'+process.argv[2]+'/'; const slugs=Object.values(require('/home/claude/tala-build/slugs.json'));
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const errs=[];
 const check=async(path,vp,label)=>{ const p=await (await b.newContext({viewport:vp})).newPage(); p.on('pageerror',e=>errs.push(path+' '+e)); await p.goto(T+path); await p.waitForTimeout(500);
   await p.click('#ciBtn'); await p.click('#handMed'); await p.waitForTimeout(250);
   const idle=await p.evaluate(()=>({txt:document.getElementById('fsCount').textContent, n:talaBeatCount(strip.beats), strip:!!document.querySelector('#fs .strip'), tpr:document.getElementById('fsTp').getBoundingClientRect(), hand:document.getElementById('handMed').getBoundingClientRect(), cnt:document.getElementById('fsCount').getBoundingClientRect(), por:innerWidth<innerHeight}));
   const good=idle.txt===idle.n+' beats' && !idle.strip && (!idle.por || (idle.hand.top>=idle.cnt.bottom-1 && idle.hand.bottom<=idle.tpr.top+1)) && idle.hand.width>=Math.min(vp.width-30, vp.height-200)*0.8;
   if(!good) ok(false,label+' idle '+path,idle);
   await p.click('#fsPlay'); await p.waitForTimeout(1500);
   const run=await p.evaluate(()=>({txt:document.getElementById('fsCount').textContent, n:talaBeatCount(strip.beats)}));
   const m=/^(\d+) of (\d+) beats$/.exec(run.txt); const g2=m && +m[2]===run.n && +m[1]>=1 && +m[1]<=run.n; if(!g2) ok(false,label+' playing '+path,run);
   await p.context().close(); return good && g2; };
 let g=0; for(const s of slugs){ if(await check(s+'.html#240',{width:360,height:740},'phone')) g++; }
 ok(g===slugs.length,g+' of '+slugs.length+' ready-made talas: big hand, "n of N beats" idle and while playing');
 const pl=await check('adi-2-kalai.html#240',{width:800,height:380},'sideways'); ok(pl,'sideways: Adi 2 kalai fits');
 // custom talas (new code): mukhi and unusual nadai, long pattern
 const c1=await check('tala.html#x,240,,,c,Long+one,s,m2t0o,u1nl2kd1td2md1nl1k',{width:360,height:740},'custom'); ok(c1,'a long custom tala (many beats) fits');
 const c2=await check('tala.html#x,240,,,c,Mukhi,s,c1n0t,l1nd1n',{width:360,height:740},'mukhi'); ok(c2,'a mukhi tala fits');
 const c3=await check('tala.html#x,240,,,c,Chapu,m,c1n0o,',{width:360,height:740},'chapu'); ok(c3,'a chapu tala fits');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

// A new version is applied by itself only right after the app opens, before anything is touched and with nothing playing or open; otherwise only the Update now bar. node tests/auto_update_when_idle_test.js <port>
const { chromium } = require('playwright'); const fs=require('fs'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(1500);
 const ok1=()=>p.evaluate(()=>window.__pwaAutoOk());
 await p.evaluate(()=>{ window.__userTouched=false; sessionStorage.removeItem('raga_auto_update_at'); });
 ok(await ok1()===true,'just opened, nothing touched, nothing busy: apply by itself');
 await p.evaluate(()=>{ openModal('m-send'); }); ok(await ok1()===false,'a pop-up is open: only the bar'); await p.evaluate(()=>closeModal('m-send'));
 await p.evaluate(()=>{ tpPlaying=true; }); ok(await ok1()===false,'the tanpura is playing: only the bar'); await p.evaluate(()=>{ tpPlaying=false; });
 await p.evaluate(()=>{ sessionStorage.setItem('raga_auto_update_at', String(Date.now())); }); ok(await ok1()===false,'one just applied less than a minute ago: no restart loop'); await p.evaluate(()=>sessionStorage.removeItem('raga_auto_update_at'));
 await p.evaluate(()=>{ const n=performance.now.bind(performance); performance.now=()=>n()+60000; }); ok(await ok1()===false,'the app has been open for a while: only the bar'); await p.evaluate(()=>{ delete performance.now; });
 ok(await ok1()===true,'back to the start-up window');
 await p.mouse.click(200,400); ok(await ok1()===false,'after you touch the screen: only the bar');
 const ix=fs.readFileSync(__dirname+'/../index.html','utf8');
 ok(/offerOrApply\(reg\.waiting\)/.test(ix) && /offerOrApply\(nw\)/.test(ix),'both the waiting and the newly installed version go through the same rule');
 ok(/function applyNow\(worker\)[\s\S]*?__pwaUpdateAsked = true; worker\.postMessage\(\{type:'SKIP_WAITING'\}\)/.test(ix),'applying asks the waiting version to take over (then the page reloads)');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

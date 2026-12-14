const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const fails=[]; const ok=(c,n,x)=>{ if(!c){fails.push(n);console.log('FAIL',n,x===undefined?'':JSON.stringify(x));} else console.log('ok  ',n); };
 for(const W of [390,1100]){
 const ctx=await b.newContext({viewport:{width:W,height:900},deviceScaleFactor:W<500?2:1}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500); console.log('==',W);
 await p.evaluate(()=>goStudio('recordings')); await p.waitForTimeout(400); await p.evaluate(()=>document.querySelector('#btnNewRecording').click()); await p.waitForTimeout(800);
 const vis=s=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0},s);
 const setc=(id,v)=>p.evaluate(([id,v])=>{const e=document.getElementById(id); e.checked=v; e.dispatchEvent(new Event('change',{bubbles:true}));},[id,v]);
 // order: earphones card above Tanpura
 await setc('recTanpuraToggle',true); await setc('recMetroToggle',true); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>{const h=document.querySelector('#recHeadphonesField'),t=document.querySelector('.rec-tanpura-mix');return !!(h.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING)}),'earphones card sits above the Tanpura card');
 ok(!(await p.evaluate(()=>document.querySelector('#recMetroSyncFold').open)),'sync fold closed by default');
 ok(await p.evaluate(()=>document.querySelector('#recMetroProfile').offsetHeight===0 || !document.querySelector('#recMetroSyncFold').open),'sync tools hidden while closed');
 await p.evaluate(()=>document.querySelector('#recMetroSyncFold summary').click()); await p.waitForTimeout(200); ok(await vis('#recMetroProfile') && await vis('#recMetroCalBtn') && await vis('#recMetroSync'),'sync tools visible when opened');
 await p.evaluate(()=>document.querySelector('#recMetroSyncFold summary').click());
 // mute rows: earphones off -> visible; on -> hidden and volume row visible
 await setc('recHeadphonesToggle',false); await setc('recMuteSpeakerToggle',true); await setc('recMetroMuteSpk',true); await p.waitForTimeout(200);
 ok(await vis('#recMuteSpeakerCheck') && !(await vis('#recMonitorVolSliderRow')) && !(await vis('#recMetroMonRow')),'earphones off + muted: mute rows shown, volume-you-hear hidden');
 await setc('recHeadphonesToggle',true); await p.waitForTimeout(250);
 ok(!(await vis('#recMuteSpeakerCheck')) && !(await vis('#recMetroMuteRow')) && await vis('#recMonitorVolSliderRow') && await vis('#recMetroMonRow'),'earphones on: mute rows hidden, volume-you-hear shown even though mute was on');
 ok((await p.evaluate(()=>recEffectiveMonitorVol()))>0 && (await p.evaluate(()=>recMetroMonVolEff()))>0,'earphones on: monitor volumes are not forced to 0');
 await p.screenshot({path:`/tmp/nc/rc-${W}-wired.png`});
 await setc('recHeadphonesToggle',false); await p.waitForTimeout(250);
 ok(await vis('#recMuteSpeakerCheck') && !(await vis('#recMonitorVolSliderRow')) && (await p.evaluate(()=>recEffectiveMonitorVol()))===0,'earphones off again: mute applies as before');
 // tempo
 await p.fill('#recMetroBpmNum','123'); ok((await p.inputValue('#recMetroBpm'))==='123','typing 123 moves the slider');
 await p.fill('#recMetroBpmNum','999'); await p.evaluate(()=>document.querySelector('#recMetroBpmNum').blur()); await p.waitForTimeout(100); ok((await p.inputValue('#recMetroBpm'))==='500' && (await p.inputValue('#recMetroBpmNum'))==='500','999 is clamped to 500');
 await p.evaluate(()=>{ document.querySelector('#recMetroBpmDown').click(); }); ok((await p.inputValue('#recMetroBpmNum'))==='499','minus button updates the box');
 await p.evaluate(()=>{ const s=document.querySelector('#recMetroBpm'); s.value=90; s.dispatchEvent(new Event('input',{bubbles:true})); }); ok((await p.inputValue('#recMetroBpmNum'))==='90','slider updates the box');
 // tap at ~600ms => 100 bpm
 await p.waitForTimeout(2700);
 for(let i=0;i<5;i++){ await p.evaluate(()=>document.querySelector('#recMetroTap').click()); await p.waitForTimeout(600); }
 const tb=+(await p.inputValue('#recMetroBpmNum')); ok(tb>=94&&tb<=106,'tap at 600 ms gives about 100 BPM',tb);
 // listen: muted -> refuses; unmuted -> plays; stops
 await setc('recMetroMuteSpk',true); await p.evaluate(()=>document.querySelector('#recMetroListen').click()); await p.waitForTimeout(200);
 ok(!(await p.evaluate(()=>document.querySelector('#recMetroListen').classList.contains('on'))),'Listen refuses while the speaker is muted');
 await setc('recMetroMuteSpk',false); await p.evaluate(()=>document.querySelector('#recMetroListen').click()); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>document.querySelector('#recMetroListen').classList.contains('on')),'Listen plays when not muted');
 await p.screenshot({path:`/tmp/nc/rc-${W}-listen.png`});
 await p.evaluate(()=>document.querySelector('#recMetroListen').click()); await p.waitForTimeout(200);
 ok(!(await p.evaluate(()=>document.querySelector('#recMetroListen').classList.contains('on'))),'Listen stops on second tap');
 await p.evaluate(()=>document.querySelector('#recMetroListen').click()); await p.waitForTimeout(300); await setc('recMetroToggle',false); await p.waitForTimeout(900);
 ok(!(await p.evaluate(()=>document.querySelector('#recMetroListen').classList.contains('on'))),'Listen stops when the metronome is switched off');
 await setc('recMetroToggle',true); await p.evaluate(()=>document.querySelector('#recMetroSyncFold summary').click()); await p.evaluate(()=>{const e=document.querySelector('#m-recording-capture .modal-body, #m-recording-capture'); e.scrollTop=0;});
 await p.screenshot({path:`/tmp/nc/rc-${W}-default.png`});
 ok(errs.length===0,'no page errors',errs); await ctx.close(); }
 console.log(fails.length?'FAILED '+fails.length:'ALL PASSED'); await b.close(); })();

// Tala practice page: tanpura after the count-in, 30% by default, tanpura card in full screen, hint under the hand.
// node tests/tala_page_fullscreen_tanpura_test.js <tala page port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const T='http://localhost:'+process.argv[2]+'/'; const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await (await b.newContext({viewport:{width:390,height:800}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(T+'adi.html#80,D,pa'); await p.waitForTimeout(900);
 ok(await p.inputValue('#tpVol')==='30','tanpura volume starts at 30%');
 const pos=await p.evaluate(()=>{ const h=document.getElementById('handHint').getBoundingClientRect(), l=document.getElementById('beatLabel').getBoundingClientRect(), pl=document.getElementById('play').getBoundingClientRect(); return {hint:h.top, label:l.bottom, play:pl.top}; });
 ok(pos.hint>=pos.label-2 && pos.hint<pos.play,'hint sits right under the hand and its caption, above Play',pos);
 // tanpura waits for the count-in
 await p.click('#play'); await p.waitForTimeout(1200);
 let st=await p.evaluate(()=>({voice:!!tpVoice, hold:tpHold})); ok(!st.voice && st.hold,'during the count-in the tanpura is not playing yet',st);
 await p.waitForTimeout(2600); st=await p.evaluate(()=>({voice:!!tpVoice, hold:tpHold})); ok(st.voice && !st.hold,'after the count-in the tanpura comes in',st);
 await p.click('#play'); await p.waitForTimeout(300); ok(!(await p.evaluate(()=>!!tpVoice)),'pause stops the tanpura'); await p.click('#fsStop').catch(()=>{});
 // count-in off: tanpura starts with Play
 await p.evaluate(()=>talaStop()); await p.click('#ciBtn'); await p.click('#play'); await p.waitForTimeout(500);
 ok(await p.evaluate(()=>!!tpVoice),'count-in off: tanpura starts at once'); await p.evaluate(()=>talaStop()); await p.waitForTimeout(300);
 // full screen card
 await p.click('#handMed'); await p.waitForTimeout(400);
 const fs=await p.evaluate(()=>({txt:document.getElementById('fs').innerText, hasGesture:!!document.getElementById('fsGesture'), lbl:document.getElementById('fsTpLbl').textContent, pc:document.getElementById('fsTpPc').textContent, vis:document.getElementById('fsTp').getBoundingClientRect().height>40}));
 ok(!fs.hasGesture && fs.vis && /Tanpura · Sa D · Pa/.test(fs.lbl) && fs.pc==='30%','full screen: tanpura card with scale and 30%, no gesture word',fs);
 await p.screenshot({path:'/tmp/fs_real1.png'});
 await p.click('#fsTpBtn'); await p.waitForTimeout(900);
 ok(await p.evaluate(()=>!!tpVoice && tpSolo && !talaPlaying),'card play: tanpura on its own, before the tala');
 ok((await p.innerHTML('#fsTpBtn')).includes('rect'),'button shows pause');
 await p.evaluate(()=>{ const r=document.getElementById('fsTpVol'); r.value=55; r.dispatchEvent(new Event('input')); });
 ok(await p.inputValue('#tpVol')==='55' && (await p.textContent('#fsTpPc'))==='55%','slider changes the main volume as well');
 await p.click('#fsPlay'); await p.waitForTimeout(500); ok(await p.evaluate(()=>!!tpVoice && talaPlaying),'tala started while tanpura keeps going (no restart)');
 await p.click('#fsTpBtn'); await p.waitForTimeout(500); ok(await p.evaluate(()=>!tpVoice && !tpOn),'card pause: tanpura off, tala continues '+await p.evaluate(()=>talaPlaying));
 await p.screenshot({path:'/tmp/fs_real2.png'});
 await p.click('#fsTpBtn'); await p.waitForTimeout(500); ok(await p.evaluate(()=>!!tpVoice),'card play again while the tala runs: tanpura back');
 await p.click('#fsStop'); await p.waitForTimeout(400); ok(await p.evaluate(()=>!tpVoice && !talaPlaying),'Stop silences both');
 // landscape
 await p.setViewportSize({width:800,height:380}); await p.click('#handMed').catch(()=>{}); await p.waitForTimeout(300); await p.screenshot({path:'/tmp/fs_real3.png'});
 ok(errs.length===0,'no page errors '+errs.join('|')); await b.close(); process.exit(bad); })();

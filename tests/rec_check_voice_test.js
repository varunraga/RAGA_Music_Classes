// "Check my voice and mix" plays the real mix after 5 s of singing; a plain take (no tanpura/metronome) still saves as before. node tests/rec_check_voice_test.js <port> <voice.wav>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const [port,wav]=[process.argv[2],process.argv[3]];
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+wav,'--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:900},permissions:['microphone']}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ goStudio('recordings'); }); await p.waitForTimeout(400); await p.evaluate(()=>openRecordingCapture()); await p.waitForTimeout(500);
 await p.evaluate(()=>{ $('#recTanpuraToggle').checked=true; $('#recTanpuraToggle').dispatchEvent(new Event('change')); $('#recMetroToggle').checked=true; $('#recMetroToggle').dispatchEvent(new Event('change')); });
 ok(await p.evaluate(()=>[...document.querySelectorAll('.rc-mixprev-btn')].every(b=>/Check my voice and mix/.test(b.textContent))),'button says Check my voice and mix');
 await p.evaluate(()=>document.querySelector('#recTpMixPrevRow .rc-mixprev-btn').click()); await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>/Sing or speak now|Starting/.test(document.querySelector('#recTpMixPrevRow .rc-note').textContent)),'asks you to sing for 5 seconds');
 await p.waitForFunction(()=>/Playing the finished mix/.test(document.querySelector('#recTpMixPrevRow .rc-note').textContent),null,{timeout:30000});
 ok(true,'the real mix is rendered and played');
 await p.evaluate(()=>document.querySelector('#recTpMixPrevRow .rc-mixprev-btn').click()); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!rsChk && /Check my voice and mix/.test(document.querySelector('#recTpMixPrevRow .rc-mixprev-btn').textContent)),'tapping again stops it');
 // plain take
 await p.evaluate(()=>{ $('#recTanpuraToggle').checked=false; $('#recTanpuraToggle').dispatchEvent(new Event('change')); $('#recMetroToggle').checked=false; $('#recMetroToggle').dispatchEvent(new Event('change')); });
 await p.click('#recMicBtn'); await p.waitForTimeout(4000); await p.click('#recStopBtn');
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('#recPreviewAudio')).display!=='none' && recBlob,null,{timeout:60000});
 ok(await p.evaluate(()=>!rsState && getComputedStyle(document.querySelector('#recStudioPanel')).display==='none' && /mpeg|mp3/i.test(recBlob.type)),'plain take: no studio panel, saved as MP3 like before');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

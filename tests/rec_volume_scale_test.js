// Recording volumes now mean "dB under my voice": the scale, old settings, and "Hear it like the recording". Run: node tests/rec_volume_scale_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+(process.argv[2]||8811)+'/index.html'); await p.waitForTimeout(2500); const w=ms=>p.waitForTimeout(ms);
 await p.evaluate(()=>{ localStorage.setItem('raga.recMix', JSON.stringify({recTanpuraVol:'18',recMetroVol:'60',recMonitorVol:'8',recMetroBpm:'80',recTpScale:'C'})); }); await p.reload(); await w(2500);
 await p.evaluate(()=>openRecordingCapture()); await w(400);
 const m=await p.evaluate(()=>({tp:$('#recTanpuraVol').value, mt:$('#recMetroVol').value, saved:JSON.parse(localStorage.getItem('raga.recMix')).v}));
 ok(m.tp==='70' && m.mt==='75' && m.saved===3,'old volumes become the new defaults (-22 dB / -16 dB under the voice)');
 const sc=await p.evaluate(()=>({t0:rsTpDb(0),t70:rsTpDb(70),t100:rsTpDb(100),m75:rsMtDb(75),txt:rsDbText(rsTpDb(70)),lab:$('#recTpDbVal').textContent}));
 ok(sc.t0===-Infinity && Math.round(sc.t70)===-22 && Math.round(sc.t100)===-10 && Math.round(sc.m75)===-16,'scale: 0 off, 70 = -22 dB, 100 = -10 dB, ticks 75 = -16 dB');
 ok(sc.lab==='-22 dB','the slider shows its dB value');
 // hear-it-like-the-recording: earphone level follows the setting, and can be switched off
 const mir=await p.evaluate(()=>{ const o={}; $('#recMonMirror').checked=true; for(const v of [40,70,100]){ $('#recTanpuraVol').value=v; o['on'+v]=recMirror(-22, recTpDb()); } $('#recMonMirror').checked=false; o.off=recMirror(-22, rsTpDb(40)); $('#recMonMirror').checked=true; $('#recTanpuraVol').value=0; o.zero=recMirror(-22, recTpDb()); return o; });
 ok(mir.on40<mir.on70 && mir.on70<mir.on100 && Math.abs(mir.on70-1)<0.01,'what you hear follows the setting (quieter below -22 dB, louder above)');
 ok(mir.off===1,'switched off: what you hear stays as set by Volume you hear'); ok(mir.zero<0.1,'setting 0 (off) makes it nearly silent in your ears too');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200)); console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); process.exit(bad); })();

// Phone held sideways: the viewer fills the screen with a one-row header
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const b64 = require('fs').readFileSync('/tmp/nc/viewer-test.pdf').toString('base64');
 const p=await (await b.newContext({viewport:{width:800,height:360}, deviceScaleFactor:2.75, hasTouch:true, isMobile:true})).newPage(); await p.addInitScript(()=>{ try{ localStorage.setItem('raga.fileViewerFit','1'); }catch(e){} }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(async(b64)=>{ const bin=atob(b64), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); const url=URL.createObjectURL(new Blob([u],{type:'application/pdf'})); document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)); openFileViewer({title:'Sri Raja Mathangi', url, mime:'application/pdf', filename:'x.pdf'}); }, b64);
 await p.waitForFunction(()=>document.querySelectorAll('#fileViewerPdfPages canvas').length>=3,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(800);
 const m = await p.evaluate(()=>{ const q=s=>document.querySelector(s).getBoundingClientRect(); const mo=q('#m-file-viewer .modal'), bd=q('#fileViewerBody'), t=q('#fileViewerTitle'), z=q('#fileViewerZoomBar'), f=q('#m-file-viewer .modal-foot'); const mm=document.querySelector('#m-file-viewer .modal');
   return {modal:[Math.round(mo.left),Math.round(mo.top),Math.round(mo.width),Math.round(mo.height)], bodyH:Math.round(bd.height), bodyTop:Math.round(bd.top), titleTop:Math.round(t.top), barTop:Math.round(z.top), footTop:Math.round(f.top), footRight:Math.round(f.right), scrolls: mm.scrollHeight>mm.clientHeight+2, dlVisible: document.querySelector('#fileViewerDownloadBtn').getBoundingClientRect().bottom<=innerHeight, full:getComputedStyle(document.querySelector('#fileViewerFullBtn')).display}; });
 console.log(JSON.stringify(m)); await p.screenshot({path:'/tmp/nc/fv-landscape.png'});
 ok(m.modal[0]===0 && m.modal[1]===0 && m.modal[2]===800 && m.modal[3]===360,'fills the whole screen');
 ok(m.bodyH>260 && m.bodyTop<80,'reading area is tall ('+m.bodyH+' of 360) and starts near the top');
 ok(Math.abs(m.titleTop-m.barTop)<20 && Math.abs(m.footTop-m.barTop)<20 && m.footRight<=800,'title, zoom controls and buttons share one row');
 ok(!m.scrolls && m.dlVisible && m.full==='none','nothing scrolls off; Download visible; Full screen button not needed');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200));
 console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

// Desktop: wider PDF viewer with a Full screen button; phone unchanged
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch();
 // make a small 3-page text PDF to view
 const mk=await (await b.newContext()).newPage();
 await mk.setContent('<html><body style="font-family:monospace;font-size:14px">'+[1,2,3].map(n=>'<div style="page-break-after:always"><h3>Pallavi '+n+'</h3><pre>'+Array.from({length:14},(_,i)=>'P  ;  P  ;     M  G     S  ;     |  P  M    G  S    S  N   S  ;  line '+(i+1)).join('\n')+'</pre></div>').join('')+'</body></html>');
 const pdf = await mk.pdf({format:'A4'}); require('fs').writeFileSync('/tmp/nc/viewer-test.pdf', pdf);
 for(const [name,vp] of [['desktop',{width:1360,height:717}],['phone',{width:390,height:844}]]){
  const p=await (await b.newContext({viewport:vp})).newPage(); await p.addInitScript(()=>{ try{ localStorage.setItem('raga.fileViewerFit','1'); }catch(e){} }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
  const b64 = require('fs').readFileSync('/tmp/nc/viewer-test.pdf').toString('base64');
  const info = async()=>p.evaluate(()=>{ const m=document.querySelector('#m-file-viewer .modal'), bd=document.querySelector('#fileViewerBody'), cv=document.querySelector('#fileViewerPdfPages canvas'); const r=m.getBoundingClientRect();
    return {modalW:Math.round(r.width), modalH:Math.round(r.height), top:Math.round(r.top), bottom:Math.round(r.bottom), bodyH:bd.clientHeight, canvasW: cv?Math.round(cv.getBoundingClientRect().width):0, pages:document.querySelectorAll('#fileViewerPdfPages canvas').length, fullVisible: getComputedStyle(document.querySelector('#fileViewerFullBtn')).display!=='none', footVisible: document.querySelector('#fileViewerDownloadBtn').getBoundingClientRect().bottom<=innerHeight+1, scrolls: m.scrollHeight>m.clientHeight+2}; });
  await p.evaluate(async(b64)=>{ const bin=atob(b64), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); const url=URL.createObjectURL(new Blob([u],{type:'application/pdf'})); document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)); openFileViewer({title:'Sri Raja Mathangi', url, mime:'application/pdf', filename:'x.pdf'}); }, b64);
  await p.waitForFunction(()=>document.querySelectorAll('#fileViewerPdfPages canvas').length>=3,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(800);
  const a = await info(); console.log(name,'normal',JSON.stringify(a)); await p.screenshot({path:'/tmp/nc/fv-'+name+'.png'});
  if(name==='desktop'){
    ok(a.modalW>1000 && a.pages===3 && a.fullVisible && a.footVisible && !a.scrolls,'desktop: wide viewer, 3 pages, Full screen button, footer in view, no page scroll ('+JSON.stringify(a)+')');
    await p.click('#fileViewerFullBtn'); await p.waitForTimeout(1500);
    const f = await info(); console.log('full',JSON.stringify(f)); await p.screenshot({path:'/tmp/nc/fv-desktop-full.png'});
    ok(f.modalW===1360 && f.modalH===717 && f.footVisible && f.canvasW>a.canvasW && f.pages===3,'full screen: fills the window, footer in view, pages drawn larger');
    ok(/Exit full screen/.test(await p.textContent('#fileViewerFullBtn')),'button reads Exit full screen');
    await p.click('#fileViewerFullBtn'); await p.waitForTimeout(1500);
    const g = await info(); ok(g.modalW===a.modalW && g.canvasW===a.canvasW,'Exit returns to the wide viewer');
    await p.evaluate(()=>closeModal('m-file-viewer')); await p.evaluate(async()=>{}); 
  } else {
    ok(!a.fullVisible && a.modalW<=390,'phone: no Full screen button, same layout ('+JSON.stringify(a)+')');
  }
  ok(errs.length===0,name+': no page errors '+errs.join('|').slice(0,200));
 }
 console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

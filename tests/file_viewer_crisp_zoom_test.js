// Viewer: pages drawn 1:1 on screen (crisp), finer zoom steps near 100%, drag to pan on PC
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const b64 = require('fs').readFileSync('/tmp/nc/viewer-test.pdf').toString('base64');
 for(const [name,vp,dsf] of [['desktop 1x',{width:1360,height:717},1],['desktop 2x',{width:1360,height:717},2],['phone 3x',{width:390,height:844},3]]){
  const p=await (await b.newContext({viewport:vp, deviceScaleFactor:dsf, hasTouch:name.startsWith('phone'), isMobile:name.startsWith('phone')})).newPage(); await p.addInitScript(()=>{ try{ localStorage.setItem('raga.fileViewerFit','1'); }catch(e){} }); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(async(b64)=>{ const bin=atob(b64), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); const url=URL.createObjectURL(new Blob([u],{type:'application/pdf'})); document.querySelectorAll('.modal-backdrop.open').forEach(m=>closeModal(m.id)); openFileViewer({title:'T', url, mime:'application/pdf', filename:'x.pdf'}); }, b64);
  await p.waitForFunction(()=>document.querySelectorAll('#fileViewerPdfPages canvas').length>=3,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(800);
  const ratio = async()=>p.evaluate(()=>{ const c=document.querySelector('#fileViewerPdfPages canvas'); return +(c.width/c.getBoundingClientRect().width).toFixed(2); });
  const r0 = await ratio(); console.log(name,'pixels per screen pixel (canvas px / CSS px):',r0, 'devicePixelRatio', dsf);
  if(name.startsWith('desktop')) ok(Math.abs(r0-dsf)<0.06,name+': drawn 1:1 with the screen (no shrinking)'); else ok(r0>=dsf-0.06,name+': phone keeps at least its own density');
  if(name==='desktop 1x'){
    const lab=()=>p.textContent('#fileViewerZoomLabel');
    const z=[]; for(let i=0;i<3;i++){ await p.click('#fileViewerZoomInBtn'); await p.waitForTimeout(900); z.push(await lab()); }
    ok(z.join()==='110%,120%,135%','zoom in steps: '+z.join());
    await p.click('#fileViewerZoomOutBtn'); await p.waitForTimeout(900); ok(await lab()==='120%','zoom out goes back one step');
    // drag to pan
    const before = await p.evaluate(()=>{ const bd=document.querySelector('#fileViewerBody'); return {l:bd.scrollLeft, over:bd.scrollWidth>bd.clientWidth}; });
    const box = await p.locator('#fileViewerBody').boundingBox();
    await p.mouse.move(box.x+600, box.y+200); await p.mouse.down(); await p.mouse.move(box.x+400, box.y+160, {steps:6}); await p.mouse.up();
    const after = await p.evaluate(()=>document.querySelector('#fileViewerBody').scrollLeft);
    ok(before.over && after>before.l+100,'drag moves the page sideways (scrollLeft '+before.l+' to '+after+')');
    await p.screenshot({path:'/tmp/nc/fv-crisp.png'});
  }
  ok(errs.length===0,name+': no page errors '+errs.join('|').slice(0,200));
  await p.context().close();
 }
 console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

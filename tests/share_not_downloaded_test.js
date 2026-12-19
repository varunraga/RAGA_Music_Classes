// Sharing a material must not mark it as downloaded; a real download still does. Run: node tests/share_not_downloaded_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2]; const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
const r=await p.evaluate(async()=>{
  const it={key:'test-share-1', kind:'not', on:true, off:false, group:'class', obj:{id:'x',title:'Test material'}};
  const f=new File(['hello'],'Test material.pdf',{type:'application/pdf'});
  smItems=[it]; smBlobs=new Map([[it.key, Promise.resolve(f)]]); smSkip=new Set(); smBatch=0; smSheetDone=true;
  let shared=0; navigator.canShare=()=>true; navigator.share=async d=>{ shared+=d.files.length; };
  localStorage.removeItem('raga.dlRecord');
  try{ await smRunShare(); }catch(e){ return {err:String(e)}; }
  const afterShare=JSON.parse(localStorage.getItem('raga.dlRecord')||'{}');
  const state=smState(it);
  smRecAdd([{it, f, name:f.name}]);   // what a real download records
  return {shared, afterShareKeys:Object.keys(afterShare), stateAfterShare:state, stateAfterDownload:smState(it)};
});
ok(!r.err,'test ran',r); ok(r.shared===1,'the share sheet received the file',r);
ok(r.afterShareKeys.length===0,'sharing writes nothing to the downloaded list',r);
ok(r.stateAfterShare==='new','a shared file is still "new" (no Downloaded tag, ticked as normal)',r);
ok(r.stateAfterDownload==='dl','a real download is still recorded as downloaded',r);
ok(errs.length===0,'no page errors',errs); await b.close(); process.exit(bad); })();

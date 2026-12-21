// The "Downloaded on this device" note shows at once for files already in the saved folder, even ones never ticked in this send. node tests/send_downloaded_note_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 const r=await p.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(); for await (const [n] of root.entries()) await root.removeEntry(n,{recursive:true});
  const put=async(path,txt)=>{ const parts=path.split('/'); let d=root; for(let i=0;i<parts.length-1;i++) d=await d.getDirectoryHandle(parts[i],{create:true}); const w=await (await d.getFileHandle(parts[parts.length-1],{create:true})).createWritable(); await w.write(txt); await w.close(); };
  const rec={id:'r1',title:'Raga Alapana 1',albumId:null}, rec2={id:'r2',title:'Never saved',albumId:null}, not={id:'n1',title:'Varnam Sheet',hasPdf:true,driveFileId:'x'}, not2={id:'n2',title:'Other Sheet',hasPdf:true,pdfName:'Other Sheet.pdf'};
  await put(recDlName(rec,'m4a'),'abc'); await put('Varnam Sheet.pdf','pdf'); await put('Other Sheet.pdf','pdf');
  smDir=root; smDirPerm=true; smDirLoaded=true;
  smItems=[{key:'r:r1',kind:'rec',group:'class',obj:rec,on:false},{key:'r:r2',kind:'rec',group:'class',obj:rec2,on:false},{key:'n:n1',kind:'not',obj:not,on:false},{key:'n:n2',kind:'not',obj:not2,on:false}];
  smSizes=new Map(); smNames=new Map(); smFolderInfo=new Map();
  const before=smItems.map(smState); try{ await smFolderScan(true); }catch(e){ window.__scanErr=String(e); }
  return {before, after:smItems.map(smState), tags:smItems.map(it=>/Downloaded on this device/.test(smTagHTML(it))), names:[...smNames.entries()], err:window.__scanErr||''}; });
 console.log(JSON.stringify(r));
 ok(r.after[0]==='dl' && r.tags[0],'a recording already in the folder shows the note without being ticked (any file type)');
 ok(r.after[1]==='new' && !r.tags[1],'a recording that is not in the folder shows no note');
 ok(r.after[2]==='dl' && r.tags[2],'a notation with no stored file name shows the note');
 ok(r.after[3]==='dl' && r.tags[3],'a notation with a stored file name shows the note');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

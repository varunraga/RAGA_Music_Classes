// Recording downloads: album description goes into the file name and the file is saved in a subfolder named after the album.
const { chromium } = require('playwright'); let bad=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)bad=1;};
(async()=>{ const b=await chromium.launch(); const p=await (await b.newContext({viewport:{width:390,height:900}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{ window.showDirectoryPicker = async()=>{}; });
 await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(2500);
 const r = await p.evaluate(async()=>{
   // fake in-memory folder
   const mk = ()=>({kind:'dir', dirs:{}, files:{}, name:'root',
     async getDirectoryHandle(n,o){ if(!this.dirs[n]){ if(!o||!o.create) throw new Error('nf'); this.dirs[n]=mk(); this.dirs[n].name=n; } return this.dirs[n]; },
     async getFileHandle(n,o){ if(!this.files[n]){ if(!o||!o.create) throw new Error('nf'); this.files[n]={size:0}; } const f=this.files[n], me=this;
       return {async createWritable(){ return {async write(bl){ f.size = bl.size; }, async close(){}}; }, async getFile(){ return {size:f.size, lastModified:1}; }}; } });
   smDir = mk(); smDirPerm = true; dlfBootP = Promise.resolve(); dlfAsked = true;
   S.recordingAlbums = [{id:'a1', name:'Sarali', description:'with gamaka'},{id:'a2', name:'Sarali', description:'without gamaka'},{id:'a3', name:'Plain', description:''}];
   const mkr = (id,alb)=>({id, title:'Vatapi', albumId:alb});
   const rs = [mkr('r1','a1'), mkr('r2','a2'), mkr('r3','a3'), mkr('r4','')];
   const out = {names: rs.map(x=>recDlName(x,'mp3')), subs: rs.map(recSubdir), tagLong: ''};
   S.recordingAlbums.push({id:'a4', name:'Long', description:'This is a very long description of the album that goes on and on'});
   out.tagLong = recAlbumTag({albumId:'a4'}); out.subLong = recSubdir({albumId:'a4'});
   S.recordingAlbums.push({id:'a5', name:'Odd', description:'a/b:c*d?'}); out.odd = recDlName({title:'X',albumId:'a5'},'mp3');
   // saveMaterial into folder
   const blob = new Blob(['abc']);
   await saveMaterial(blob, recDlName(rs[0],'mp3'), recSubdir(rs[0]));
   await saveMaterial(blob, recDlName(rs[1],'mp3'), recSubdir(rs[1]));
   await saveMaterial(blob, recDlName(rs[3],'mp3'), recSubdir(rs[3]));
   out.tree = {root:Object.keys(smDir.files), dirs:Object.fromEntries(Object.entries(smDir.dirs).map(([k,v])=>[k,Object.keys(v.files)]))};
   // send-materials write path
   const files = [new File(['abcd'], recDlName(rs[0],'mp3')), new File(['abcd'], recDlName(rs[0],'mp3')), new File(['x'], 'Notation.pdf')];
   const pairs = [{it:{kind:'rec', obj:rs[0], key:'r:r1'}, f:files[0]},{it:{kind:'rec', obj:rs[0], key:'r:r1b'}, f:files[1]},{it:{kind:'not', obj:{}, key:'n:1'}, f:files[2]}];
   const res = await smWriteToFolder(files, pairs); out.saved = res.saved.map(x=>x.name); out.failed = res.failed;
   const h = await smHandleAt('Sarali - with gamaka/Vatapi - with gamaka.mp3', false); out.found = (await h.getFile()).size;
   // library (Select many) downloads: permission lapsed -> sheet; then files land in the folder
   smDirPerm = false; const askP = {n:0}; smDir.queryPermission = async()=>'prompt'; smDir.requestPermission = async()=>{ askP.n++; return 'granted'; };
   const lf = [{name:'Vatapi - with gamaka.mp3', blob:new Blob(['12345']), sub:'Sarali - with gamaka'},{name:'Other.mp3', blob:new Blob(['1']), sub:''}];
   const pr = libSaveFiles(lf,'Recordings'); await new Promise(r=>setTimeout(r,300));
   out.sheetShown = !!document.querySelector('#dlfSheet'); if(out.sheetShown) document.querySelector('#dlfGo').click();
   out.how = await pr; out.asked = askP.n; out.libFiles = Object.keys(smDir.files);
   out.msg = libSavedMsg(out.how, 2, 'recording', '');
   return out; });
 console.log(JSON.stringify({sheetShown:r.sheetShown,asked:r.asked,how:r.how,libFiles:r.libFiles}));
 ok(r.names[0]==='Vatapi - with gamaka.mp3' && r.names[1]==='Vatapi - without gamaka.mp3','file names carry the album description');
 ok(r.names[2]==='Vatapi.mp3' && r.names[3]==='Vatapi.mp3' && r.subs[2]==='' && r.subs[3]==='','no description or no album: plain name, no subfolder');
 ok(r.subs[0]==='Sarali - with gamaka' && r.subs[1]==='Sarali - without gamaka','subfolders separate albums with the same name');
 ok(r.tagLong.length<=40 && r.tagLong.length>20,'long description trimmed: '+r.tagLong);
 ok(!/[\\/:*?"<>|]/.test(r.odd),'unsafe characters removed: '+r.odd);
 ok(JSON.stringify(r.tree.dirs)==='{"Sarali - with gamaka":["Vatapi - with gamaka.mp3"],"Sarali - without gamaka":["Vatapi - without gamaka.mp3"]}' && r.tree.root.join()==='Vatapi.mp3','saveMaterial: subfolders created, plain file at top level');
 ok(r.saved.length===3 && r.failed.length===0 && r.saved[0]==='Sarali - with gamaka/Vatapi - with gamaka.mp3' && r.saved[1]==='Sarali - with gamaka/Vatapi - with gamaka - 2.mp3' && r.saved[2]==='Notation.pdf','send materials: paths, duplicate numbering inside a subfolder, notation at top');
 ok(r.asked===1 && r.how==='folder' && r.libFiles.includes('Other.mp3'),'library download: asks the browser for permission once, then saves to the folder instead of the browser Downloads');
 ok(/^Saved 2 recordings to /.test(r.msg),'message: '+r.msg);
 ok(r.found===4,'file can be found again by its path');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,150));
 console.log(bad?'SOME FAILED':'ALL PASSED'); await b.close(); })();

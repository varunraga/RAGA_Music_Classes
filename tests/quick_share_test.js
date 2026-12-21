// Now-card Pa/Ma/Sa switch, "where to save" prompt for Notation/Recordings downloads, and Quick share. node tests/quick_share_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const ctx=await b.newContext({viewport:{width:390,height:800},acceptDownloads:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 // ---- 1. Now card Pa / Ma / Sa
 await p.evaluate(()=>{
  const st={id:'tS',name:'Test student',type:'personal',active:true,createdAt:Date.now()}; S.students.push(st);
  const n=new Date(), d=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0'), t=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
  S.classes.push({cid:'tC',date:d,time:t,kind:'personal',studentIds:['tS'],att:{tS:'Scheduled'},topic:'T',durationMin:60,mode:'Online'}); renderAll(); renderJoinCard(); });
 await p.waitForTimeout(500);
 const has=await p.evaluate(()=>[...document.querySelectorAll('#joinCard .card-str button')].map(x=>x.textContent));
 ok(has.join()==='Pa,Ma,Sa','Now card shows Pa / Ma / Sa switch',has);
 await p.evaluate(()=>document.querySelector('#joinCard').scrollIntoView()); await p.screenshot({path:'/tmp/mx/nowcard_str.png'});
 await p.click('#joinCard [data-cardstr="tC|ma"]'); await p.waitForTimeout(200);
 ok(await p.evaluate(()=>cardScaleMap.tC.tuning==='ma' && document.querySelector('#joinCard [data-cardstr="tC|ma"]').classList.contains('on') && /\|ma$/.test(document.querySelector('#joinCard [data-tpshruti]').dataset.tpshruti)),'tapping Ma selects it and the Tanpura button now plays Ma');
 await p.click('#joinCard [data-cardstr="tC|sa"]'); await p.waitForTimeout(200);
 await p.click('#joinCard [data-tpshruti]'); await p.waitForTimeout(1200);
 const sa=await p.evaluate(()=>({playing:tpPlaying, tun:$('#tpTuning').value, studio:tpShouldUseStudio()}));
 ok(sa.playing && sa.tun==='sa' && sa.studio===false,'Sa plays with the synthesized tanpura (Studio is only for Pa and Ma)',sa);
 await p.click('#joinCard [data-cardstr="tC|pa"]'); await p.waitForTimeout(800);
 const pa=await p.evaluate(()=>({playing:tpPlaying, tun:$('#tpTuning').value, key:cardScaleMap.tC.tuning}));
 ok(pa.playing && pa.tun==='pa','switching to Pa while it plays restarts it on Pa',pa);
 await p.evaluate(()=>{ if(tpPlaying) tpStop(); });
 // ---- 2. where-to-save prompt
 await p.evaluate(()=>{ window.__w=[]; smDirLoaded=true; dlfBootP=Promise.resolve(); smDir={name:'Materials',queryPermission:async()=>'granted',requestPermission:async()=>'granted',getFileHandle:async(n)=>({createWritable:async()=>({write:async()=>{ window.__w.push(n); },close:async()=>{}})}),getDirectoryHandle:async()=>smDir}; smDirPerm=true; });
 let r=p.evaluate(()=>saveMaterial(new Blob(['x']),'a.pdf')); await p.waitForSelector('#dlfWhere');
 await p.screenshot({path:'/tmp/mx/dlfwhere.png'});
 const txt=await p.evaluate(()=>document.querySelector('#dlfWhere').textContent);
 ok(/Where should this be saved/.test(txt)&&/Materials/.test(txt)&&/Regular Downloads/.test(txt)&&/Cancel/.test(txt),'a download from Notation / Recordings asks: folder, regular Downloads or Cancel',txt);
 const dl=p.waitForEvent('download'); await p.click('#dlfWRegular'); const d1=await dl; ok(d1.suggestedFilename()==='a.pdf','"Regular Downloads" downloads normally'); await r;
 r=p.evaluate(()=>saveMaterial(new Blob(['x']),'b.pdf')); await p.waitForSelector('#dlfWhere'); await p.click('#dlfWCancel'); const rv=await r;
 ok(rv===null && await p.evaluate(()=>window.__w.length===0),'Cancel saves nothing');
 r=p.evaluate(()=>saveMaterial(new Blob(['x']),'c.pdf')); await p.waitForSelector('#dlfWhere'); await p.click('#dlfWFolder'); await r;
 ok(await p.evaluate(()=>window.__w.join()==='c.pdf'),'the folder button writes to the saved folder');
 await p.evaluate(()=>{ smDir=null; smDirPerm=false; dlfAsked=true; });
 const dl2=p.waitForEvent('download'); await p.evaluate(()=>{ saveMaterial(new Blob(['x']),'d.pdf'); }); const d2=await dl2;
 ok(d2.suggestedFilename()==='d.pdf' && !(await p.$('#dlfWhere')),'with no folder saved, downloads go straight to regular Downloads (no extra question)');
 // ---- 3. Quick share
 ok(await p.evaluate(()=>{ const d=new Date(2026,11,21,19,0); return new Date(qsExpiryOf(d.getTime())).toDateString(); })==='Thu Dec 24 2026','a clip recorded on Monday is removed at midnight into Thursday (two full days, recording day not counted)');
 await p.evaluate(()=>{ goStudio('recordings'); }); await p.waitForTimeout(400);
 await p.screenshot({path:'/tmp/mx/qs_studio.png'});
 await p.click('#btnQuickShare'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>$('#m-quick-share').classList.contains('open')),'Studio has a Quick share button that opens the pop-up');
 await p.screenshot({path:'/tmp/mx/qs_empty.png'});
 await p.click('#qsRecordBtn'); await p.waitForTimeout(400);
 const lab=await p.evaluate(()=>({t:$('#recCapTitle').textContent,k:$('#recKeepLbl').textContent,q:recQuickMode,open:$('#m-recording-capture').classList.contains('open')}));
 ok(lab.open&&lab.q&&/Quick share/.test(lab.t)&&/Save quick/.test(lab.k),'Record new opens the same recording sheet, in quick mode',lab);
 await p.evaluate(()=>{ recBlob=new Blob([new Uint8Array(2000)],{type:'audio/webm'}); recDurationSec=12; $('#recReadyBlock').style.display='none'; $('#recReviewBlock').style.display=''; });
 await p.screenshot({path:'/tmp/mx/qs_capture.png'});
 await p.fill('#recTitleInput','Sangathi test'); await p.click('#recKeepBtn'); await p.waitForTimeout(900);
 const sv=await p.evaluate(async()=>({n:S.quickShares.length,q:S.quickShares[0],recs:S.recordings.filter(r=>r.title==='Sangathi test').length,capOpen:$('#m-recording-capture').classList.contains('open'),qsOpen:$('#m-quick-share').classList.contains('open'),blob:!!(await mediaGet('quick-audio:'+S.quickShares[0].id)),mode:recQuickMode}));
 ok(sv.n===1&&sv.recs===0&&!sv.capOpen&&sv.qsOpen&&sv.blob&&!sv.mode,'saving returns to the Quick share pop-up; it is NOT added to Recordings',sv);
 const d3=new Date(sv.q.createdAt); ok(new Date(sv.q.expiresAt).getTime()===new Date(d3.getFullYear(),d3.getMonth(),d3.getDate()+3).getTime(),'expiry is midnight at the start of recording day + 3');
 await p.screenshot({path:'/tmp/mx/qs_list.png'});
 const listTxt=await p.evaluate(()=>$('#qsList').textContent); ok(/Sangathi test/.test(listTxt)&&/Removed on/.test(listTxt),'the list shows the clip and its removal day',listTxt);
 // share (stubbed share sheet)
 await p.evaluate(()=>{ window.__sh=null; navigator.canShare=()=>true; navigator.share=async(o)=>{ window.__sh=o.files[0].name; }; });
 await p.click('[data-qsact="share"]'); await p.waitForTimeout(500); ok(await p.evaluate(()=>/Sangathi_test\.|Sangathi test\./.test(window.__sh||'')),'Share opens the phone share sheet with the clip',await p.evaluate(()=>window.__sh));
 const dl3=p.waitForEvent('download'); await p.click('[data-qsact="download"]'); const d4=await dl3; ok(/Sangathi/.test(d4.suggestedFilename()),'Download saves the clip',d4.suggestedFilename());
 // play
 await p.click('[data-qsact="play"]'); await p.waitForTimeout(500); ok(await p.evaluate(()=>qsPlayingId!==null),'Play starts the clip');
 await p.evaluate(()=>closeModal('m-quick-share')); ok(await p.evaluate(()=>qsPlayingId===null),'closing the pop-up stops it');
 // keep
 await p.evaluate(()=>openQuickShare()); await p.waitForTimeout(300); await p.click('[data-qsact="keep"]'); await p.waitForTimeout(900);
 const kp=await p.evaluate(async()=>{ const r=S.recordings.find(r=>r.title==='Sangathi test'); return {qs:S.quickShares.length,rec:!!r,blob:!!(r&&await mediaGet('recording-audio:'+r.id)),old:S.quickShares.length&&!!(await mediaGet('quick-audio:'+S.quickShares[0].id))}; });
 ok(kp.qs===0&&kp.rec&&kp.blob,'Keep moves it into Recordings as a normal recording and clears it from Quick share',kp);
 // delete + expiry
 await p.evaluate(()=>{ const now=Date.now(); ['x1','x2'].forEach((id,i)=>{ const c=now-(i?4:1)*86400000; S.quickShares.push({id,title:'Clip '+id,createdAt:c,expiresAt:qsExpiryOf(c),durationSec:5,mime:'audio/webm',size:3,driveFileId:null,updatedAt:now}); }); return mediaPut('quick-audio:x1',new Blob(['a']),{}).then(()=>mediaPut('quick-audio:x2',new Blob(['b']),{})).then(()=>mediaPut('quick-audio:ghost',new Blob(['c']),{})); });
 await p.evaluate(()=>quickExpire()); await p.waitForTimeout(500);
 const ex=await p.evaluate(async()=>({ids:S.quickShares.map(q=>q.id),x2:!!(await mediaGet('quick-audio:x2')),x1:!!(await mediaGet('quick-audio:x1')),ghost:!!(await mediaGet('quick-audio:ghost')),tomb:!!S.meta.deletedIds['x2']}));
 ok(ex.ids.join()==='x1'&&ex.x1&&!ex.x2&&!ex.ghost&&ex.tomb,'a clip past its day is removed for good (list, saved sound, and a leftover sound from another phone); a recent one stays',ex);
 await p.evaluate(()=>openQuickShare()); await p.waitForTimeout(200); await p.click('[data-qsact="delete"]'); await p.waitForTimeout(400);
 ok(await p.evaluate(()=>S.quickShares.length===0),'Delete removes it for good');
 // not in backups: full-backup key filter
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

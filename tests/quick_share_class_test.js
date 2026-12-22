// Quick share started for a class: after Share / Download the usual "Did you send it?" pop-up, never marked automatically. node tests/quick_share_class_test.js <port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c)bad=1;};
(async()=>{ const port=process.argv[2];
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const ctx=await b.newContext({viewport:{width:390,height:800},acceptDownloads:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ ['Asha','Bhanu'].forEach((n,i)=>S.students.push({id:'t'+i,name:n+' Test',type:'personal',active:true,createdAt:Date.now()}));
  const d=new Date(Date.now()-86400000), ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  S.classes.push({cid:'cG',date:ds,time:'10:00',kind:'personal',studentIds:['t0','t1'],att:{t0:'Completed',t1:'Completed'},topic:'T',durationMin:60,mode:'Online'},
                 {cid:'cS',date:ds,time:'11:00',kind:'personal',studentIds:['t0'],att:{t0:'Completed'},topic:'T2',durationMin:60,mode:'Online'}); renderAll();
  window.__shared=0; dlfAsked=true; navigator.canShare=()=>true; navigator.share=async()=>{ window.__shared++; };
  window.__mk=async(title)=>{ openQuickCapture(); recBlob=new Blob([new Uint8Array(2000)],{type:'audio/webm'}); recDurationSec=6; $('#recReadyBlock').style.display='none'; $('#recReviewBlock').style.display=''; $('#recTitleInput').value=title; $('#recKeepBtn').click(); };
 });
 // class pop-up button carries the class
 const html=await p.evaluate(()=>{ const c=S.classes.find(x=>x.cid==='cG'); editingClassId='cG'; document.body.insertAdjacentHTML('beforeend','<div id="__t"></div>'); renderClsRecs(c); return document.body.innerHTML.includes('data-quickshare="1" data-qs-cid="cG"'); });
 ok(html,'the class pop-up Quick share button carries its class');
 // Send materials for one student
 await p.evaluate(()=>{ openSendMaterials(S.classes.find(x=>x.cid==='cG'),'t1'); }); await p.waitForTimeout(500);
 await p.click('#smQuickBtn'); await p.waitForTimeout(400);
 ok(await p.evaluate(()=>$('#m-quick-share').classList.contains('open') && /Bhanu/.test($('#qsFor').textContent) && !/Asha/.test($('#qsFor').textContent)),'from Send materials for one student it says who it is for',await p.evaluate(()=>$('#qsFor').textContent));
 await p.evaluate(()=>__mk('Sangathi clip')); await p.waitForTimeout(1000);
 ok(await p.evaluate(()=>{ const q=S.quickShares[0]; return q.forCid==='cG' && q.forSids.join()==='t1'; }),'the clip remembers the class and student');
 await p.screenshot({path:'/tmp/mx/qsc_list.png'});
 ok(await p.evaluate(()=>/For Bhanu/.test($('#qsList').textContent)),'the list shows who the clip is for');
 await p.click('[data-qsact="share"]'); await p.waitForTimeout(700);
 ok(await p.evaluate(()=>$('#m-asksent').classList.contains('open') && /Did you send this recording to Bhanu/.test($('#asTitle').textContent) && S.classes.find(x=>x.cid==='cG').mat===undefined),'after Share it asks "Did you send it?" and has not marked anything',await p.evaluate(()=>$('#asTitle').textContent));
 await p.screenshot({path:'/tmp/mx/qsc_ask.png'});
 await p.click('#asNo'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!(S.classes.find(x=>x.cid==='cG').mat||{}).t1),'Not sent leaves it pending');
 const dl=p.waitForEvent('download'); await p.click('[data-qsact="download"]'); await dl; await p.waitForTimeout(500);
 ok(await p.evaluate(()=>$('#m-asksent').classList.contains('open')),'after Download it asks too');
 await p.click('#asYes'); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>S.classes.find(x=>x.cid==='cG').mat.t1==='sent' && !S.classes.find(x=>x.cid==='cG').mat.t0),'Yes marks only that student\'s material as sent');
 // Share again: nothing left to ask for that student
 await p.click('[data-qsact="share"]'); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>!$('#m-asksent').classList.contains('open')),'already marked: no question again');
 // Studio (no class): nothing asked
 await p.evaluate(()=>{ closeModal('m-quick-share'); closeModal('m-send'); }); await p.waitForTimeout(300);
 await p.evaluate(()=>{ S.quickShares.length=0; openQuickShare(); }); await p.waitForTimeout(300);
 ok(await p.evaluate(()=>$('#qsFor').style.display==='none'),'started from Studio there is no "For:" line');
 await p.evaluate(()=>__mk('Studio clip')); await p.waitForTimeout(900); await p.click('[data-qsact="share"]'); await p.waitForTimeout(600);
 ok(await p.evaluate(()=>!$('#m-asksent').classList.contains('open') && !S.quickShares[0].forCid),'a clip with no class asks nothing');
 // pending row button + group class
 const pend=await p.evaluate(()=>matCellHTML(S.classes.find(x=>x.cid==='cG'),'t0',false).includes('data-mq-quick'));
 ok(pend,'a pending material row has a Quick share button');
 await p.evaluate(()=>{ closeModal('m-quick-share'); const el=document.createElement('div'); el.id='__row'; document.body.appendChild(el); el.innerHTML=matCellHTML(S.classes.find(x=>x.cid==='cG'),'t0',false); wireMatQuick(el,'cG','t0'); }); 
 await p.evaluate(()=>document.querySelector('#__row [data-mq-quick]').click()); await p.waitForTimeout(400);
 ok(await p.evaluate(()=>/Asha/.test($('#qsFor').textContent) && !/Bhanu/.test($('#qsFor').textContent)),'from a pending row it is for that student');
 await p.evaluate(()=>{ closeModal('m-quick-share'); S.quickShares.length=0; openQuickShare({cid:'cG',sids:[]}); }); await p.waitForTimeout(300);
 await p.evaluate(()=>__mk('Group clip')); await p.waitForTimeout(900); await p.click('[data-qsact="share"]'); await p.waitForTimeout(600);
 const g=await p.evaluate(()=>({open:$('#m-asksent').classList.contains('open'),t:$('#asTitle').textContent}));
 ok(g.open && /Asha/.test(g.t) && !/Bhanu/.test(g.t),'group class: only students not already marked are asked about (Bhanu is already sent)',g.t);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

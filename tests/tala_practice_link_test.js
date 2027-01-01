// The "+ Tala practice link" button in Send class materials: ready-made and saved talas only, tempo, tanpura follows each student's saved scale.
// node tests/tala_practice_link_test.js <raga port> <tala page port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2], tport=process.argv[3];
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(2500);
 await p.evaluate(()=>{
  S.students.push({id:'STUT1',name:'Anaya',cat:'Personal',archived:false,mobile:'9876543210',shruti:{pitch:'D',tuning:'ma'},updatedAt:1},{id:'STUT2',name:'Ravi',cat:'Personal',archived:false,mobile:'9876543211',updatedAt:1});
  S.talaPatterns.push({id:'TALT1',name:'My Adi Test',type:'suladi',chapuPreset:'',jaati:'chatushra',kalai:1,nadai:'normal',dwiNadai:false,mukhi:'off',angas:[{type:'laghu',kalai:1,nadai:'normal'},{type:'dhruta',kalai:1,nadai:'normal'}],bpm:66,tick:'manjira',createdAt:1,updatedAt:5});
  const c={cid:'CT1',kind:'teaching',studentIds:['STUT1','STUT2'],att:{STUT1:'Completed',STUT2:'Completed'},date:'2026-12-28',time:'17:00',dur:60,mode:'Online',link:'',inr:{},mat:{},rs:{},topic:'t',hw:'',updatedAt:1};
  S.classes.push(c); openSendMaterials(c);
 });
 await p.waitForTimeout(400);
 ok(await p.$eval('#smTalaBox',e=>e.innerHTML==='')===true,'panel is closed at first');
 await p.click('#smTalaBtn'); await p.waitForTimeout(200);
 const groups=await p.$$eval('#smTlSel optgroup',g=>g.map(x=>x.label+':'+x.children.length));
 ok(groups.length===3 && /Suladi Sapta/.test(groups[0]) && /Ready-made/.test(groups[1]) && /My saved/.test(groups[2]),'Alankara talas, ready-made and saved talas only',groups);
 const rows=await p.$$eval('#smTlRows .sm-item',r=>r.map(x=>x.innerText.replace(/\s+/g,' ')));
 ok(rows.length===2 && /Anaya.*Sa D.*Ma/.test(rows[0]) && /Ravi.*No scale saved/.test(rows[1]),'each student shows their saved scale',rows);
 // choose the saved tala: tempo follows its saved BPM
 await p.selectOption('#smTlSel','s:TALT1'); await p.waitForTimeout(100);
 ok(await p.inputValue('#smTlBpm')==='66','saved tala brings its own tempo');
 await p.fill('#smTlBpm','90'); await p.dispatchEvent('#smTlBpm','change');
 await p.screenshot({path:'/tmp/tl_panel.png'});
 // capture what WhatsApp would be given
 await p.evaluate(()=>{ window.__wa=[]; waSendToStudent=function(st,text){ window.__wa.push({n:st.name,text}); return true; }; });
 await p.click('[data-smtl="wa|STUT1"]'); await p.click('[data-smtl="wa|STUT2"]');
 const wa=await p.evaluate(()=>window.__wa);
 const u1=wa[0].text.match(/https:\S+/)[0], u2=wa[1].text.match(/https:\S+/)[0];
 const f1=u1.split('#')[1].split(','), f2=u2.split('#')[1].split(',');
 ok(u1.startsWith('https://varunraga.github.io/tala-practice/tala.html?2#x,'),'saved tala: link goes to the general tala page, short code',u1);
 ok(f1[1]==='90' && f1[2]==='D' && f1[3]==='ma' && f1[4]==='m' && decodeURIComponent(f1[5].replace(/\+/g,' '))==='My Adi Test' && f1[8].length===6,'Anaya: tempo, Sa D Ma, sound, name, 2 angas',f1);
 ok(f2[1]==='90' && f2[2]==='' && f2[3]==='','Ravi has no scale: tanpura off',f2);
 ok(u1.length<110,'link is short ('+u1.length+' characters)');
 ok(/90 BPM/.test(wa[0].text) && /Sa D \(Ma\)/.test(wa[0].text) && !/tanpura in Sa/.test(wa[1].text),'message text',wa[0].text);
 ok(/\.\n\nOpen this link to practise:\n\nhttps:/.test(wa[0].text),'blank line between the three parts',wa[0].text);
 // tempo clamp
 await p.fill('#smTlBpm','900'); await p.dispatchEvent('#smTlBpm','change'); ok(await p.inputValue('#smTlBpm')==='400','tempo is limited to 400');
 // ready-made preset
 await p.selectOption('#smTlSel','p:adi1'); await p.fill('#smTlBpm','80'); await p.dispatchEvent('#smTlBpm','change');
 await p.evaluate(()=>{ window.__wa=[]; }); await p.click('[data-smtl="wa|STUT1"]');
 const u3=(await p.evaluate(()=>window.__wa))[0].text.match(/https:\S+/)[0];
 ok(u3==='https://varunraga.github.io/tala-practice/adi.html?2#80,D,ma','ready-made Adi: its own page, short link',u3);
 // the real tala page opens this link
 const q=await ctx.newPage(); const qe=[]; q.on('pageerror',e=>qe.push(String(e)));
 await q.goto('http://localhost:'+tport+'/tala.html#'+u1.split('#')[1]); await q.waitForTimeout(1500);
 await q.screenshot({path:'/tmp/tl_page.png'});
 const txt=await q.evaluate(()=>document.body.innerText);
 ok(/My Adi Test/.test(txt) && !/could not be opened/.test(txt),'tala page opens the link');
 ok(qe.length===0,'tala page has no errors '+qe.join('|'));
 // closing and re-opening the panel
 await p.click('#m-sm-tala [data-close]'); await p.waitForTimeout(300); ok(!(await p.$eval('#m-sm-tala',e=>e.classList.contains('open'))),'tala pop-up closes');
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

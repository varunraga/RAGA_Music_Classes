// Short tala links: a page for every ready-made tala (own title and picture), a short code for any other tala, old long links still open.
// node tests/tala_short_links_test.js <raga port> <tala page port>
const { chromium } = require('playwright'); let bad=0; const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' '+JSON.stringify(x))); if(!c) bad=1;};
(async()=>{ const port=process.argv[2], tport=process.argv[3], T='http://localhost:'+tport+'/';
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); const errs=[];
 const open=async(path)=>{ const q=await ctx.newPage(); q.on('pageerror',e=>errs.push(path+' '+e)); await q.goto(T+path); await q.waitForTimeout(900); return q; };
 const state=q=>q.evaluate(()=>({txt:document.body.innerText, err:!document.getElementById('err').hidden, bpm:+document.getElementById('talaTempo').value, tp:tpOn, sa:tpSa, tu:tpTu, snd:talaTickSound, beats:talaCurrentBeats().length, title:document.title, ogt:(document.querySelector('meta[property="og:title"]')||{}).content, ogi:(document.querySelector('meta[property="og:image"]')||{}).content}));
 // every ready-made page opens with its own preview title, picture and the right beats
 const slugs=require(process.env.SLUGS||'/home/claude/tala-build/slugs.json'); let n=0;
 for(const k of Object.keys(slugs)){ const q=await open(slugs[k]+'.html?3#72,Cs,ma,m'); const s=await state(q); n++;
   if(s.err||s.bpm!==72||!s.tp||s.sa!=='C#'||s.tu!=='ma'||s.snd!=='manjira'||!s.beats||!/tala practice$/.test(s.ogt)||s.ogi.indexOf('og-'+slugs[k]+'-v2.jpg')<0){ ok(false,'page '+slugs[k],s); } await q.close(); }
 ok(n===19,'all '+n+' ready-made pages open with tempo, Sa C#, Ma, manjira, own title and picture');
 const pic=await fetch(T+'og-adi-v2.jpg'); await pic.arrayBuffer(); const need=pic.status; ok(need===200,'picture file served');
 // Adi, no scale, tempo only
 let q=await open('adi.html#80'); let s=await state(q);
 ok(!s.err && s.bpm===80 && !s.tp && s.snd==='classic' && s.beats===8 && /Adi/.test(s.txt) && s.ogt==='Adi tala practice','adi.html#80: tanpura off, classic click, 8 beats',s);
 await q.screenshot({path:'/tmp/sl_adi.png'}); await q.close();
 q=await open('khanda-chapu.html?3#60,D,pa'); s=await state(q); ok(!s.err && s.beats>0 && s.sa==='D' && s.tu==='pa' && s.tp,'chapu page',s); await q.close();
 // page opened with no tempo still plays at 80; junk in the link is ignored
 q=await open('adi.html'); s=await state(q); ok(!s.err && s.bpm===80,'no code: default tempo'); await q.close();
 q=await open('adi.html#9999,Zs,xx,q'); s=await state(q); ok(!s.err && s.bpm===400 && !s.tp && s.snd==='classic','junk is limited or ignored',s); await q.close();
 q=await open('tala.html'); s=await state(q); ok(s.err,'general page without a link shows the notice'); await q.close();
 // custom code (from RAGA below), and an old long link
 const old='eyJ2IjoxLCJuIjoiTXkgQWRpIiwidCI6InN1bGFkaSIsImMiOiIiLCJqIjoiY2hhdHVzaHJhIiwiayI6MSwiZCI6Im5vcm1hbCIsInciOjAsIm0iOiJvZmYiLCJhIjpbWyJsYWdodSIsMSwibm9ybWFsIl0sWyJkaHJ1dGEiLDEsIm5vcm1hbCJdXSwiYiI6NzAsInMiOiJtYW5qaXJhIiwicCI6MSwic2EiOiJEIiwidSI6Im1hIn0';
 q=await open('tala.html#tala='+old); s=await state(q); ok(!s.err && s.bpm===70 && s.sa==='D' && s.tu==='ma' && /My Adi/.test(s.txt),'an old long link still opens',s); await q.close();
 // RAGA side: every option builds a link that the real page opens as the same tala
 const rp=await ctx.newPage(); rp.on('pageerror',e=>errs.push('raga '+e)); await rp.goto('http://localhost:'+port+'/index.html'); await rp.waitForTimeout(2500);
 const links=await rp.evaluate(()=>{
  S.talaPatterns.push({id:'TS1',name:'Odd, name & more+1',type:'suladi',chapuPreset:'',jaati:'mishra',kalai:2,nadai:'tishra',dwiNadai:false,mukhi:'off',angas:[{type:'anudhruta',kalai:1,nadai:'normal'},{type:'laghu',kalai:2,nadai:'khanda'},{type:'dhruta',kalai:1,nadai:'tishra'}],bpm:55,tick:'manjira',updatedAt:1});
  S.talaPatterns.push({id:'TS2',name:'My Chapu',type:'chapu',chapuPreset:'mishra',jaati:'chatushra',kalai:1,nadai:'normal',dwiNadai:false,mukhi:'off',angas:[],bpm:90,tick:'classic',updatedAt:2});
  S.talaPatterns.push({id:'TS3',name:'Mukhi one',type:'suladi',chapuPreset:'',jaati:'chatushra',kalai:1,nadai:'normal',dwiNadai:false,mukhi:'trimukhi',angas:[{type:'laghu',kalai:1,nadai:'normal'},{type:'dhruta',kalai:1,nadai:'normal'}],bpm:70,tick:'classic',updatedAt:3});
  return smTlOptions().map(o=>({key:o.key,label:o.label,url:smTlLink(o,77,{pitch:'F#',tuning:'ma'}),url0:smTlLink(o,77,null),nb:talaPatternFp(o.p)}));});
 let good=0; for(const l of links){ const path=l.url.replace('https://varunraga.github.io/tala-practice/','');
   const q=await open(path); const s=await state(q); const exp=await rp.evaluate(key=>{ const o=smTlOptions().find(x=>x.key===key); const p=o.p; const t=p.type==='chapu'?'chapu':'suladi'; return {beats:null,name:o.label}; },l.key);
   const nameOk = s.txt.indexOf(l.key.startsWith('s:')? l.label.slice(0,10) : l.label.split(' — ')[0].split(' (')[0].replace(/ Tala$/,''))>=0;
   const sa=!s.err && s.bpm===77 && s.tp && s.sa==='F#' && s.tu==='ma' && s.beats>0 && nameOk;
   if(!sa) ok(false,'option '+l.key+' '+path,s); else good++; await q.close();
   const q2=await open(l.url0.replace('https://varunraga.github.io/tala-practice/','')); const s2=await state(q2); if(s2.err||s2.tp||s2.bpm!==77) ok(false,'no-scale '+l.key,s2); await q2.close(); }
 ok(good===links.length,good+' of '+links.length+' options in the teacher app open on the real page (with scale, and without)');
 const cu=links.find(l=>l.key==='s:TS1'); ok(cu.url.length<130,'saved custom link length '+cu.url.length,cu.url);
 const sn=await open(cu.url.replace('https://varunraga.github.io/tala-practice/','')); const ss=await state(sn);
 ok(/Odd, name & more\+1/.test(ss.txt),'awkward characters in a name survive',ss.txt.slice(0,80));
 // a custom tala plays exactly the beats of the pattern in the app
 const beatsApp=await rp.evaluate(()=>{ const sv=S.talaPatterns.find(x=>x.id==='TS1'); talaLoadPattern(sv); return talaCurrentBeats().length; });
 ok(ss.beats===beatsApp,'custom pattern has the same beats as in the app ('+ss.beats+' vs '+beatsApp+')');
 const mk=links.find(l=>l.key==='s:TS3'), mq=await open(mk.url.replace('https://varunraga.github.io/tala-practice/','')); const ms=await state(mq);
 const mApp=await rp.evaluate(()=>{ talaLoadPattern(S.talaPatterns.find(x=>x.id==='TS3')); return talaCurrentBeats().length; }); ok(ms.beats===mApp,'mukhi tala: same beats ('+ms.beats+' vs '+mApp+')');
 const cq=links.find(l=>l.key==='s:TS2'), cqq=await open(cq.url.replace('https://varunraga.github.io/tala-practice/','')); const cs=await state(cqq); const cApp=await rp.evaluate(()=>{ talaLoadPattern(S.talaPatterns.find(x=>x.id==='TS2')); return talaCurrentBeats().length; }); ok(cs.beats===cApp && cs.beats>0,'saved chapu: same beats ('+cs.beats+' vs '+cApp+')');
 console.log(links.slice(0,3).map(l=>l.url).join('\n')+'\n'+cu.url);
 ok(errs.length===0,'no page errors '+errs.join('|').slice(0,300)); await b.close(); process.exit(bad); })();

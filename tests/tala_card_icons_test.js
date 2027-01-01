// Tala tab: Laya Trainer, Practice helpers and Fundamental Alankara talas have a drawing in a round
// background, the same size, in the theme's own colours, readable in every theme, and ready offline.
// Run: NODE_PATH=$(npm root -g) node tests/tala_card_icons_test.js <port> [folder for pictures]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const port = process.argv[2] || 8790, out = process.argv[3];
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if(!c) bad++; };
const lum = s => { const v = s.match(/[\d.]+/g).slice(0,3).map(x=>{ x/=255; return x<=.03928 ? x/12.92 : Math.pow((x+.055)/1.055,2.4); }); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
const ratio = (a,b) => { const [x,y] = [lum(a),lum(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05); };
(async () => {
  const sw = fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
  for(const f of ['ic-palm-v1','ic-helpers-v1']){ ok(fs.existsSync(path.join(__dirname,'..','img',f+'.webp')), f+' is in the img folder'); ok(sw.includes("'./img/"+f+".webp'"), f+' is kept for offline use'); }
  const b = await chromium.launch();
  for(const w of [360,390,1280]) for(const th of ['light','cream','dark']){
    const c = await b.newContext({ viewport:{width:w,height:w>800?900:800}, deviceScaleFactor:2, isMobile:w<800, hasTouch:w<800, serviceWorkers:'block' });
    const p = await c.newPage(), errs = [], miss = []; p.on('pageerror', e=>errs.push(e.message)); p.on('response', r=>{ if(/img\/ic-/.test(r.url()) && !r.ok()) miss.push(r.url()); });
    await p.goto('http://localhost:'+port+'/index.html'); await p.waitForTimeout(1500);
    await p.evaluate(th=>{ themePref=th; applyTheme(); document.querySelector('[data-view="studio"]').click(); document.querySelector('.studio-pill[data-pane="tala"]').click(); }, th); await p.waitForTimeout(500);
    const r = await p.evaluate(()=>['#talaTrainBtn','#talaPracticeFold>summary','#talaFundCard>summary'].map(s=>{ const h=document.querySelector(s), i=h.querySelector('.tc-ic'), d=i.firstElementChild, a=i.getBoundingClientRect(), z=d.getBoundingClientRect(), cs=getComputedStyle(i), m=getComputedStyle(d), t=h.querySelector('b').getBoundingClientRect();
      return { s, w:a.width, h:a.height, bg:cs.backgroundColor, fg:cs.color, mid:Math.abs((z.left+z.right)/2-(a.left+a.right)/2)<1 && Math.abs((z.top+z.bottom)/2-(a.top+a.bottom)/2)<1, fits:z.width<=36, mask:d.tagName==='I' ? (m.maskImage||m.webkitMaskImage) : 'svg', gap:t.left-a.right, left:a.left, over:h.scrollWidth-h.clientWidth }; }));
    const n = w+' '+th+': ';
    ok(r.every(x=>x.w===44 && x.h===44), n+'all three circles are 44 px'); ok(r.every(x=>x.mid && x.fits), n+'drawings sit in the middle and fit');
    ok(r.every(x=>x.bg===r[0].bg && x.fg===r[0].fg), n+'same colours on all three'); ok(r.every(x=>ratio(x.bg,x.fg)>=3), n+'drawing is clear ('+ratio(r[0].bg,r[0].fg).toFixed(1)+')');
    ok(/helpers/.test(r[1].mask) && /palm/.test(r[2].mask), n+'helpers and palm drawings'); ok(r.every(x=>x.gap>=8 && x.over<=0), n+'nothing overlaps or runs out');
    ok(!errs.length && !miss.length, n+'no errors or missing pictures '+errs.concat(miss).join(' | '));
    if(out){ await p.evaluate(async()=>{ const a=document.querySelector('#talaPlanCard'); for(let i=0;i<4;i++){ scrollBy(0,a.getBoundingClientRect().top-70); await new Promise(r=>setTimeout(r,300)); } }); await p.screenshot({path:path.join(out,'rgn_'+w+'_'+th+'.png')});
      if(w===360){ await p.click('#talaTrainBtn'); await p.waitForTimeout(400); ok(await p.evaluate(()=>document.querySelector('#talaTrainBtn').getAttribute('aria-expanded'))==='true', n+'Laya Trainer still opens'); await p.screenshot({path:path.join(out,'rgn_'+w+'_'+th+'_open.png')}); } }
    await c.close();
  }
  await b.close(); console.log(bad ? bad+' FAILED' : 'ALL PASS'); process.exit(bad?1:0);
})();

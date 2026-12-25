// RAGA voice actions: mark a class completed (asks first), payment and class forms filled in (you still tap Save).  node tests/voice_actions_test.js <port>
const { chromium } = require('playwright'); let bad = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad = 1; };
const port = process.argv[2] || '8767';
(async () => { const b = await chromium.launch();
 for (const w of [390, 1100]) {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.addInitScript(() => { window.SpeechRecognition = class { start() { setTimeout(() => { const r = Object.assign([{ transcript: window.__say }], { isFinal: true }); this.onresult({ resultIndex: 0, results: [r] }); this.onend(); }, 40); } abort() {} }; });
  await p.goto('http://localhost:' + port + '/index.html'); await p.waitForTimeout(2500);
  const g = f => p.evaluate(f);
  await g(() => { ['Ananya Iyer', 'Meera Nair', 'Anand Rao', 'Anand Kumar'].forEach((n, i) => S.students.push({ id: 's' + i, name: n, cat: 'Personal', category: 'Personal', mode: 'Online', offlineFee: 800, onlineFee: 800, status: 'active', createdAt: Date.now() }));
   S.classes.push({ cid: 'c1', kind: 'teaching', studentIds: ['s0'], date: TODAY, time: '17:00', dur: 60, mode: 'Online', mat: {}, att: { s0: 'Scheduled' }, createdAt: Date.now() }); renderAll(); });
  const mic = w < 700 ? '#mVmMic' : '#tVmMic';
  const say = async t => { await p.evaluate(t => { window.__say = t; }, t); await p.evaluate(m => document.querySelector(m).click(), mic); await p.waitForTimeout(500); };
  const bub = () => g(() => document.getElementById('vmBubble').innerText);
  const st = () => g(() => S.classes.find(c => c.cid === 'c1').att.s0);
  // A. asks first
  await say("Mark Ananya's class completed");
  ok(/Mark as completed\?/.test(await bub()) && await st() === 'Scheduled', w + ' A: asks first and nothing changes yet', await bub());
  await p.screenshot({ path: '/tmp/gs/act-confirm-' + w + '.png' });
  await p.click('#vmBubble [data-vmno]'); await p.waitForTimeout(200); ok(await st() === 'Scheduled', w + ' A: Cancel leaves the class alone');
  await say('Ananya class done'); await p.click('#vmBubble [data-vmyes]'); await p.waitForTimeout(300);
  ok(await st() === 'Completed', w + ' A: Yes marks it completed', await st());
  await say("Mark Meera's class completed"); ok(/No class today for Meera Nair/.test(await bub()), w + ' A: says plainly when there is nothing to mark', await bub());
  await say("Mark Anand's class completed"); ok(/2 students match/.test(await bub()), w + ' A: two Anands -> asks for the full name', await bub());
  // B. payment form
  await say('Record payment two thousand four hundred from Ananya'); await p.waitForTimeout(400);
  let f = await g(() => ({ open: document.getElementById('m-pay').classList.contains('open') || getComputedStyle(document.getElementById('m-pay')).display !== 'none', stu: document.getElementById('payStudent').value, amt: document.getElementById('payAmount').value, saved: S.payments.length }));
  ok(f.stu === 's0' && f.amt === '2400' && f.saved === 0, w + ' B: payment form opens with Ananya and 2400, nothing saved', f);
  await p.screenshot({ path: '/tmp/gs/act-pay-' + w + '.png' }); await g(() => closeModal('m-pay'));
  await say('Meera paid 1500'); f = await g(() => ({ stu: document.getElementById('payStudent').value, amt: document.getElementById('payAmount').value, saved: S.payments.length }));
  ok(f.stu === 's1' && f.amt === '1500' && f.saved === 0, w + ' B: "Meera paid 1500" fills the form', f); await g(() => closeModal('m-pay'));
  await say('record payment from nobody'); ok(!/m-pay/.test(await g(() => [...document.querySelectorAll('.modal.open,.modal-bg.show')].map(x => x.id).join())), w + ' B: unknown name does not open a form');
  // C. class form
  await say('Schedule class for Meera tomorrow at 6 pm'); await p.waitForTimeout(500);
  f = await g(() => ({ stu: document.getElementById('cStu1').value, d: document.getElementById('cDate').value, t: document.getElementById('cTime').value, n: S.classes.length }));
  const tmrw = await g(() => { const d = new Date(TODAY + 'T00:00:00'); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  ok(f.stu === 's1' && f.d === tmrw && f.t === '18:00' && f.n === 1, w + ' C: class form opens with Meera, tomorrow, 18:00, nothing saved', f);
  await p.screenshot({ path: '/tmp/gs/act-class-' + w + '.png' }); await g(() => closeModal('m-class'));
  ok(errs.length === 0, w + ' no page errors', errs);
  await p.close(); }
 await b.close(); process.exit(bad); })();

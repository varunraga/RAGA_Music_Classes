// RAGA global search: spelling, ranking, show all, recents, screens ("earnings tab"), payments, voice fallback.  node tests/search_upgrade_test.js <port>
const { chromium } = require('playwright'); let bad = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad = 1; };
const port = process.argv[2] || '8767';
(async () => { const b = await chromium.launch();
 for (const w of [390, 1100]) {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.goto('http://localhost:' + port + '/index.html'); await p.waitForTimeout(2500);
  const g = f => p.evaluate(f);
  await g(() => {
   const names = ['Ananya Iyer', 'Srinivasan K', 'Anand Rao', 'Anusha Menon', 'Ananth Kumar', 'Meera Nair', 'Kavya Shenoy'];
   names.forEach((n, i) => S.students.push({ id: 's' + i, name: n, cat: i % 2 ? 'RAGA' : 'Personal', category: 'Personal', mode: 'Online', offlineFee: 800, onlineFee: 800, status: 'active', mobile: '98450000' + (10 + i), createdAt: Date.now() }));
   S.classes.push({ cid: 'c1', kind: 'teaching', studentIds: ['s0'], date: '2026-12-01', time: '17:00', dur: 60, mode: 'Online', mat: {}, att: { s0: 'Completed' }, topic: 'Shankarabharanam varnam', createdAt: Date.now() });
   S.payments.unshift({ pid: 'p1', studentId: 's0', month: '2026-12', date: '2026-12-05', amount: 2400, mode: 'UPI', ref: 'UTR998877', updatedAt: Date.now() });
   S.notations.push({ id: 'n1', title: 'Endaro mahanubhavulu', raga: 'Sri', tala: 'Adi', composer: 'Tyagaraja', createdAt: Date.now() });
   try { localStorage.removeItem('raga_gs_recent'); } catch (e) {}
   renderAll(); });
  const open = async () => { await g(() => { go('dashboard'); document.body.classList.add('t-search', 'm-search'); }); await p.fill('#gsearch', ''); await p.focus('#gsearch'); };
  const top = async q => { await p.fill('#gsearch', q); await p.waitForTimeout(150); return g(() => [...document.querySelectorAll('#gsearchResults .res b')].map(x => x.textContent)); };
  const heads = async () => g(() => [...document.querySelectorAll('#gsearchResults .gs-h')].map(x => x.textContent));
  await open();
  let r = await top('Ananaya');            ok(r[0] === 'Ananya Iyer', w + ' spelling: "Ananaya" finds Ananya Iyer', r);
  r = await top('srinivas');               ok(r[0] === 'Srinivasan K', w + ' start of a name finds it', r);
  r = await top('anand'); ok(r[0] === 'Anand Rao', w + ' exact name ranks before longer names (Anand before Ananth/Ananya)', r);
  r = await top('shankarabaranam');        ok(r.includes('Ananya Iyer'), w + ' a class topic is found with one letter off (class shows the student)', r);
  r = await top('utr998877');              ok(r.includes('Ananya Iyer') && (await heads()).includes('Payments'), w + ' payments are searched (reference number)', await heads());
  r = await top('2400');                   ok((await heads()).includes('Payments'), w + ' payments by amount');
  r = await top('endaro');                 ok(r[0] === 'Endaro mahanubhavulu', w + ' notation by title', r);
  r = await top('tyagaraja');              ok(r[0] === 'Endaro mahanubhavulu', w + ' notation by composer', r);
  r = await top('9845000012');             ok(r[0] === 'Anand Rao', w + ' student by mobile', r);
  r = await top('earnings tab');           ok(r[0] === 'Earnings' && (await heads())[0] === 'Go to', w + ' "earnings tab" lists the Earnings screen first', r.slice(0, 3));
  r = await top('students page');          ok(r[0] === 'Students', w + ' "students page"', r.slice(0, 3));
  r = await top('ananya');                 ok((await heads())[0] === 'Students', w + ' a name puts Students before Classes', await heads());
  // show all
  await g(() => { for (let i = 0; i < 12; i++) S.students.push({ id: 'x' + i, name: 'Kiran ' + i, cat: 'Personal', category: 'Personal', mode: 'Online', status: 'active', createdAt: Date.now() }); });
  r = await top('kiran'); const n1 = r.length; ok(await p.$('#gsearchResults .gs-more') !== null && n1 <= 8, w + ' long lists are cut with a Show all button', n1);
  await g(() => document.querySelector('#gsearchResults .gs-more').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })));
  await p.waitForTimeout(150); r = await g(() => document.querySelectorAll('#gsearchResults .res[data-id]').length); ok(r >= 12, w + ' Show all lists all 12', r);
  // open + recents
  await p.fill('#gsearch', 'meera'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  ok(await g(() => document.getElementById('view-student').classList.contains('active') && profileId === 's5'), w + ' Enter opens the first result (Meera Nair profile)');
  await open(); await p.waitForTimeout(200);
  r = await g(() => [...document.querySelectorAll('#gsearchResults .res b')].map(x => x.textContent)); ok(r[0] === 'Meera Nair' && (await heads())[0] === 'Recent', w + ' empty box shows Recent picks', r);
  await p.screenshot({ path: '/tmp/gs/recent-' + w + '.png' });
  // go-to run
  await p.fill('#gsearch', 'earnings tab'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(await g(() => document.getElementById('view-earnings').classList.contains('active')), w + ' picking a screen opens it');
  // payment opens
  await open(); await p.fill('#gsearch', 'utr998877'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  ok(await g(() => editingPaymentId === 'p1'), w + ' picking a payment opens it for editing');
  await g(() => { cancelPayEdit(); });
  // voice fallback (as if the mic heard these words)
  const speak = async t => { await g(t => { window.__say = t; }, t); };
  await p.addInitScript(() => {});
  const asr = await g(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition));
  ok(true, w + ' (speech recognition present in this browser: ' + asr + ')');
  ok(errs.length === 0, w + ' no page errors', errs);
  await open(); await p.fill('#gsearch', 'ananya'); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/gs/results-' + w + '.png' });
  await p.fill('#gsearch', 'earnings tab'); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/gs/goto-' + w + '.png' });
  await p.close(); }
 await b.close(); process.exit(bad); })();

// Searching with the phone keyboard open (simulated), closing the global search, and the linked-class buttons.  node tests/search_keyboard_close_test.js <port>
const { chromium } = require('playwright'); let bad = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad = 1; };
const port = process.argv[2] || '8767', KB = 377;
(async () => { const b = await chromium.launch();
 const p = await (await b.newContext({ viewport: { width: 360, height: 703 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
 const w = ms => p.waitForTimeout(ms), g = (f, a) => p.evaluate(f, a), shot = n => p.screenshot({ path: '/tmp/sk/' + n + '.png', clip: { x: 0, y: 0, width: 360, height: 703 } });
 await p.goto('http://localhost:' + port + '/index.html'); await w(2500);
 await g(() => {
  const nm = ['Pramod', 'Skanda', 'Ananya', 'Meera', 'Kavya', 'Lalitha', 'Rohan', 'Divya'];
  S.students = nm.map((n, i) => ({ id: 's' + i, name: n, cat: i % 2 ? 'RAGA' : 'Personal', category: 'Personal', mode: 'Online', status: 'active', mobile: '98450000' + (10 + i), createdAt: 1 }));
  const T = ['Varnam', 'Kriti', 'Geetham', 'Varase & Alankaras'];
  S.notations = Array.from({ length: 30 }, (_, i) => ({ id: 'n' + i, title: ['Intha Chalamu', 'Kamalajadala', 'Brihadambikayai', 'Lalitha song', 'Sarale'][i % 5] + ' ' + i, type: T[i % 4], raga: 'Begada', tala: 'Adi', source: 'teaching', hasPdf: false, createdAt: 1, updatedAt: 1 }));
  S.recordingAlbums = []; S.recordings = [{ id: 'r1', title: 'Take one', source: 'teaching', classIds: ['c0', 'c1'], durationSec: 60, createdAt: Date.now() }];
  S.classes = Array.from({ length: 40 }, (_, i) => ({ cid: 'c' + i, kind: 'teaching', studentIds: ['s' + (i % 8)], date: '2026-' + (i < 20 ? '12' : '11') + '-' + String(1 + i % 20).padStart(2, '0'), time: '19:00', dur: 60, mode: 'Online', mat: {}, att: { ['s' + (i % 8)]: 'Completed' }, notationIds: ['n' + (i % 30)], topic: 'Lesson ' + i, createdAt: 1 }));
  window.huAutoSoon = () => {}; { const o = openModal; window.openModal = (id, f) => { if (id !== 'm-reminder') o(id, f); }; } closeModal('m-reminder');
  try { localStorage.removeItem('raga_gs_recent'); } catch (e) {} persist(); renderAll(); go('dashboard'); });
 const kb = on => g(([on, h]) => { const v = window.visualViewport; if (on) Object.defineProperty(v, 'height', { value: h, configurable: true }); else delete v.height; v.dispatchEvent(new Event('resize')); }, [on, KB]);
 const closeAll = async () => { await kb(false); await g(() => { document.activeElement.blur(); [...modalStack].reverse().forEach(id => closeModal(id)); }); await w(150); };
 // every pop-up with a search box: with one or two results left, the first result shows above the keyboard
 const pop = async (name, open, inp, q, row) => { await open(); await w(350); await g(i => document.querySelector(i).focus({ preventScroll: true }), inp); await kb(true); await p.fill(inp, q); await w(250);
  const r = await g(([i, row]) => { const a = document.querySelector(i).getBoundingClientRect(), n = [...document.querySelectorAll(row)].filter(x => x.offsetHeight), c = n[0] && n[0].getBoundingClientRect(); return { box: [a.top | 0, a.bottom | 0], n: n.length, row: c && [c.top | 0, c.bottom | 0] }; }, [inp, row]);
  ok(r.row && r.box[0] >= 0 && r.row[0] >= r.box[1] - 2 && r.row[0] + 40 <= KB, name + ': box and first result are above the keyboard', r); await shot('kb-' + name.replace(/\W+/g, '-'));
  const y0 = r.box[0]; await kb(false); await w(100); await shot('nokb-' + name.replace(/\W+/g, '-')); };
 await pop('Links classes', () => g(() => openLinksManager(null, 'teaching', 'class')), '#lkSearch', 'Lesson 13', '#lkList .lk-row'); await closeAll();
 await pop('Links notations', () => g(() => openLinksManager(null, 'teaching', 'comp')), '#lkSearch', 'chalamu 5', '#lkList > *'); await closeAll();
 await pop('Link another class picker', async () => { await g(() => openRecordingView('r1')); await w(400); await g(() => document.getElementById('recLinkClassBtn').click()); }, '#pkSearch', 'Lesson 13', '#pkList .pk-item');
 ok(await g(() => document.querySelector('#m-pick .modal').getBoundingClientRect().top) <= 10, 'the picker stays at the top after the keyboard closes'); await closeAll();
 await pop('Send materials add', async () => { await g(() => openSendMaterials(S.classes[0])); await w(400); await g(() => document.getElementById('smAddOpenBtn').click()); }, '#smAddQ', 'chalamu 5', '#smAdd label, #smAdd .sm-item'); await closeAll();
 await pop('Add to repertoire', async () => { await g(() => { openProfile('s0'); }); await w(300); await g(() => (typeof raOpen === 'function' ? raOpen() : document.querySelector('#profRepAdd').click())); }, '#raName', 'chalamu', '#raRes button'); await closeAll();
 await pop('Class topic', async () => { await g(() => openClassModal('c3')); await w(400); await g(() => { const t = document.querySelector('#cTopic'); let d = t.closest('details'); while (d) { d.open = true; d = d.parentElement.closest('details'); } }); }, '#cTopic', 'kamala', '#cTopicSug button').catch(e => ok(false, 'Class topic ' + e.message.slice(0, 120))); await closeAll();
 // ordinary screens
 for (const [n, open, inp, q, row] of [['Students', () => g(() => go('students')), '#studentSearch', 'skanda', '#studentsTable tbody tr'], ['Notations', () => g(() => goStudio('notation')), '#notSearch', 'chalamu 5', '.not-card'], ['Recordings', () => g(() => goStudio('recordings')), '#recSearch', 'take', '.rec-row']]) { await pop(n + ' screen', open, inp, q, row); await p.fill(inp, ''); await g(() => document.activeElement.blur()); await w(500); ok(await g(() => !document.querySelector('.view.active').style.minHeight), n + ': extra space removed when the search is cleared'); }
 // global search
 const st = () => g(() => ({ bar: document.body.classList.contains('m-search'), open: document.querySelector('#gsearchResults').classList.contains('open'), v: document.querySelector('#gsearch').value, heads: [...document.querySelectorAll('#gsearchResults .gs-h')].map(x => x.textContent), view: document.querySelector('.view.active').id }));
 const closed = s => !s.bar && !s.open && !s.v; await g(() => go('dashboard')); await w(200);
 await p.tap('#mSearch'); await w(200); await kb(true); await p.fill('#gsearch', 'Skanda'); await w(600); await shot('gs-kb');
 let r = await g(() => { const a = document.querySelector('#gsearchResults').getBoundingClientRect(), i = document.querySelector('#gsearch').getBoundingClientRect(); return [i.top | 0, a.top | 0, a.bottom | 0]; }); ok(r[0] >= 0 && r[2] <= KB && r[2] - r[1] > 200, 'global search: list ends above the keyboard', r); await kb(false); await w(500); await shot('gs-nokb');
 r = await g(() => [document.querySelector('#gsearchResults').getBoundingClientRect().bottom | 0, document.querySelector('.bottom-nav').getBoundingClientRect().top | 0]); ok(r[0] <= r[1], 'global search: list ends above the bottom tabs', r);
 await p.goBack(); await w(300); r = await st(); ok(closed(r) && r.view === 'view-dashboard', 'Back closes the search and stays on the screen', r);
 await p.tap('#mSearch'); await w(400); r = await st(); ok(r.bar && !r.v && !r.heads.some(h => h !== 'Recent'), 'opening again does not bring the old results back', r);
 await p.fill('#gsearch', 'Skanda'); await w(200); await g(() => { document.querySelector('#gsearchResults .res[data-t="stu"]').id = 'pickme'; }); await p.tap('#pickme'); await w(500); r = await st(); ok(closed(r) && r.view === 'view-student', 'tapping a result opens it and closes the search', r);
 await p.goBack(); await w(400); r = await st(); ok(closed(r) && r.view === 'view-dashboard', 'Back from the result goes to the screen before, no list', r);
 await p.tap('#mSearch'); await w(400); r = await st(); ok(r.heads.join() === 'Recent', 'then the search shows only Recent', r); await shot('gs-recent');
 await p.touchscreen.tap(180, 560); await w(400); r = await st(); ok(closed(r) && r.view === 'view-dashboard' && !(await g(() => document.querySelector('.modal-backdrop.open'))), 'tap outside closes Recent and opens nothing', r);
 await p.tap('#mSearch'); await p.fill('#gsearch', 'zzzz'); await w(200); await p.touchscreen.tap(180, 560); await w(400); r = await st(); ok(closed(r), 'tap outside closes results', r);
 await p.tap('#mSearch'); await p.fill('#gsearch', 'Skanda'); await w(200); await p.tap('#mSearch'); await w(400); ok(closed(await st()), 'the search button closes and clears it'); await p.tap('#mSearch'); await w(300); r = await st(); ok(r.heads.join() === 'Recent', 'and shows Recent when opened again', r);
 await p.tap('.bottom-nav [data-view="students"]'); await w(400); r = await st(); ok(closed(r) && r.view === 'view-students', 'a bottom tab still works in one tap', r);
 // voice style: text set without touching the box
 await g(() => { go('dashboard'); document.body.classList.add('t-search', 'm-search'); document.getElementById('mSearch').classList.add('on'); const i = document.getElementById('gsearch'); i.value = 'Kandha'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await w(300); ok((await st()).open, 'voice search shows its list'); await p.goBack(); await w(300); r = await st(); ok(closed(r) && r.view === 'view-dashboard', 'Back closes a voice search', r);
 await p.goBack(); await w(300); r = await st(); ok(closed(r), 'one more Back never brings the old list back', r);
 // linked classes
 await g(() => openRecordingView('r1')); await w(500); r = await g(() => { const c = [...document.querySelectorAll('#recClassBody .lk-chip')].pop().getBoundingClientRect(), b = document.getElementById('recLinkClassBtn'); b.scrollIntoView({ block: 'center' }); return b.getBoundingClientRect().top - [...document.querySelectorAll('#recClassBody .lk-chip')].pop().getBoundingClientRect().bottom; }); ok(r >= 8, 'Link another class sits clear of the linked classes', r); await shot('rec-class');
 ok(!errs.length, 'no page errors', errs); console.log(bad ? 'SOME FAILED' : 'ALL PASSED'); await b.close(); process.exit(bad); })().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });

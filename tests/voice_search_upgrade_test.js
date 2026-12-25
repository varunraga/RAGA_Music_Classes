// RAGA voice: words that are not a command fall back to a screen or a search.  node tests/voice_search_upgrade_test.js <port>
const { chromium } = require('playwright'); let bad = 0; const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad = 1; };
const port = process.argv[2] || '8767';
(async () => { const b = await chromium.launch();
 for (const w of [390, 1100]) {
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.SpeechRecognition = class { start() { setTimeout(() => { const r = Object.assign([{ transcript: window.__say }], { isFinal: true }); this.onresult({ resultIndex: 0, results: [r] }); this.onend(); }, 40); } abort() {} }; });
  await p.goto('http://localhost:' + port + '/index.html'); await p.waitForTimeout(2500);
  const g = f => p.evaluate(f);
  await g(() => { ['Ananya Iyer', 'Anand Rao', 'Meera Nair'].forEach((n, i) => S.students.push({ id: 's' + i, name: n, cat: 'Personal', category: 'Personal', mode: 'Online', status: 'active', createdAt: Date.now() })); renderAll(); });
  const mic = w < 700 ? '#mVmMic' : '#tVmMic';
  if (w < 700) await p.click('#mMore, #mTools .m-more', { timeout: 500 }).catch(() => {});
  const say = async t => { await p.evaluate(t => { window.__say = t; }, t); await p.evaluate(m => document.querySelector(m).click(), mic); await p.waitForTimeout(500); };
  const bub = () => g(() => document.getElementById('vmBubble').textContent);
  await say('students');                   ok(await g(() => document.getElementById('view-students').classList.contains('active')), w + ' a normal command still works ("students")', await bub());
  await say('ananaya');                    ok(await g(() => document.getElementById('gsearch').value === 'ananaya') && /Searching/.test(await bub()), w + ' unknown words become a search ("ananaya")', await bub());
  ok(await g(() => [...document.querySelectorAll('#gsearchResults .res b')].some(x => x.textContent === 'Ananya Iyer')), w + ' and the spelling-forgiving results show Ananya Iyer');
  await p.screenshot({ path: '/tmp/gs/voice-' + w + '.png' });
  await g(() => { go('dashboard'); document.getElementById('gsearch').value = ''; });
  await say('payments tab');               ok(await g(() => document.getElementById('view-earnings').classList.contains('active')) && /Opening/.test(await bub()), w + ' "payments tab" opens Earnings directly', await bub());
  await g(() => go('dashboard'));
  await say('notation library page');      ok(await g(() => document.getElementById('view-studio').classList.contains('active')), w + ' "notation library page" opens the Studio notation library');
  await say('zzzzqqq');                    ok(/Didn.t catch/.test(await bub()), w + ' nonsense still says it did not catch it', await bub());
  ok(errs.length === 0, w + ' no page errors', errs);
  await p.close(); }
 await b.close(); process.exit(bad); })();

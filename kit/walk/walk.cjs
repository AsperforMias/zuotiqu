// 自动走查：两种浏览器内核、电脑和手机两种宽度，从第一题走到确认。用法：node kit/walk/walk.cjs <选择器目录>
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), ctl = require('../ctl.js'), { driver, open } = require('./driver.cjs'), { load } = require('../load.js');
const o = ctl.args(process.argv.slice(2)), DIR = o._[0]; if (!DIR || o.help) { console.log('用法：node kit/walk/walk.cjs <选择器目录> [--port 47732] [--one] [--engine both|chromium|webkit] [--size both|1440|390] [--playwright 目录] [--shots 目录]'); process.exit(DIR ? 0 : 1); }
const { root, P } = load(DIR), HOME = P.port || 47730, PORT = +o.port || HOME + 2, ENGINES = !o.engine || o.engine === 'both' ? ['chromium', 'webkit'] : [o.engine], SIZES = !o.size || o.size === 'both' ? [1440, 390] : [+o.size], SHOTS = path.resolve(o.shots || path.join(root, '.run/shots')), KERNEL = { chromium: 'Chrome 内核', webkit: 'Safari 内核' };

const FORMAL = ['answers.json', 'answers.md'].map(f => path.join(root, 'answers', f)), sums = () => FORMAL.map(f => fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : '没有').join(' ');

async function walk(pw, engine, W, port) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'picker-walk-')), copy = { _: [root], port, out, quiet: true }, URL_ = `http://127.0.0.1:${port}/`, lines = [], bad = new Set(), t0 = Date.now(), sm = W < 600; let no = 0, mute = false, b, mine = false; // mine：这份副本是不是自己开成功的，只有它才由自己关
  const ok = (v, what) => { if (!v) { no++; lines.push('  没过 ' + what); } return v; }, answers = () => JSON.parse(fs.readFileSync(path.join(out, 'answers.json'), 'utf8'));
  try {
    b = await open(pw, engine); await ctl.start(copy); mine = true;
    const c = await b.newContext({ viewport: { width: W, height: sm ? 844 : 900 }, hasTouch: sm }), p = await c.newPage(); p.setDefaultTimeout(30000);
    const err = s => { if (!mute) bad.add(s.slice(0, 260)); };
    p.on('pageerror', e => err('报错 ' + e.message)); p.on('console', m => m.type() === 'error' && err('控制台 ' + m.text())); p.on('response', r => r.status() >= 400 && err(`${r.status()} ${r.url()}`)); p.on('request', r => { if (!r.url().startsWith(URL_) && !/^(data|blob|about):/.test(r.url())) err('对外请求 ' + r.url()); });
    const up = async () => { await p.waitForFunction(() => window.Picker && Picker.up(), null, { timeout: 40000 }); await p.waitForTimeout(90); }, saved = async () => { await p.waitForFunction(() => Picker.idle()); };
    const click = async s => { await p.locator(s).first().click(); await up(); }, S = f => p.evaluate(f), cur = () => S(() => Picker.S.cur), one = i => answers().results.find(r => r.id === i), shot = n => p.screenshot({ path: path.join(SHOTS, `${engine}-${W}-${n}.png`) }), frame = () => p.frames().find(f => f.name() === 'pick-a');
    // 页面上真的写着外壳要的那些标记
    const worn = async what => { const want = await S(() => Picker.panes[0].want.attrs), miss = await frame().evaluate(w => Object.entries(w).filter(([k, v]) => (k.startsWith('--') ? document.documentElement.style.getPropertyValue(k).trim() : document.documentElement.getAttribute(k)) !== v).map(([k]) => k), want); ok(!miss.length, `${what}：页面没跟上 ${miss.join('、')}`); return want; };
    const wide = async (what, noPage) => { const n = await S(() => document.documentElement.scrollWidth - innerWidth), m = noPage ? 0 : await frame().evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(n <= 1 && m <= 1, `${what}：横着溢出 外壳 ${n} 页面 ${m}`); };
    const slide = (sel, v) => p.locator(sel).first().evaluate((e, v) => { e.value = v; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); }, String(v)).then(() => p.waitForTimeout(30));

    async function options(q) {
      const seen = new Set(), sel = q.type === 'multi' ? 'tick' : 'pick', before = await S(() => Picker.P.view(Picker.S, Picker.P.Q(Picker.S.cur)));
      for (const x of q.opts) { await click(`[data-${sel}="${x.id}"]`); seen.add(JSON.stringify([await worn(`${q.id} 选 ${x.id}`), await S(() => Picker.panes[0].want.url)])); if (sel === 'pick') await wide(`${q.id} 选 ${x.id}`); }
      ok(seen.size === q.opts.length || q.type === 'multi' && seen.size > 1, `${q.id}：有选项点了没有变化`);
      if (sel === 'tick') { const now = await S(() => Picker.P.view(Picker.S, Picker.P.Q(Picker.S.cur))); for (const x of q.opts.map(x => x.id).filter(x => now.includes(x) && !before.includes(x))) await click(`[data-tick="${x}"]`); for (const x of before) if (!(await S(() => Picker.P.view(Picker.S, Picker.P.Q(Picker.S.cur)))).includes(x)) await click(`[data-tick="${x}"]`); return; }
      await click('[data-mark="like"]'); ok(await p.locator('[data-mark="like"][aria-pressed="true"]').count(), `${q.id}：喜欢没标上`);
      if (!sm) { await click('[data-do="cmp"]'); ok(await p.locator('.pane').count() === 2 && await S(() => { const [a, b] = Picker.panes.map(p => JSON.stringify([p.want.attrs, p.want.url])); return a !== b; }), `${q.id}：并排的两边一样`); await shot(`${q.id}-并排`); await click('[data-do="cmp"]'); }
    }
    async function controls(q) {
      const list = await S(() => [...document.querySelectorAll('[data-sw],[data-sl],[data-col]')].map(e => e.dataset.sw || e.dataset.sl || e.dataset.col));
      for (const id of list) {
        const k = P.ctl(P.Q(q.id), id);
        if (k.type === 'switch') { const a = JSON.stringify(await worn(id)); await click(`[data-sw="${id}"]`); ok(JSON.stringify(await worn(id)) !== a, `${q.id} ${k.name}：开关没有变化`); await click(`[data-sw="${id}"]`); }
        else if (k.type === 'slider') { const l = []; for (const v of [k.min, k.max]) { await slide(`[data-sl="${id}"]`, v); l.push(JSON.stringify(await worn(`${q.id} ${k.name} ${v}`))); await wide(`${q.id} ${k.name} ${v}`); } ok(l[0] !== l[1], `${q.id} ${k.name}：两头一样`); await slide(`[data-sl="${id}"]`, P.first(q, k)); }
        else {
          const clear = async at => { const v = await p.evaluate(id => { const { P, S } = Picker, q = P.Q(S.cur), c = P.ctl(q, id); return P.checks(q, c, P.val(S, q, c)); }, id); ok(v.every(x => x.ok), `${q.id} ${k.name} ${at}：拖到了看不清的地方`); await worn(`${q.id} ${k.name} ${at}`); };
          const ring = p.locator(`[data-ring="${id}"]`);
          if (await ring.count()) { await ring.scrollIntoViewIfNeeded(); const r = await ring.boundingBox(), at = d => [r.x + r.width / 2 + 44 * Math.sin(d * Math.PI / 180), r.y + r.height / 2 - 44 * Math.cos(d * Math.PI / 180)], h = P.first(q, k).h; await p.mouse.move(...at(h)); await p.mouse.down(); for (let d = 0; d <= 360; d += 30) { await p.mouse.move(...at(h + d)); if (d % 90 === 0) await clear(`转到 ${d}`); } await p.mouse.up(); await p.locator(`[data-back="${id}"]`).click(); }
          for (const a of await S(() => [...document.querySelectorAll('.tr')].map(e => [e.dataset.ax, e.min, e.max]))) if (a[0].startsWith(id + ' ')) for (const v of [a[1], a[2]]) { await slide(`[data-ax="${a[0]}"]`, v); await clear(a[0] + ' ' + v); }
          await shot(`${q.id}-拖到头`); await click(`[data-back="${id}"]`);
        }
      }
      await saved();
    }
    async function hands(q) {
      const d = q.try.drag;
      if (d) {
        if (d.opt) await click(`[data-pick="${d.opt}"]`); const n = await S(() => Picker.S.tried[Picker.S.cur] || 0), a = await frame().locator(d.from).first(); await a.scrollIntoViewIfNeeded(); const goal = d.to && frame().locator(d.to).first(), r = await a.boundingBox(), t = goal && await goal.count() ? await goal.boundingBox() : null, k = await S(() => Picker.panes[0].f.getBoundingClientRect().width / Picker.panes[0].f.clientWidth);
        const x = r.x + Math.min(24, r.width / 4), y = r.y + Math.min(r.height / 2, 60), X = t ? t.x + t.width / 2 : Math.min(x + (d.dx || 0) * k, W - 6), Y = t ? t.y + t.height / 2 : y;
        // 落点要在屏幕里看得到：用户也只能拖到看得见的地方
        const seen = !d.to || t && await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.name === 'pick-a', [X, Y]); if (!seen) { await shot(`${q.id}-拖不到`); ok(false, t ? `${q.id}：要拖到的 ${d.to} 不在屏幕里（宽 ${W}），用 pages[].scroll 让页面打开就滚到它，或换一个看得见的` : `${q.id}：要拖到的 ${d.to} 没有或藏着；只认第一个，有藏着的就写成 ${d.to}:visible`); }
        else { await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x + (X - x) * i / 8, y + (Y - y) * i / 8); await shot(`${q.id}-拖着`); await p.mouse.up();
        ok(await p.waitForFunction(n => (Picker.S.tried[Picker.S.cur] || 0) > n, n, { timeout: 4000 }).then(() => 1, () => 0), `${q.id}：拖了没有反应`); }
      }
      if (q.try.slow) { await click('[data-slow]'); await shot(`${q.id}-网慢`); await click('[data-slow]'); } if (q.try.reset !== false) { await click('[data-do="reset"]'); }
    }

    await p.goto(URL_); await up(); let n = 0; const went = [];
    for (; n < P.list.length + 3; n++) {
      const i = await cur(); if (i === 'end') break; const q = P.Q(i); went.push(i); if (q.theme) ok(await S(() => Picker.ui.mode) === q.theme, `${i}：没有自动换到该看的亮暗`);
      if (n === 0) { // 都不行、写一句、先按我写的改
        await click('[data-do="none"]'); await p.fill('#note', '都差一点'); await p.waitForTimeout(500); await saved(); ok(one(i).status === 'none' && one(i).note === '都差一点', '都不行和那句话没存上'); await click('[data-do="early"]'); await saved(); ok(answers().status === 'early', '「先按我写的改」没存上'); await click('[data-do="none"]'); await saved(); ok(one(i).status === 'open' && one(i).noteWhenNone === '都差一点', '取消「都不行」后那句话没收起来');
      }
      if (q.opts.length) await options(q); if (q.try) await hands(q); if (q.controls.length) await controls(q);
      for (const g of q.pages.length > 1 ? [...q.pages.slice(1), q.pages[0]] : []) { await click(`[data-page="${g}"]`); await worn(`${i} 看 ${g}`); await wide(`${i} 看 ${g}`); }
      if (!sm && n === 0) { await click('[data-dev="phone"]'); await shot(`${i}-手机宽`); await click('[data-dev="pc"]'); }
      await shot(`${String(n + 1).padStart(2, '0')}-${i}`);
      if (n === 1) { // 回上一题换着看，没点「就选」就走：要问一句
        await click('[data-do="ok"]'); while (await cur() !== P.list[0].id) await click('[data-do="prev"]'); const f = P.list[0]; if (await cur() === f.id && f.opts.length && f.type !== 'multi') { const was = await S(() => Picker.S.a[Picker.S.cur].pick), to = f.opts.find(x => x.id !== was).id; await click(`[data-pick="${to}"]`); await p.locator(`[data-go="${i}"]`).click(); ok(await p.locator('#ask').evaluate(e => e.open), '改主意没有问一句'); await click('[data-ask="take"]'); await saved(); ok(one(f.id).picked[0] === to, '换成新的没存上'); } if (await cur() !== i) await click(`[data-go="${i}"]`);
        await p.reload(); await up(); ok(await cur() === i && one(i).status === 'picked', '刷新后没接上');
      }
      await click('[data-do="ok"]'); await saved(); ok(one(i).status === 'picked', `${i}：选了没存上`);
    }
    ok(await cur() === 'end', '没走到总结'); await up(); await wide('总结'); if (!sm) ok(await p.locator('.pane').count() === 2, '总结没有亮暗并排'); ok(!/还没选/.test(await p.locator('#strip').innerText()), '总结里有没答的'); await shot('90-总结');
    // 依赖：把前面的答案改掉，后面那题要变成用不上，再改回来
    const dep = P.list.find(q => q.when && Object.keys(q.when).every(k => P.Q(k)?.opts.length)); if (dep) { const [k, want] = Object.entries(dep.when)[0], f = P.Q(k), pick = one(k).picked; await click(`[data-edit="${k}"]`); if (f.type === 'multi') for (const x of pick.filter(x => [].concat(want).includes(x))) await click(`[data-tick="${x}"]`); else await click(`[data-pick="${f.opts.find(x => ![].concat(want).includes(x.id)).id}"]`); await click('[data-do="ok"]'); await saved(); ok(one(dep.id).status === 'skipped' && await cur() === 'end', `${dep.id}：前面改了，它没有变成用不上`); await click(`[data-go="${dep.id}"]`); await shot('91-用不上'); await click(`[data-go="${k}"]`); for (const x of f.type === 'multi' ? pick.filter(x => [].concat(want).includes(x)) : pick) await click(`[data-${f.type === 'multi' ? 'tick' : 'pick'}="${x}"]`); await click('[data-do="ok"]'); if (await cur() !== 'end') await click('[data-go="end"]'); await saved(); ok(one(dep.id).status === 'picked', `${dep.id}：改回来以后答案丢了`); }
    // 断了再连：写明没存上，恢复后补存
    mute = true; await p.route('**/__pick/state', r => r.abort()); await p.fill('#note', '断线时写的'); await p.waitForTimeout(700); ok(await p.locator('.off').isVisible(), '断线时没说没存上'); await p.unroute('**/__pick/state'); await p.waitForFunction(() => Picker.idle(), null, { timeout: 8000 }); mute = false; ok(answers().note === '断线时写的', '恢复后没补存');
    await click('[data-do="done"]'); await saved(); ok(answers().status === 'confirmed', '确认没存上');
    await ctl.stop(copy); mine = false; await ctl.start(copy); mine = true; await p.reload(); await up(); ok(await cur() === 'end' && answers().status === 'confirmed' && /存好了/.test(await p.locator('.now').innerText()), '关掉重开没接上'); lines.unshift(`  走了 ${went.join(' → ')} → 总结 → 确认`);
  } catch (e) { if (e.missing) return { missing: `${KERNEL[engine]} 打不开：${e.message}` }; no++; lines.push('  断了：' + e.message.slice(0, 700)); } finally { await b?.close().catch(() => {}); if (mine) await ctl.stop(copy).catch(e => { no++; lines.push('  副本没关掉：' + e.message); }); fs.rmSync(out, { recursive: true, force: true }); }
  return { no: no + bad.size, text: [`${KERNEL[engine]} ${W}：${no ? no + ' 处没过' : '全过'}，报错 ${bad.size} 条，${((Date.now() - t0) / 1000).toFixed(0)} 秒`, ...lines, ...[...bad].slice(0, 10).map(x => '  ' + x)].join('\n') };
}

(async () => {
  const pw = driver(o.playwright, root); if (!pw) { console.log('没找到浏览器驱动（playwright-core），没有自动走查。\n已经装过的，用 --playwright <它所在的目录> 或环境变量 PICKER_PLAYWRIGHT 指过去；没有就照下面手工走一遍。\n\n' + fs.readFileSync(path.join(__dirname, 'manual.md'), 'utf8')); process.exitCode = 2; return; }
  // 每一趟各用一份副本、一个端口（从 --port 往后数）；--one 一趟接一趟，只用 --port 一个端口、一次只开一个浏览器。电脑空着就一起走；忙的时候两种内核同时、宽度一个接一个，不和别的程序抢
  const jobs = ENGINES.map((e, i) => SIZES.map((W, k) => ({ e, W, port: o.one ? PORT : PORT + i * SIZES.length + k }))), lost = new Set(), go = async j => { if (lost.has(j.e)) return; const r = await walk(pw, j.e, j.W, j.port); if (r.missing) { if (!lost.has(j.e)) console.log(r.missing); lost.add(j.e); return; } no += r.no; console.log(r.text); };
  // 先看清每个端口：是正式那份、是别人开着的，就一趟也不走，什么都不停
  const busy = async n => { if (!(n > 1023 && n < 65536)) return `${n} 不能用，端口要在 1024 到 65535 之间`; if (n === HOME) return `${n} 是正式那份的端口`; const x = await ctl.health(n); return !x.up ? '' : x.app !== 'zuotiqu' || x.root !== root ? `${n} 被别的程序占着` : ctl.same(x.out, path.join(root, 'answers')) ? `${n} 上开着正式那份` : `${n} 上开着一份副本，答案在 ${x.out}`; };
  const ports = [...new Set(jobs.flat().map(j => j.port))], clash = (await Promise.all(ports.map(busy))).filter(Boolean);
  if (clash.length) { let n = HOME + 2; while (n < HOME + 60 && (await Promise.all(ports.map((_, i) => busy(n + i)))).some(Boolean)) n++; console.error(`没有走查，也没有停任何东西：\n- ${clash.join('\n- ')}\n要用 ${ports.length} 个端口，换一段：--port ${n}`); process.exitCode = 1; return; }
  fs.mkdirSync(SHOTS, { recursive: true }); const before = sums(), h = await ctl.health(HOME); let no = 0;
  await Promise.all((o.one ? [jobs.flat()] : os.cpus().length >= 8 && os.loadavg()[0] < os.cpus().length / 2 ? jobs.flat().map(j => [j]) : jobs).map(async l => { for (const j of l) await go(j); }));
  const same = sums() === before, live = h.app === 'zuotiqu' && h.root === root; if (!same && !live) no++;
  console.log(same ? '正式答案没变' : live ? '正式答案变了：正式那份正开着，走查期间有人在上面选。走查脚本只写自己的副本' : '没过 正式答案变了'); console.log('截图在 ' + SHOTS);
  if (lost.size) console.log('有内核没走，不算走完，缺的那种照 kit/walk/manual.md 手工走'); process.exitCode = no ? 1 : lost.size ? 2 : 0;
})();

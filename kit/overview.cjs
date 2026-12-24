// 总览图：一道题的每个选项一列，上排亮色、下排暗色，最下面接「没放进来的」那一页。
// 用法：node kit/overview.cjs <选择器目录> [--question 题id] [--left-out 页面id] [--port 47737] [--playwright 目录] [--shot 总览图.png]
const fs = require('fs'), path = require('path'), os = require('os'), ctl = require('./ctl.js'), { load } = require('./load.js'), { driver, open } = require('./walk/driver.cjs');
(async () => {
  const o = ctl.args(process.argv.slice(2)); if (!o._[0]) throw Error('要写选择器目录');
  const { root, P } = load(o._[0]), qs = P.list.filter(q => q.question === (o.question || P.list[0].question) && q.opts.length); if (!qs.length) throw Error('没有这道题，或者它没有选项');
  const pw = driver(o.playwright, root); if (!pw) throw Error('没找到浏览器驱动（playwright-core），用 --playwright 指过去');
  const S = P.seed(), page = P.page(qs[0].pages[0]), left = P.page(o['left-out'] || 'left-out'), shot = path.resolve(o.shot || path.join(root, '../drafts/总览图.png'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'picker-overview-')), copy = { _: [root], port: +o.port || (P.port || 47730) + 7, out, quiet: true }; let mine = false, b;
  try {
    b = await open(pw, 'chromium'); await ctl.start(copy); mine = true; const from = `http://127.0.0.1:${copy.port}`;
    const snap = async (at, m, x) => {
      const { attrs, base } = P.marks(S, m, { live: x ? Object.fromEntries(qs.map(q => [q.id, x])) : {} }), p = await b.newPage({ viewport: { width: 1440, height: x ? 900 : 200 } });
      await p.goto(from + base + at.url, { referer: from + '/__pick/' }); if (at.ready) await p.waitForSelector(at.ready, { state: 'attached', timeout: 10000 });
      await p.evaluate(([t, m, attrs]) => { const e = document.documentElement; for (const [k, v] of Object.entries(attrs)) k.startsWith('--') ? e.style.setProperty(k, v) : e.setAttribute(k, v); if (t.attr === 'class') { e.classList.toggle(t.dark, m === 'dark'); if (t.light) e.classList.toggle(t.light, m === 'light'); } else e.setAttribute(t.attr, t[m]); }, [P.theme, m, attrs]);
      await p.waitForTimeout(250); const d = (await p.screenshot({ fullPage: !x })).toString('base64'); await p.close(); return `<img src="data:image/png;base64,${d}">`;
    };
    const cols = []; for (const [i, x] of qs[0].opts.entries()) cols.push(`<div><h2>第 ${i + 1} 个</h2>${await snap(page, 'light', x.id)}${await snap(page, 'dark', x.id)}</div>`);
    const p = await b.newPage({ viewport: { width: 520 * cols.length + 48, height: 200 } });
    await p.setContent(`<style>body{margin:24px;font:26px/1.5 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;background:#fff;color:#1b2027}div.g{display:grid;grid-template-columns:repeat(${cols.length},1fr);gap:16px}img{display:block;width:100%;border:1px solid #cccccc}h2{margin:0 0 8px;font-size:28px}.l img{width:1440px;margin-top:24px}</style><div class="g">${cols.join('')}</div><div class="l">${left ? await snap(left, 'light') : ''}</div>`);
    fs.mkdirSync(path.dirname(shot), { recursive: true }); await p.screenshot({ path: shot, fullPage: true }); console.log('总览图在 ' + shot + (left ? '' : '\n没有叫 left-out 的页面，「没放进来的」表要另外接上'));
    if (!P.Q(qs[0].id).fixed && qs[0].opts.length) console.log(`题 ${qs[0].question} 没写 fixed: true，选择器会另外打乱，顺序会和这张图对不上`);
  } finally { await b?.close().catch(() => {}); if (mine) await ctl.stop(copy); fs.rmSync(out, { recursive: true, force: true }); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });

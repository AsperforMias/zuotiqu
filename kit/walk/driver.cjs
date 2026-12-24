const path = require('path'), { createRequire } = require('module');
// 浏览器驱动不随包带：依次找 --playwright、环境变量、当前目录、选择器目录
exports.driver = (dir, root) => {
  const said = dir || process.env.PICKER_PLAYWRIGHT;
  for (const d of [said, process.cwd(), root].filter(Boolean)) for (const f of [() => require(path.resolve(d)), ...['playwright-core', 'playwright'].flatMap(n => [() => require(path.resolve(d, n)), () => createRequire(path.resolve(d, 'x.js'))(n)])]) { try { const m = f(); if (m?.chromium) return m; } catch { /* 换下一处 */ } }
  return null;
};
exports.open = async (pw, engine) => {
  const ways = engine === 'webkit' ? [{}] : [{}, { channel: 'chromium-headless-shell' }, { channel: 'chrome' }, { channel: 'msedge' }]; let why;
  for (const w of ways) try { return await pw[engine].launch(w); } catch (e) { why = e; } throw Object.assign(Error(String(why.message).split('\n')[0]), { missing: true });
};

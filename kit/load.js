// 读题目目录：questions.js 和它指到的页面、样式、脚本
const fs = require('fs'), path = require('path'), vm = require('vm');
require('./core.js');
exports.load = dir => {
  const root = fs.realpathSync(dir), file = path.join(root, 'questions.js'); if (!fs.existsSync(file)) throw Error(`${root} 里没有 questions.js`);
  const box = { console }; box.globalThis = box; vm.runInNewContext(fs.readFileSync(file, 'utf8'), box, { filename: file });
  if (!box.PICKER) throw Error('questions.js 里没有写 globalThis.PICKER = { … }');
  const raw = JSON.parse(JSON.stringify(box.PICKER)), P = globalThis.PickerCore.prepare(raw), site = P.site;
  if (site.proxy) { const u = new URL(site.proxy); if (u.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)) throw Error('site.proxy 只能写本机的 http 地址'); }
  const dirOf = site.dir && path.resolve(root, site.dir); if (dirOf && !fs.existsSync(dirOf)) throw Error(`site.dir 不存在：${dirOf}`);
  for (const k of ['css', 'adapter']) if (site[k] && !fs.existsSync(path.join(root, site[k]))) throw Error(`site.${k} 不存在：${site[k]}`);
  return { root, P, raw, site: { ...site, dir: dirOf && fs.realpathSync(dirOf) } };
};

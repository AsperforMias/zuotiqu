// 选择器的服务。只监听 127.0.0.1，不连外网。用法：node server.js <题目目录> <端口> <答案目录>
const http = require('http'), net = require('net'), fs = require('fs'), path = require('path'), { load } = require('./load.js');
const [, , TOPIC, port, out] = process.argv, { root, P, raw, site } = load(TOPIC), PORT = +port || P.port || 47730, HOST = `127.0.0.1:${PORT}`, OUT = path.resolve(out || path.join(root, 'answers')), FILE = path.join(OUT, 'answers.json');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', wasm: 'application/wasm' };
const z = n => String(n).padStart(2, '0'), now = () => { const d = new Date(); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };
const write = (f, s) => { f = path.join(OUT, f); fs.writeFileSync(f + '.tmp', s); fs.renameSync(f + '.tmp', f); };

/* —— 答案 —— */
let doc = null;
function read() {
  if (doc && !fs.existsSync(FILE)) doc = null;
  if (!doc && fs.existsSync(FILE)) { try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (d.topic?.id !== P.id || !d.state?.id) throw Error('不是这个选择器的答案'); doc = { state: P.mend(d.state), history: Array.isArray(d.history) ? d.history : [] }; } catch (e) { console.error('旧答案读不了，改名留底：' + e.message); fs.renameSync(FILE, `${FILE}.读不了-${Date.now()}`); } }
  if (!doc) { doc = { state: P.seed(), history: [] }; save(); }
  return doc;
}
const one = s => String(s).replace(/\s+/g, ' ').trim(), STATUS = { answering: '还没点最后的确认', early: '**没答完，先处理他写的话**', confirmed: '**已确认**' };
function save() {
  const S = doc.state, r = P.result(S); doc.history = doc.history.slice(-3000);
  write('answers.json', JSON.stringify({ topic: { id: P.id, title: P.title }, updated: now(), ...r, order: S.order, state: S, history: doc.history }, null, 1));
  const line = x => `- ${x.title} ${x.status === 'open' ? '还没选' : `**${P.said(S, P.Q(x.id))}**`}${x.from.length ? `（出处：${x.from.join('；')}）` : ''}${x.tried !== undefined ? `，亲手试了 ${x.tried} 次` : ''}${x.liked.length ? `。喜欢：${x.liked.join('、')}` : ''}${x.disliked.length ? `。不要：${x.disliked.join('、')}` : ''}${x.note ? `。用户写：「${one(x.note)}」` : ''}${x.noteWhenNone ? `（中间选过「都不行」，当时写：「${one(x.noteWhenNone)}」）` : ''}`;
  write('answers.md', `# ${P.title}：选择结果\n\n更新：${now()}　${STATUS[r.status]}\n\n${r.results.map(line).join('\n')}${S.note ? `\n- 最后用户写：「${one(S.note)}」` : ''}\n\n写到页面上的标记和颜色在 answers.json 的 marks 里。\n\n## 修改记录\n\n${doc.history.map(h => `- ${h.at} ${one(h.what)}`).join('\n') || '还没有。'}\n`);
}

/* —— 发文件 —— */
const send = (res, code, body, type = 'application/json; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(body); };
const file = (res, f, edit) => fs.readFile(f, (e, d) => e ? send(res, 404, '没有这个文件', MIME.txt) : send(res, 200, edit ? edit(String(d)) : d, MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'));
const TAGS = `<script src="/__pick/site.js"></script><script src="/__pick/inject.js"></script>${site.adapter ? '<script src="/__pick/adapter.js"></script>' : ''}${site.css ? '<link rel="stylesheet" href="/__pick/site.css">' : ''}`;
// 插在 <head> 最前面；没有 <head> 就插在 <html> 后面，再没有就放最前
const inject = s => /<head[^>]*>/i.test(s) ? s.replace(/<head[^>]*>/i, m => m + TAGS) : /<html[^>]*>/i.test(s) ? s.replace(/<html[^>]*>/i, m => m + TAGS) : TAGS + s;
const inside = f => f === site.dir || f.startsWith(site.dir + path.sep);
function local(res, p) {
  let f = path.join(site.dir, path.normalize(p)); if (!inside(f)) return send(res, 404, '没有这个文件', MIME.txt);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f) && site.spa && !path.extname(p)) f = path.join(site.dir, site.spa);
  if (!fs.existsSync(f) || !inside(fs.realpathSync(f))) return send(res, 404, '没有这个文件', MIME.txt);
  return file(res, f, /\.html?$/i.test(f) ? inject : null);
}
/* —— 套正在跑的本地项目：原样转发，只在网页里插一行 —— */
const up = site.proxy && new URL(site.proxy), upOpt = up && { host: up.hostname.replace(/[[\]]/g, ''), port: +up.port || 80 };
const fwd = req => { const h = { ...req.headers, host: up.host, 'accept-encoding': 'identity' }; if (h.origin) h.origin = up.origin; if (h.referer) h.referer = h.referer.replace(`http://${HOST}`, up.origin); return h; };
function proxy(req, res) {
  const r = http.request({ ...upOpt, method: req.method, path: req.url, headers: fwd(req) }, x => {
    const h = { ...x.headers }; for (const k of ['x-frame-options', 'content-security-policy', 'content-security-policy-report-only', 'strict-transport-security']) delete h[k];
    if (h.location) h.location = h.location.replace(up.origin, `http://${HOST}`);
    if (!/^text\/html/.test(h['content-type'] || '') || req.method === 'HEAD' || x.statusCode === 304) { res.writeHead(x.statusCode, h); return x.pipe(res); }
    const l = []; x.on('data', d => l.push(d)); x.on('end', () => { const b = Buffer.from(inject(Buffer.concat(l).toString('utf8'))); delete h['transfer-encoding']; delete h.etag; h['content-length'] = b.length; h['cache-control'] = 'no-store'; res.writeHead(x.statusCode, h); res.end(b); });
  });
  r.on('error', () => res.headersSent ? res.destroy() : send(res, 502, `项目的本地服务没有回应：${up.origin}`, MIME.txt)); req.pipe(r);
}

const server = http.createServer((req, res) => {
  if (req.headers.host === `localhost:${PORT}`) { res.writeHead(302, { location: `http://${HOST}/__pick/` }); return res.end(); }
  if (req.headers.host !== HOST) return send(res, 403, '{}');
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(res, 400, '{}'); }
  if (p === '/' && req.headers['sec-fetch-dest'] !== 'iframe' && !req.headers.referer) { res.writeHead(302, { location: '/__pick/' }); return res.end(); }
  if (!p.startsWith('/__pick/')) { if (site.proxy) return proxy(req, res); return req.method === 'GET' || req.method === 'HEAD' ? local(res, p) : send(res, 405, '{}'); }
  p = p.slice(7);
  if (p === '/health') return send(res, 200, JSON.stringify({ app: 'zuotiqu', topic: P.id, root, out: OUT, pid: process.pid }));
  if (p === '/state' && req.method === 'GET') { try { return send(res, 200, JSON.stringify({ state: read().state })); } catch (e) { console.error(e); return send(res, 500, '{}'); } }
  if (p === '/state' && req.method === 'PUT') {
    if (req.headers.origin !== 'http://' + HOST || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, '{}');
    const l = []; let n = 0; req.on('data', d => { n += d.length; if (n > 1e6) req.destroy(); else l.push(d); });
    req.on('end', () => { try {
      const { state: S, events } = JSON.parse(Buffer.concat(l).toString('utf8')); if (!P.valid(S)) return send(res, 400, '{}');
      read(); if (S.id !== doc.state.id || S.rev !== doc.state.rev) return send(res, 409, '{}');
      S.rev++; doc.state = S; doc.history.push(...(Array.isArray(events) ? events : []).slice(0, 300).map(e => ({ at: String(e.at), what: String(e.what) }))); save(); send(res, 200, JSON.stringify({ rev: S.rev }));
    } catch (e) { console.error(e); send(res, 400, '{}'); } }); return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '{}');
  if (p === '/questions.js') return send(res, 200, `globalThis.PICKER_RAW = ${JSON.stringify({ ...raw, site: { dir: 'x' } }).replace(/</g, '\\u003c')};`, MIME.js);
  if (p === '/site.js') return send(res, 200, `window.pickSite = ${JSON.stringify({ theme: P.theme, keys: P.keys }).replace(/</g, '\\u003c')};`, MIME.js);
  if (p === '/adapter.js' && site.adapter) return file(res, path.join(root, site.adapter));
  if (p === '/site.css' && site.css) return file(res, path.join(root, site.css));
  if (p === '/core.js' || p === '/inject.js') return file(res, path.join(__dirname, p));
  if (p === '/') return file(res, path.join(__dirname, 'shell/index.html'), s => s.replace(/<title>.*?<\/title>/, () => `<title>${P.title.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;')}</title>`));
  if (/^\/shell\.(css|js)$/.test(p)) return file(res, path.join(__dirname, 'shell', p));
  send(res, 404, '没有这个文件', MIME.txt);
});
// 开发服务的热更新走长连接，也原样转
server.on('upgrade', (req, sock, head) => {
  if (!site.proxy || req.headers.host !== HOST || req.headers.origin && req.headers.origin !== 'http://' + HOST) return sock.destroy();
  const s = net.connect(upOpt.port, upOpt.host, () => { s.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries({ ...req.headers, host: up.host, ...(req.headers.origin && { origin: up.origin }) }).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`); if (head.length) s.write(head); s.pipe(sock).pipe(s); });
  s.on('error', () => sock.destroy()); sock.on('error', () => s.destroy());
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `端口 ${PORT} 被占着` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => { read(); console.log(`http://${HOST}/ 进程号 ${process.pid}`); });

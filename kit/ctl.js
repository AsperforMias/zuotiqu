// 开和关。start.sh、stop.sh 都走这里。只动自己记下的进程号
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const nap = ms => new Promise(r => setTimeout(r, ms)), say = (s, code = 0) => { console[code ? 'error' : 'log'](s); process.exitCode = code; };
exports.args = argv => { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const m = /^--([\w-]+)(?:=(.*))?$/.exec(argv[i]); if (!m) o._.push(argv[i]); else o[m[1]] = m[2] ?? (['fresh', 'help', 'one'].includes(m[1]) ? true : argv[++i]); } return o; };
const get = (port, p) => new Promise(ok => { const r = http.get({ host: '127.0.0.1', port, path: p, timeout: 1500 }, x => { let b = ''; x.setEncoding('utf8'); x.on('data', d => b += d); x.on('end', () => { try { ok({ up: true, ...JSON.parse(b) }); } catch { ok({ up: true }); } }); }); r.on('error', () => ok({ up: false })); r.on('timeout', () => { r.destroy(); ok({ up: true }); }); });
exports.health = port => get(port, '/__pick/health');
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// 同一个目录的不同写法（软链接、相对路径）算同一个
const real = p => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
exports.same = (a, b) => !!a && !!b && real(a) === real(b);
function setup(o) {
  const dir = o._[0]; if (!dir || !fs.existsSync(dir)) throw Error('要写选择器目录，例如：sh kit/start.sh <题目>/picker');
  const { root, P } = require('./load.js').load(dir), port = +(o.port || P.port || 47730); if (!(port > 1023 && port < 65536)) throw Error('端口要在 1024 到 65535 之间');
  const run = path.join(root, '.run'); return { root, P, port, out: path.resolve(o.out || path.join(root, 'answers')), run, pid: path.join(run, port + '.pid'), log: path.join(run, port + '.log'), url: `http://127.0.0.1:${port}/` };
}
exports.start = async o => {
  const log = o.quiet ? () => {} : console.log, t = setup(o), h = await exports.health(t.port);
  if (h.app === 'zuotiqu' && h.root === t.root) { if (o.fresh) throw Error('正开着，先关掉再从头开始'); if (!exports.same(h.out, t.out)) throw Error(`端口 ${t.port} 上已经开着这个选择器，但答案存在 ${h.out}。换个端口，或先关掉`); log(`${t.url} 已经在跑，进程号 ${h.pid}`); return { ...t, id: h.pid, old: true }; }
  if (h.up) throw Error(`端口 ${t.port} 被别的程序占着，没有开。换一个：--port ${t.port + 1}`);
  if (o.fresh) { const d = new Date(), tag = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-'); for (const f of ['answers.json', 'answers.md']) { const a = path.join(t.out, f); if (fs.existsSync(a)) { const b = a.replace(/(\.\w+)$/, `-旧-${tag}$1`); fs.renameSync(a, b); log('旧答案留在 ' + b); } } }
  fs.mkdirSync(t.out, { recursive: true }); t.out = real(t.out); fs.mkdirSync(t.run, { recursive: true }); const fd = fs.openSync(t.log, 'w');
  // detached：终端关掉后服务还在。真开起来了才记进程号，没开成功的只收拾自己刚开的这个，不动别人的记录
  const c = spawn(process.execPath, [path.join(__dirname, 'server.js'), t.root, String(t.port), t.out], { detached: true, stdio: ['ignore', fd, fd] }); fs.closeSync(fd); c.unref();
  for (let i = 0; i < 50; i++) { if ((await exports.health(t.port)).pid === c.pid) { fs.writeFileSync(t.pid, `${c.pid}\n${t.out}\n`); log(`${t.url} 开好了，进程号 ${c.pid}\n答案存在 ${t.out}`); return { ...t, id: c.pid }; } if (!alive(c.pid)) break; await nap(120); }
  if (alive(c.pid)) process.kill(c.pid); throw Error('没开起来：\n' + fs.readFileSync(t.log, 'utf8'));
};
exports.stop = async o => {
  const log = o.quiet ? () => {} : console.log, t = setup(o); if (!fs.existsSync(t.pid)) return log('没有记下的进程号，不停任何东西');
  const [pid, out] = fs.readFileSync(t.pid, 'utf8').split('\n'), id = +pid, gone = () => fs.unlinkSync(t.pid); if (!id || !alive(id)) { gone(); return log(`${id} 早就不在了`); }
  const h = await exports.health(t.port); if (h.app !== 'zuotiqu' || h.root !== t.root || h.pid !== id) throw Error(`进程 ${id} 现在不是这个选择器，不停`);
  // 答案目录也要对得上：开的时候记下的那个，和这次写明的 --out。免得把同一个题目的另一份停掉
  for (const want of [out, o.out]) if (want && !exports.same(h.out, want)) throw Error(`端口 ${t.port} 上那份的答案存在 ${h.out}，不是 ${want}，不停`);
  process.kill(id); for (let i = 0; i < 40 && alive(id); i++) await nap(50); gone(); log(`停了 ${id}`);
};
if (require.main === module) { const [cmd, ...rest] = process.argv.slice(2); (exports[cmd] && ['start', 'stop'].includes(cmd) ? exports[cmd](exports.args(rest)) : Promise.reject(Error('用法：sh kit/start.sh <选择器目录> [--port 端口] [--out 答案目录] [--fresh]'))).catch(e => say(e.message, 1)); }

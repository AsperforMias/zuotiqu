// 题目规则和颜色计算。网页和服务读同一份，屏幕上看到的和写进答案的就是同一个结果。
(g => {
  const MODES = ['light', 'dark'], MODE_NAME = { light: '亮色', dark: '暗色' };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x), copy = x => JSON.parse(JSON.stringify(x)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // { light: …, dark: … } 按亮暗取其中一份，别的原样往里走
  const byMode = (x, m) => Array.isArray(x) ? x.map(v => byMode(v, m)) : !isObj(x) ? x : Object.keys(x).length && Object.keys(x).every(k => MODES.includes(k)) ? byMode(x[m], m) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, byMode(v, m)]));

  /* —— 颜色：OKLCH，h 色相（度）、l 深浅 0–1、c 鲜艳 —— */
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
  const rgbOf = s => { let h = String(s).trim().replace(/^#/, ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); if (!/^[0-9a-f]{6}$/i.test(h)) throw Error(`颜色要写成 #rrggbb：${s}`); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  function toLch(hex) {
    const [r, gg, b] = rgbOf(hex).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * gg + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * gg + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * gg + .6299787005 * b);
    const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return { h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360, l: L, c: Math.hypot(A, B) };
  }
  function raw({ h, l, c }) {
    const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180), L = (l + .3963377774 * a + .2158037573 * b) ** 3, M = (l - .1055613458 * a - .0638541728 * b) ** 3, S = (l - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, -.0041960863 * L - .7034186147 * M + 1.707614701 * S];
  }
  // 屏幕显示不出来的，把鲜艳往下收，色相和深浅不动
  function toHex(v) {
    let c = v.c; const fits = c => raw({ ...v, c }).every(x => x >= -.0005 && x <= 1.0005);
    if (!fits(c)) { let lo = 0, hi = c; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } c = lo; }
    return '#' + raw({ ...v, c }).map(x => Math.round(clamp(gam(clamp(x, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  }
  const lum = s => { const [r, gg, b] = rgbOf(s).map(lin); return .2126 * r + .7152 * gg + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

  /* —— 整理配置：补默认值、把「亮暗分开选」拆成两步、写错了就说清错在哪 —— */
  function prepare(P) {
    const bad = [], need = (v, what) => { if (!v) bad.push(what); };
    need(/^[\w-]+$/.test(P.id || ''), 'id 要写，只用英文、数字、横线'); need(P.title, 'title 要写'); need(P.site?.dir || P.site?.proxy, 'site 要写 dir 或 proxy'); need(P.pages?.length, 'pages 至少一页'); need(P.questions?.length, 'questions 至少一题');
    const theme = { attr: 'data-theme', light: 'light', dark: 'dark', storage: 'theme', ...P.theme }, pages = P.pages || [], pageIds = pages.map(p => p.id), list = [], seen = new Set();
    const markOk = (s, at) => { for (const k of Object.keys(s || {})) need(/^(data-[\w-]+|--[\w-]+)$/.test(k), `${at} 的标记只能是 data-… 或 --…：${k}`); };
    for (const q of P.questions || []) {
      const at = `题 ${q.id}`; need(/^[\w-]+$/.test(q.id || '') && q.id !== 'end' && !seen.has(q.id), `${at}：id 只用英文、数字、横线，不能重复，也不能叫 end`); seen.add(q.id);
      need(q.title && q.step, `${at}：title 和 step 要写`); need(['single', 'multi', 'adjust', 'try'].includes(q.type), `${at}：type 只有 single、multi、adjust、try`);
      need(q.type === 'adjust' ? q.controls?.length : q.type === 'try' || q.opts?.length > 1, `${at}：${q.type === 'adjust' ? 'controls 至少一个' : 'opts 至少两个'}`);
      for (const p of q.pages || []) need(pageIds.includes(p), `${at}：没有叫 ${p} 的页面`);
      const ids = (q.opts || []).map(o => o.id); need(new Set(ids).size === ids.length && ids.every(x => /^[\w-]+$/.test(x || '')), `${at}：选项 id 只用英文、数字、横线，不能重复`);
      for (const o of q.opts || []) for (const m of MODES) markOk(byMode(o.set, m), `${at} 选项 ${o.id}`);
      for (const c of q.controls || []) { need(/^[\w-]+$/.test(c.id || '') && ['switch', 'slider', 'color'].includes(c.type), `${at}：控件要有英文 id，type 只有 switch、slider、color`); if (c.type === 'slider') need(['min', 'max', 'value'].every(k => isObj(c[k]) || Number.isFinite(c[k])), `${at} 滑杆 ${c.id}：min、max、value 都要写`); if (c.type === 'color') need(c.value && c.hue && c.depth, `${at} 颜色 ${c.id}：value、hue、depth 都要写`); }
      for (const m of q.split ? MODES : [null]) {
        const x = { ...(m ? byMode(q, m) : copy(q)), id: m ? `${q.id}.${m}` : q.id, question: q.id, theme: m, title: m ? `${MODE_NAME[m]}：${q.title}` : q.title, step: m ? `${q.step}·${m === 'light' ? '亮' : '暗'}` : q.step };
        x.opts ||= []; x.controls ||= []; x.pages = x.pages?.length ? x.pages : pageIds; x.try = x.type === 'try' ? { ...x.try } : null; list.push(x);
      }
    }
    // 依赖只能指向前面的题
    const parts = k => { const [a, b, c] = k.split('.'); return MODES.includes(b) ? { q: a, m: b, c } : { q: a, c: b }; };
    list.forEach((q, i) => { for (const [w, self] of [[q.when, 0], ...q.controls.map(c => [c.when, 1])]) for (const k of Object.keys(w || {})) { const d = parts(k); need(list.slice(0, i + self).some(x => x.question === d.q && (!d.c || x.controls.some(c => c.id === d.c))), `题 ${q.id}：when 里的 ${k} 要指向前面的题`); } });
    if (bad.length) throw Error('questions.js 有问题：\n- ' + [...new Set(bad)].join('\n- '));
    return build({ ...P, theme, always: P.always || {}, end: { pages: P.end?.pages?.length ? P.end.pages : pageIds }, list }, parts);
  }

  function build(P, parts) {
    const Q = id => P.list.find(q => q.id === id), opt = (q, o) => Q(q)?.opts.find(x => x.id === o), ids = () => P.list.map(q => q.id), many = q => q.type === 'multi', page = id => P.pages.find(p => p.id === id);
    const modesOf = q => q.theme ? [q.theme] : MODES;

    /* —— 颜色控件 —— */
    const startColor = c => { const v = typeof c.value === 'string' ? toLch(c.value) : c.value; let h = v.h; const [a, b] = c.hue; while (h < a) h += 360; while (h > b && h - 360 >= a) h -= 360; return { h: clamp(h, a, b), l: clamp(v.l, ...c.depth), c: c.vivid ? clamp(v.c ?? .1, ...c.vivid) : v.c ?? .1 }; };
    function paint(c, v) { const hex = toHex(v), inks = [].concat(c.ink || ['#ffffff', '#16181c']), ink = inks.reduce((a, b) => contrast(b, hex) > contrast(a, hex) ? b : a); return { v: hex, ink }; }
    const fillIn = (s, p) => typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => p[k] ?? m) : s;
    function checks(q, c, v) { const l = []; for (const m of modesOf(q)) { const d = byMode(c, m), p = paint(d, v); for (const k of d.check || []) { const r = contrast(fillIn(k.text, p), fillIn(k.on, p)); if (!l.some(x => x.name === k.name && Math.abs(x.ratio - r) < .01)) l.push({ name: k.name, ratio: Math.floor(r * 100) / 100, min: k.min ?? 4.5, ok: r >= (k.min ?? 4.5) }); } } return l; }
    const readable = (q, c, v) => checks(q, c, v).every(x => x.ok);
    const STEP = { h: 1, l: .005, c: .002 }, RANGE = { h: 'hue', l: 'depth', c: 'vivid' };
    // 要去的地方字看得清就过去；看不清就从那里一小格一小格往回找，停在离它最近、还看得清的一格。返回停在哪、被哪一条拦住
    function drag(q, c, from, key, to) {
      const [a, b] = c[RANGE[key]]; to = clamp(to, a, b); const at = x => ({ ...from, [key]: Math.round(x * 1e4) / 1e4 }), stop = checks(q, c, at(to)).find(x => !x.ok); if (!stop) return { v: at(to), stop: null };
      const back = Math.sign(from[key] - to) * STEP[key], n = Math.floor(Math.abs(from[key] - to) / STEP[key]);
      for (let i = 1; i <= n; i++) if (readable(q, c, at(to + back * i))) return { v: at(to + back * i), stop };
      return { v: { ...from }, stop };
    }
    // 一开始给的颜色就看不清：在范围里找最近的一个看得清的
    function firstColor(q, c) {
      const v = startColor(c); if (readable(q, c, v)) return v; let best = null;
      for (let l = c.depth[0]; l <= c.depth[1] + 1e-9; l += .01) { const t = { ...v, l: Math.min(l, c.depth[1]) }; if (readable(q, c, t) && (!best || Math.abs(t.l - v.l) < Math.abs(best.l - v.l))) best = t; }
      if (!best) throw Error(`题 ${q.id} 的颜色 ${c.id}：在给的范围里没有一个字看得清的，放宽 depth 或换 ink`); return best;
    }

    /* —— 控件的值 —— */
    const first = (q, c) => c.type === 'color' ? firstColor(q, c) : c.type === 'switch' ? !!c.value : c.value;
    const ctl = (q, cid) => q.controls.find(c => c.id === cid);
    const val = (S, q, c) => S.set[q.id]?.[c.id] ?? first(q, c);
    const okVal = (q, c, v) => c.type === 'switch' ? typeof v === 'boolean' : c.type === 'slider' ? Number.isFinite(v) && v >= c.min && v <= c.max : isObj(v) && ['h', 'l', 'c'].every(k => Number.isFinite(v[k])) && v.h >= c.hue[0] - .01 && v.h <= c.hue[1] + .01 && v.l >= c.depth[0] - .01 && v.l <= c.depth[1] + .01 && readable(q, c, v);
    const textOf = (c, v) => c.type === 'switch' ? (v ? '要' : '不要') : c.type === 'slider' ? `${v}${c.unit || ''}` : paint(c, v).v;

    /* —— 现在用哪个选项 —— live：{ 题id: 选项 }，正在看、还没点「就选」的 */
    const order = (S, q) => S.order[q.id] || q.opts.map(o => o.id);
    const firstPick = (S, q) => many(q) ? [].concat(q.value || []) : order(S, q)[0];
    const view = (S, q) => S.view[q.id] ?? S.a[q.id]?.pick ?? firstPick(S, q);
    const chosen = (S, q, live) => live && q.id in live ? live[q.id] : S.a[q.id]?.pick ?? view(S, q);
    function holds(S, when, q, live) {
      return Object.entries(when || {}).every(([k, want]) => {
        const d = parts(k), l = P.list.filter(x => x.question === d.q), same = l.filter(x => d.m ? x.theme === d.m : q.theme && x.theme ? x.theme === q.theme : true); want = [].concat(want);
        return same.some(x => { if (x.id !== q.id && !applies(S, x, live)) return false; if (d.c) { const c = ctl(x, d.c); return c && shows(S, x, c, live) && want.includes(val(S, x, c)); } return [].concat(chosen(S, x, live) ?? []).some(v => want.includes(v)); });
      });
    }
    const applies = (S, q, live) => holds(S, q.when, q, live), shows = (S, q, c, live) => holds(S, c.when, q, live);

    /* —— 写到页面 <html> 上的标记 —— */
    function marks(S, mode, o = {}) {
      const out = {}, join = {}; let base = ''; Object.assign(out, byMode(P.always, mode));
      for (const q of P.list) {
        if (q.theme && q.theme !== mode || !applies(S, q, o.live)) continue;
        const mine = {}, add = s => { for (const [k, v] of Object.entries(byMode(s, mode) || {})) if (many(q) && k in mine && !k.startsWith('--') && v !== mine[k]) mine[k] += ' ' + v; else mine[k] = String(v); };
        const met = S.a[q.id]?.st || S.view[q.id] !== undefined || o.live && q.id in o.live; // 还没走到的题先不替他定，页面保持原样
        if (q.opts.length && met) for (const x of q.opts) if ([].concat(chosen(S, q, o.live)).includes(x.id)) { add(x.set); if (x.base) base = byMode(x.base, mode); }
        for (const c0 of q.controls) { if (!shows(S, q, c0, o.live)) continue; const c = byMode(c0, mode), v = o.first === q.id ? first(q, c0) : val(S, q, c0); if (c.type === 'switch') add(v ? c.on : c.off); else { const p = c.type === 'color' ? paint(c, v) : { v }; add(Object.fromEntries(Object.entries(c.set || {}).map(([k, s]) => [k, fillIn(s, p)]))); } }
        Object.assign(out, mine);
      }
      return { attrs: out, base };
    }
    // 可能出现的全部标记名，换选项时把没用上的清掉
    const keys = new Set(Object.keys(P.always)); for (const q of P.list) { const eat = s => { for (const m of MODES) for (const k of Object.keys(byMode(s, m) || {})) keys.add(k); }; q.opts.forEach(o => eat(o.set)); q.controls.forEach(c => [c.set, c.on, c.off].forEach(eat)); }

    /* —— 记录 —— */
    const shuffle = l => { l = [...l]; for (let i = l.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const seed = () => { const o = {}, by = {}; for (const q of P.list) if (q.opts.length) o[q.id] = by[q.question] ||= q.fixed ? q.opts.map(x => x.id) : shuffle(q.opts.map(x => x.id)); return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), rev: 0, cur: P.list[0].id, order: o, a: {}, view: {}, set: {}, mark: {}, looked: {}, tried: {}, note: '', done: '' }; };
    // 题目改过以后旧记录还能接着用：没了的选项、超出范围的值丢掉，新加的排在后面
    function mend(S) {
      const n = seed(); for (const k of ['order', 'a', 'view', 'set', 'mark', 'looked', 'tried']) if (!isObj(S[k])) S[k] = {};
      for (const k of ['a', 'view', 'set', 'mark', 'looked', 'tried', 'order']) for (const i of Object.keys(S[k])) if (!Q(i)) delete S[k][i];
      for (const q of P.list) {
        const has = x => !!opt(q.id, x), fit = v => many(q) ? Array.isArray(v) && v.every(has) : has(v), i = q.id;
        if (q.opts.length) { const all = q.opts.map(o => o.id), old = Array.isArray(S.order[i]) ? S.order[i].filter(has) : n.order[i]; S.order[i] = q.fixed ? all : [...old, ...all.filter(x => !old.includes(x))]; if (i in S.view && !fit(S.view[i])) delete S.view[i]; if (S.a[i] && 'pick' in S.a[i] && !fit(S.a[i].pick)) { delete S.a[i].pick; if (S.a[i].st === 'ok') { delete S.a[i].st; S.done = ''; } } } else if (S.a[i]) delete S.a[i].pick;
        for (const [k, v] of Object.entries(S.set[i] || {})) { const c = ctl(q, k); if (!c || !okVal(q, c, v)) delete S.set[i][k]; }
      }
      if (S.cur !== 'end' && !Q(S.cur)) S.cur = P.list[0].id; if (!['', 'early', 'all'].includes(S.done)) S.done = ''; if (typeof S.note !== 'string') S.note = ''; return S;
    }
    // 网页交上来的记录对不对
    const valid = S => isObj(S) && typeof S.id === 'string' && Number.isInteger(S.rev) && (S.cur === 'end' || !!Q(S.cur)) && ['a', 'view', 'set', 'mark', 'order', 'looked', 'tried'].every(k => isObj(S[k]) && Object.keys(S[k]).every(i => Q(i))) && ['', 'early', 'all'].includes(S.done) && typeof S.note === 'string' && P.list.every(q => Object.entries(S.set[q.id] || {}).every(([k, v]) => { const c = ctl(q, k); return c && okVal(q, c, v); }) && [S.view[q.id], S.a[q.id]?.pick].every(v => v === undefined || [].concat(v).every(x => opt(q.id, x))));

    const nameOf = (q, v) => many(q) ? (v?.length ? v.map(x => opt(q.id, x).name).join('、') : '一个都不要') : opt(q.id, v)?.name || '';
    const controlsSaid = (S, q, live) => q.controls.filter(c => shows(S, q, c, live)).map(c => `${c.name} ${textOf(c, val(S, q, c))}`).join('，');
    const said = (S, q) => { const a = S.a[q.id]; if (!applies(S, q)) return '用不上'; if (a?.st === 'none') return '都不行'; if (a?.st !== 'ok') return ''; return [q.opts.length ? nameOf(q, a.pick) : '', controlsSaid(S, q)].filter(Boolean).join('，') || '就这样'; };
    const stateOf = (S, q) => !applies(S, q) ? 'skipped' : S.a[q.id]?.st === 'ok' ? 'picked' : S.a[q.id]?.st === 'none' ? 'none' : 'open';

    /* —— 写进答案文件的结果 —— */
    function result(S) {
      const results = P.list.map(q => {
        const st = stateOf(S, q), a = S.a[q.id] || {}, pick = st === 'picked' && q.opts.length ? [].concat(a.pick) : [], tag = v => Object.entries(S.mark[q.id] || {}).filter(([, x]) => x === v).map(([k]) => opt(q.id, k)?.name).filter(Boolean);
        const controls = st === 'picked' ? Object.fromEntries(q.controls.filter(c => shows(S, q, c)).map(c => { const v = val(S, q, c); return [c.id, c.type === 'color' ? { value: paint(c, v).v, ...v, contrast: checks(q, c, v).map(({ name, ratio, min }) => ({ name, ratio, min })) } : { value: v, text: textOf(c, v) }]; })) : {};
        return { id: q.id, question: q.question, ...(q.theme && { theme: q.theme }), title: q.title, status: st, picked: pick, names: pick.map(x => opt(q.id, x).name), from: pick.map(x => opt(q.id, x).from).filter(Boolean), liked: tag('like'), disliked: tag('no'), note: a.note || '', noteWhenNone: a.noneNote || '', controls, ...(q.try && { tried: S.tried[q.id] || 0 }), looked: S.looked[q.id] || {} };
      });
      const m = Object.fromEntries(MODES.map(x => [x, marks(S, x)]));
      return { status: S.done === 'all' ? 'confirmed' : S.done === 'early' ? 'early' : 'answering', results, note: S.note, base: m.light.base === m.dark.base ? m.light.base : { light: m.light.base, dark: m.dark.base }, marks: { light: m.light.attrs, dark: m.dark.attrs } };
    }
    for (const q of P.list) for (const c of q.controls) if (c.type === 'color') firstColor(q, c);
    return { ...P, Q, opt, ids, many, page, modesOf, view, chosen, applies, shows, marks, keys: [...keys], seed, mend, valid, val, first, ctl, textOf, paint, checks, drag, readable, order, nameOf, said, stateOf, result, RANGE };
  }
  g.PickerCore = { prepare, byMode, toLch, toHex, contrast, clamp, MODES, MODE_NAME };
})(globalThis);

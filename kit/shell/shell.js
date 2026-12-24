(async () => {
  const $ = s => document.querySelector(s), top_ = $('#top'), strip = $('#strip'), stage = $('#stage'), bar = $('#bar'), P = PickerCore.prepare(PICKER_RAW), { MODES, MODE_NAME: NAME, toHex, clamp } = PickerCore, LS = 'picker:' + P.id;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), nap = ms => new Promise(r => setTimeout(r, ms)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const z = n => String(n).padStart(2, '0'), stamp = () => { const d = new Date(); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不了也还有磁盘那份 */ } };

  /* —— 存：磁盘和浏览器各一份 —— */
  let events = [], dirty = false, busy = false, got = null; const local = read(LS);
  while (!got) { try { const r = await fetch('state'); if (!r.ok) throw 0; got = await r.json(); } catch { strip.innerHTML = '<p class="say" role="status">没连上，正在重试</p>'; await nap(1000); } }
  let S = got.state;
  if (local?.unsaved && local.S.id === S.id && P.valid(local.S) && (local.S.rev === S.rev || local.S.tok && local.S.tok === S.tok)) { local.S.rev = S.rev; S = local.S; events = local.events || []; dirty = true; } // 上次最后几下没来得及写进磁盘
  const keep = () => put(LS, { S, events, unsaved: dirty || busy });
  function save(what) { if (what) events.push({ at: stamp(), what }); dirty = true; keep(); push(); }
  async function push() {
    if (busy || !dirty) return; busy = true; dirty = false; const ev = events; events = []; S.tok = Math.random().toString(36).slice(2); keep();
    try {
      const r = await fetch('state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ state: S, events: ev }) });
      if (r.status === 409) { localStorage.removeItem(LS); return location.reload(); } // 另一个窗口改过，用最新的
      if (!r.ok) throw 0; S.rev = (await r.json()).rev; document.body.classList.remove('offline');
    } catch { events = ev.concat(events); dirty = true; document.body.classList.add('offline'); keep(); setTimeout(() => { busy = false; push(); }, 1500); return; }
    busy = false; keep(); if (dirty) push();
  }
  if (dirty) push();

  /* —— 走到哪一步、怎么看 —— */
  const ui = { phone: false, mode: 'light', page: null, slow: false, ...read(LS + ':ui') }, keepUi = () => put(LS + ':ui', ui);
  let cmp = null, act = 0, mine = false, away = 0, typing = false, told = ''; // typing：拼音还没上屏，先别存；told：颜色被拦住时说的话
  const id = () => S.cur, isEnd = () => id() === 'end', q = () => P.Q(id()), isOne = () => !isEnd() && q().type !== 'multi' && q().opts.length > 0, isMany = () => !isEnd() && q().type === 'multi';
  const steps = () => [...P.ids(), 'end'], off = i => i !== 'end' && !P.applies(S, P.Q(i)), view = () => P.view(S, q()), looking = () => (isOne() && act && cmp ? cmp : view());
  const live = n => (isEnd() || !q().opts.length ? {} : { [id()]: isOne() ? (n ? cmp : view()) : cmp && !n ? [].concat(q().value || []) : view() });
  const now = () => (isEnd() ? {} : { [id()]: looking() }), shown = () => q().controls.filter(c => P.shows(S, q(), c, now()));
  const small = () => innerWidth < 600, phone = () => small() || ui.phone; // 在手机上打开，页面直接铺满
  const pages = () => (isEnd() ? P.end.pages : q().pages).map(P.page), page = () => pages().find(p => p.id === ui.page) || pages()[0];
  function wearOf(n) {
    const mode = isEnd() && cmp ? MODES[n] : ui.mode, m = P.marks(S, mode, { live: live(n), first: cmp && !n && !isEnd() && !isOne() ? id() : null });
    return { mode, attrs: m.attrs, url: m.base + page().url, slow: !isEnd() && q().try?.slow && ui.slow ? q().try.slow : 0 };
  }

  /* —— 页面的窗口：换选项只换标记，不重新打开；换了页面或换了另一份初稿才重开 —— */
  const panes = [0, 1].map(i => { const el = document.createElement('div'); el.className = 'pane'; el.dataset.pane = i; el.innerHTML = '<header><span></span></header><div class="win"><p class="wait" role="status">正在打开页面</p></div>'; return { i, el, f: null, up: false, want: null, url: '', ready: null }; });
  stage.append(panes[0].el); const by = n => panes[n === 'pick-b' ? 1 : 0], win = p => p.f?.contentWindow, api = p => { try { return win(p)?.pick; } catch { return null; } };
  window.pickWant = n => by(n).want; // 页面刚打开时来问该是什么样，第一眼就是对的
  window.pickTheme = (n, m) => { if (isEnd() && cmp) return api(by(n)).wear(by(n).want); ui.mode = m; keepUi(); all(); };
  window.pickAway = () => { away = Date.now(); draw(); setTimeout(draw, 4100); };
  window.pickDid = (n, what) => { if (isEnd() || !q().try) return; S.tried[id()] = (S.tried[id()] || 0) + 1; save(`${q().step}：亲手试了一次${what ? `（${what}）` : ''}`); draw(); };
  const wipe = () => { for (const s of [localStorage, sessionStorage]) for (const k of Object.keys(s)) if (/^pick-[ab]:/.test(k)) s.removeItem(k); };
  if (read(LS + ':of') !== S.id) { wipe(); put(LS + ':of', S.id); } // 换成另一份答案，页面里点过的也从头来
  const here = p => { try { const l = win(p).location; return l.pathname + l.search + l.hash; } catch { return ''; } };
  function boot(p) {
    const f = document.createElement('iframe'), t0 = Date.now(), wait = p.el.querySelector('.wait'), sel = p.want.slow ? '' : page().ready, to = page().scroll; f.name = p.i ? 'pick-b' : 'pick-a'; f.title = '要比的页面';
    p.f?.remove(); p.f = f; p.up = false; p.url = p.want.url; f.src = p.url; wait.textContent = '正在打开页面'; p.el.querySelector('.win').append(f); size();
    p.ready = (async () => {
      const gone = () => p.f !== f, late = () => { if (Date.now() - t0 > 5000) wait.textContent = '打开得慢，还在等'; };
      while (!gone() && !api(p)) { await nap(30); late(); } if (gone()) return; await api(p).enter();
      while (!gone() && !api(p)?.ready(sel)) { await nap(40); late(); if (Date.now() - t0 > 15000) break; } if (gone()) return;
      api(p).wear(p.want); tint(p); if (to) api(p).to(to); await nap(60); if (gone()) return; api(p).wear(p.want); api(p).up = true; p.up = true; f.classList.add('on'); draw();
    })();
  }
  const tint = p => { p.f.style.colorScheme = p.want.mode; p.f.style.background = api(p)?.ground() || (p.want.mode === 'dark' ? '#000' : '#fff'); };
  // 并排时页面按窄一点的电脑屏排，字放得更大，上下铺满
  function size() {
    for (const p of panes) { const e = p.el.querySelector('.win'); if (!p.f || !e.clientWidth) continue; const W = e.clientWidth, H = e.clientHeight, ph = phone() && !small(); e.classList.toggle('phone', ph);
      const fw = small() ? W : ph ? 390 : cmp ? Math.max(1040, W) : Math.max(1280, W), k = small() ? 1 : ph ? Math.min(1, (H - 24) / 844, (W - 24) / 390) : W / fw, fh = ph ? 844 : H / k;
      Object.assign(p.f.style, { width: fw + 'px', height: fh + 'px', transform: `translate(${ph ? Math.round((W - fw * k) / 2) : 0}px,${ph ? Math.round((H - fh * k) / 2) : 0}px) scale(${k})` }); }
  }
  new ResizeObserver(size).observe(stage);
  // move：点了要看哪一页或换了题，页面里走开了也带回来
  function paint(move) {
    const two = !!cmp; if (two !== stage.classList.contains('two')) { stage.classList.toggle('two', two); if (two) stage.append(panes[1].el); else { panes[1].f?.remove(); panes[1].f = null; panes[1].up = false; panes[1].el.remove(); } }
    panes.slice(0, two ? 2 : 1).forEach((p, n) => { const old = p.want; p.want = wearOf(n); if (!p.f || old?.url !== p.want.url || move && here(p) !== p.want.url || !!old?.slow !== !!p.want.slow) return boot(p); api(p)?.wear(p.want); if (p.up) tint(p); }); size();
  }

  /* —— 画外壳 —— */
  const btn = (d, t, on, cls = 'b') => `<button class="${cls}${on ? ' on' : ''}" ${d}${on === undefined ? '' : ` aria-pressed="${!!on}"`}>${t}</button>`;
  const html = (el, h) => { if (el.h_ === h) return false; const a = document.activeElement, was = el.contains(a) && a.dataset && Object.entries(a.dataset)[0]; el.innerHTML = h; el.h_ = h; if (was) el.querySelector(`[data-${was[0].replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(was[1])}"]`)?.focus({ preventScroll: true }); return true; };
  const seg = (label, l) => `<div class="seg" role="group" aria-label="${label}">${l.map(([d, t, on]) => btn(d, t, on, '')).join('')}</div>`;
  const nameOf = v => P.nameOf(q(), v), said = i => P.said(S, P.Q(i)), miss = () => P.ids().find(x => !S.a[x]?.st && !off(x));

  /* 控件：值不写进 HTML，拖着的时候整行不重画，手里的滑杆就不会断 */
  const HUE = [[20, '玫红'], [45, '红'], [75, '橙'], [112, '黄'], [165, '绿'], [215, '青'], [285, '蓝'], [330, '紫'], [361, '玫红']], hueName = h => HUE.find(([d]) => ((h % 360) + 360) % 360 < d)[1];
  const range = (c, k, label, lo, hi, step) => `<label class="ax"><span>${label}</span><input type="range" class="tr" data-ax="${c.id} ${k}" min="${lo}" max="${hi}" step="${step}" aria-label="${esc(c.name)}的${label}"></label>`;
  function control(c) {
    if (c.type === 'switch') return `<label class="keep"><input type="checkbox" data-sw="${c.id}"><span>${esc(c.name)}</span></label>`;
    if (c.type === 'slider') return `<div class="dep"><b>${esc(c.name)}</b><span>${esc(c.lo || '少')}</span><input type="range" data-sl="${c.id}" min="${c.min}" max="${c.max}" step="${c.step || 1}" aria-label="${esc(c.name)}"><span>${esc(c.hi || '多')}</span><output data-out="${c.id}"></output></div>`;
    return `<div class="col" data-col="${c.id}">${c.look === 'bar' ? '' : `<div class="ring" data-ring="${c.id}" role="slider" tabindex="0" aria-label="${esc(c.name)}的色相" aria-valuemin="${c.hue[0]}" aria-valuemax="${c.hue[1]}"><canvas width="208" height="208"></canvas><i class="chip"></i><i class="knob"></i></div>`}
      <div class="axes">${c.look === 'bar' ? range(c, 'h', '色相', c.hue[0], c.hue[1], 1) : ''}${range(c, 'l', '深浅', c.depth[0], c.depth[1], .005)}${c.vivid ? range(c, 'c', '鲜艳', c.vivid[0], c.vivid[1], .002) : ''}</div>
      <div class="cks"><p><i class="dot"></i><b data-hex></b>${btn(`data-back="${c.id}"`, '回到一开始')}</p><ul></ul><p class="stop" role="status"></p></div></div>`;
  }
  const GREY = '#dcdfe4';
  function ring(e, c, v) {
    const cv = e.querySelector('canvas'), x = cv.getContext('2d'), R = 104, [a, b] = c.hue; x.clearRect(0, 0, 208, 208);
    for (let d = 0; d < 360; d += 2) { const inside = [d - 360, d, d + 360].find(h => h >= a - 1 && h <= b + 1), t = { ...v, h: inside ?? d }; x.beginPath(); x.arc(R, R, 89, (d - 91.2) * Math.PI / 180, (d - 88.8) * Math.PI / 180); x.lineWidth = inside === undefined ? 4 : 26; x.strokeStyle = inside === undefined ? GREY : P.readable(q(), c, t) ? toHex(t) : GREY; x.stroke(); }
    const r = (v.h - 90) * Math.PI / 180, k = e.querySelector('.knob'); k.style.left = 52 + 44.5 * Math.cos(r) + 'px'; k.style.top = 52 + 44.5 * Math.sin(r) + 'px'; k.style.background = e.querySelector('.chip').style.background = toHex(v); e.setAttribute('aria-valuenow', Math.round(v.h)); e.setAttribute('aria-valuetext', hueName(v.h));
  }
  function sync() {
    if (isEnd() || off(id())) return;
    for (const c of shown()) {
      const v = P.val(S, q(), c);
      if (c.type === 'switch') strip.querySelector(`[data-sw="${c.id}"]`).checked = v;
      else if (c.type === 'slider') { const e = strip.querySelector(`[data-sl="${c.id}"]`); if (+e.value !== v) e.value = v; e.setAttribute('aria-valuetext', P.textOf(c, v)); strip.querySelector(`[data-out="${c.id}"]`).textContent = P.textOf(c, v); }
      else {
        const e = strip.querySelector(`[data-col="${c.id}"]`), r = e.querySelector('.ring'); if (r) ring(r, c, v);
        for (const x of e.querySelectorAll('.tr')) { const k = x.dataset.ax.split(' ')[1], [a, b] = c[P.RANGE[k]], N = 40; if (Math.abs(+x.value - v[k]) > 1e-6) x.value = v[k]; const l = []; for (let i = 0; i < N; i++) { const t = { ...v, [k]: a + (b - a) * (i + .5) / N }, h = P.readable(q(), c, t) ? toHex(t) : GREY; l.push(`${h} ${i / N * 100}% ${(i + 1) / N * 100}%`); } x.style.setProperty('--track', `linear-gradient(90deg,${l.join(',')})`); x.setAttribute('aria-valuetext', k === 'h' ? hueName(v.h) : `${Math.round((v[k] - a) / (b - a) * 100)}%`); }
        e.querySelector('.dot').style.background = e.querySelector('[data-hex]').textContent = P.paint(c, v).v;
        const u = P.checks(q(), c, v).map(k => `<li>${esc(k.name)} <b>${k.ratio.toFixed(1)}</b><span>${k.ok ? '看得清' : '看不清'}，至少 ${k.min}</span></li>`).join(''), ul = e.querySelector('ul'); if (ul.innerHTML !== u) ul.innerHTML = u; const s = e.querySelector('.stop'); if (s.textContent !== told) s.textContent = told;
      }
    }
  }
  const marks = x => { const v = S.mark[id()]?.[x]; return `<div class="keeps">${btn('data-mark="like"', '喜欢', v === 'like', 'b mk')}${btn('data-mark="no"', '不要', v === 'no', 'b mk')}</div>`; };
  const hint = () => { const l = [], t = q().theme; if (t && ui.mode !== t) l.push(`这题定的是${NAME[t]}，现在看的是${NAME[ui.mode]}。`); if (isMany()) { const { min = 0, max } = q(); if (min || max) l.push(min && max ? `选 ${min} 到 ${max} 个。` : max ? `最多选 ${max} 个。` : `至少选 ${min} 个。`); } return l.join(''); };
  function body() {
    const i = id();
    if (isEnd()) return `<h1>你选的是这些</h1><div class="sum">${P.list.map(x => `<button data-edit="${x.id}"><span>${esc(x.step)}</span><b>${x.controls.filter(c => c.type === 'color' && P.stateOf(S, x) === 'picked').map(c => `<i class="dot" style="background:${P.paint(c, P.val(S, x, c)).v}"></i>`).join('')}${esc(said(x.id) || '还没选')}</b><u>改</u>${S.a[x.id]?.note ? `<q>${esc(S.a[x.id].note)}</q>` : ''}</button>`).join('')}</div>`;
    if (off(i)) return `<h1>${esc(q().title)}</h1><p class="say">${esc(q().skip || '按前面选的，这题用不上。')}</p>`;
    const t = q().try, on = looking(), l = P.order(S, q()), tag = x => { const v = S.mark[i]?.[x]; return v ? `<i>${v === 'like' ? '喜欢' : '不要'}</i>` : ''; }, no = x => (S.mark[i]?.[x] === 'no' ? ' dim' : '');
    const opts = !l.length || !q().opts.length ? '' : `<div class="opts">${l.map(x => { const o = P.opt(i, x); return isMany() ? btn(`data-tick="${x}"`, esc(o.name), view().includes(x), 'b tick') : btn(`data-pick="${x}"`, esc(o.name) + tag(x), x === on, `b${cmp && x !== on && (x === cmp || x === view()) ? ' other' : ''}${no(x)}`); }).join('')}</div>${isOne() ? marks(on) : ''}`;
    const tools = t ? `<div class="tools">${t.reset !== false ? btn('data-do="reset"', '重新来一遍') : ''}${t.slow ? `<label class="keep"><input type="checkbox" data-slow="1" ${ui.slow ? 'checked' : ''}><span>网慢一点（每次等 ${t.slow / 1000} 秒）</span></label>` : ''}<span role="status">${S.tried[i] ? `试了 ${S.tried[i]} 次` : '还没试'}</span></div>` : '';
    const say = [isOne() ? P.opt(i, on).say : '', isMany() ? view().map(x => P.opt(i, x).say).filter(Boolean).slice(-1)[0] : '', t?.hint, q().say].filter(Boolean).join(' ');
    return `<div class="row"><h1>${esc(q().title)}</h1>${opts}${tools}</div>${shown().length ? `<div class="ctls">${shown().map(control).join('')}</div>` : ''}${say || hint() ? `<p class="say">${esc(say)} <b role="status">${esc(hint())}</b></p>` : ''}`;
  }
  const heads = k => (isEnd() ? NAME[MODES[k]] : isOne() ? nameOf(k ? cmp : view()) : ['一开始的样子', '你调的'][k]);
  function status() {
    const a = S.a[id()], on = isEnd() ? null : looking(), x = isMany() ? view().length : 0;
    if (Date.now() - away < 4000) return '那是站外的页面，这里不打开'; if (S.done === 'early') return '记下了，先按你写的改。想接着选也行';
    if (isEnd()) return S.done ? '存好了，可以关掉' : miss() ? '还有没答的' : '都对的话，点「就按这个做」'; if (off(id())) return '这题用不上'; if (a?.st === 'none') return '都不行';
    if (isMany() && (x < (q().min || 0))) return `至少选 ${q().min} 个`; if (a?.st !== 'ok') return '还没选'; if (q().opts.length && !same(a.pick, on)) return `还是上次选的「${esc(nameOf(a.pick))}」，没换成「${esc(nameOf(on))}」`; return `选了「${esc(said(id()))}」`;
  }
  // 写话的框一直是同一个，不随别的重画，打字不会断
  bar.innerHTML = '<div class="now" role="status"></div><span class="off">没存上，正在重试</span><input id="note" placeholder="想说什么就写一句" autocomplete="off" aria-label="想说什么就写一句"><div class="acts"></div>'; const note = $('#note');
  const noted = () => (isEnd() ? S.note : S.a[id()]?.note) || '';
  function draw() {
    const st = steps(), i = id(), n = st.indexOf(i), far = Math.max(n, ...st.map((s, k) => (S.a[s]?.st || s !== 'end' && off(s) && st.slice(0, k).every(x => S.a[x]?.st || off(x)) ? k + 1 : 0))), none = S.a[i]?.st === 'none', idle = off(i);
    if (html(top_, `<ol>${st.map((s, k) => `<li class="${s === i ? 'on' : ''}${S.a[s]?.st ? ' did' : ''}"><button data-go="${s}" ${s === i ? 'aria-current="step"' : ''} ${k > far ? 'disabled' : ''}>${s === 'end' ? '总结' : esc(P.Q(s).step)}</button></li>`).join('')}</ol><span class="gap"></span>
      ${pages().length > 1 ? seg('看哪一页', pages().map(p => [`data-page="${p.id}"`, esc(p.name), p === page()])) : ''}${small() ? '' : seg('看多宽', [['data-dev="pc"', '电脑', !ui.phone], ['data-dev="phone"', '手机', ui.phone]])}${isEnd() && cmp ? '' : seg('亮暗', MODES.map(m => [`data-mode="${m}"`, NAME[m], ui.mode === m]))}${small() || idle ? '' : btn('data-do="cmp"', isEnd() ? '亮暗并排' : isOne() ? '两个并排' : '和一开始的并排', !!cmp)}`) && document.activeElement === document.body) top_.querySelector('li.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const moved = html(strip, body()); sync(); if (moved && small()) { const l = strip.querySelector('.opts'), b = l?.querySelector('.on'); if (b) l.scrollLeft = b.offsetLeft - l.offsetLeft - 60; }
    panes.forEach((p, k) => { const me = cmp && isOne() && act === k; p.el.classList.toggle('act', !!me); if (cmp) html(p.el.querySelector('header span'), `${esc(heads(k))}${me ? '<small>点上面的名字，换的是这一边</small>' : ''}`); });
    const ok = none || idle ? '下一步' : isOne() ? `就选「${esc(nameOf(looking()))}」` : isMany() ? (view().length ? `就要这 ${view().length} 样` : '一个都不要') : '就用这样', few = isMany() && !none && view().length < (q().min || 0), now_ = bar.querySelector('.now'), s = status(); if (now_.h_ !== s) { now_.innerHTML = s; now_.h_ = s; }
    html(bar.querySelector('.acts'), `${noted() && !isEnd() && S.done !== 'early' ? btn('data-do="early"', '先按我写的改') : ''}${isEnd() || idle ? '' : btn('data-do="none"', '都不行', none)}${n ? btn('data-do="prev"', '上一步') : ''}${isEnd() ? (S.done === 'all' ? '' : btn('data-do="done"', miss() ? '去答没答的' : '就按这个做', undefined, 'ok')) : btn(`data-do="ok"${few ? ' disabled' : ''}`, ok, undefined, 'ok')}`);
    if (!noteT && !typing && note.value !== noted() && document.activeElement !== note) note.value = noted();
  }
  const all = move => { paint(move); draw(); };

  /* —— 点了什么 —— */
  let noteT = 0;
  function flush() { if (!noteT) return; clearTimeout(noteT); noteT = 0; const v = note.value.trim(); if (noted() === v) return; if (isEnd()) S.note = v; else S.a[id()] = { ...S.a[id()], note: v }; S.done = ''; save(`${isEnd() ? '总结' : q().step}：${v ? `写「${v}」` : '删掉了那句话'}`); draw(); }
  const change = i => { undoNone(i); S.done = ''; told = ''; };
  // 看着别的、没点「就选」就要走：问一句，免得以为已经换了
  const unsure = () => !isEnd() && !off(id()) && q().opts.length && S.a[id()]?.st === 'ok' && !same(looking(), S.a[id()].pick), dlg = $('#ask'); let then = null;
  function leave(to) { flush(); if (!unsure()) return step(to); then = to; const was = nameOf(S.a[id()].pick), is = nameOf(looking()); dlg.innerHTML = `<p id="ask-t">你现在看的是「${esc(is)}」，上次选的是「${esc(was)}」。要换吗？</p><div>${btn('data-ask="stay"', `不换，还用「${esc(was)}」`)}${btn('data-ask="take"', `换成「${esc(is)}」`, undefined, 'ok')}</div>`; dlg.showModal(); dlg.querySelector('.ok').focus(); }
  function answer(how) { const to = then; dlg.close(); if (how === 'take') take(looking()); else S.view[id()] = S.a[id()].pick; step(to); }
  // 亮色那题自动看亮色，暗色那题自动看暗色；这题看不到的页面自动换到看得到的；总结亮暗并排
  function step(i) { flush(); document.activeElement?.blur?.(); const url = page().url; cmp = i === 'end' && !small() ? 'on' : null; act = 0; told = ''; S.cur = i; if (i !== 'end') { if (P.Q(i).theme) ui.mode = P.Q(i).theme; if (P.Q(i).opts.length && S.view[i] === undefined && !off(i)) S.view[i] = P.view(S, P.Q(i)); } ui.page = page().id; keepUi(); save(); all(page().url !== url); strip.scrollTop = 0; note.value = noted(); }
  const next = () => { const st = steps(); step(st.slice(st.indexOf(id()) + 1, -1).find(x => !S.a[x]?.st && !off(x)) || miss() || 'end'); };
  // 「都不行」时写的话只跟着「都不行」：改选别的就收起来，再点回「都不行」还在
  function undoNone(i) { const a = S.a[i]; if (a?.st !== 'none') return; delete a.st; if (a.note) a.noneNote = a.note; delete a.note; }
  function pick(x) { flush(); if (cmp && act) { cmp = x; mine = true; } else S.view[id()] = x; const l = S.looked[id()] ||= {}; l[x] = (l[x] || 0) + 1; change(id()); save(); all(); }
  function tick(x) { flush(); let v = view(); if (v.includes(x)) v = v.filter(y => y !== x); else if (q().max && v.length >= q().max) return; else v = q().opts.map(o => o.id).filter(y => y === x || v.includes(y)); S.view[id()] = v; change(id()); save(); all(); }
  function take(x) { const i = id(); if (q().opts.length) { S.view[i] = x; S.a[i] = { ...S.a[i], pick: x }; } S.a[i] = { ...S.a[i], st: 'ok' }; for (const c of shown()) (S.set[i] ||= {})[c.id] ??= P.val(S, q(), c); S.done = ''; save(`${q().step}：选了「${said(i)}」`); }
  function ok() { flush(); if (S.a[id()]?.st !== 'none' && !off(id())) take(looking()); next(); }
  function none() { flush(); const i = id(), on = S.a[i]?.st === 'none', a = S.a[i] = { ...S.a[i] }; if (on) undoNone(i); else { a.st = 'none'; if (q().opts.length) S.view[i] = looking(); delete a.pick; if (!a.note && a.noneNote) a.note = a.noneNote; delete a.noneNote; } S.done = ''; save(`${q().step}：${on ? '取消「都不行」' : '都不行'}`); draw(); note.value = noted(); if (!on) note.focus(); }
  function mark(v) { const m = S.mark[id()] ||= {}, d = looking(); if (m[d] === v) delete m[d]; else m[d] = v; save(`${q().step}：${nameOf(d)}${m[d] ? (v === 'like' ? '标了喜欢' : '标了不要') : '去掉了标记'}`); draw(); }
  let setT = 0; const setLog = c => save(`${q().step}：${c.name} ${P.textOf(c, P.val(S, q(), c))}`);
  // 调的是哪一边的亮暗，页面就跟到哪一边
  function set(c, v, end) { const t = q().theme, was = P.val(S, q(), c), keepTold = told; if (!same(was, v)) { (S.set[id()] ||= {})[c.id] = v; change(id()); told = keepTold; } if (t && ui.mode !== t) { ui.mode = t; keepUi(); } all(); clearTimeout(setT); setT = 0; if (same(was, v) && !end) return; if (end) setLog(c); else { keep(); setT = setTimeout(() => { setT = 0; setLog(c); }, 700); } }
  function hue(c, k, to, end) { const r = P.drag(q(), c, P.val(S, q(), c), k, to); told = r.stop ? `到头了。再过去「${r.stop.name}」只有 ${r.stop.ratio.toFixed(1)}，会看不清。` : ''; set(c, r.v, end); }
  function toggle() { if (cmp) { if (isOne() && act && mine) S.view[id()] = cmp; cmp = null; act = 0; } else if (!isOne()) cmp = 'on'; else { const l = P.order(S, q()), v = view(), p = S.a[id()]?.pick; cmp = p && p !== v ? p : l[(l.indexOf(v) + 1) % l.length]; act = 1; mine = false; } save(); all(); }
  const reset = () => panes.slice(0, cmp ? 2 : 1).forEach(p => { if (!p.up) return; if (here(p) !== p.want.url || !api(p).reset()) boot(p); });
  const DO = { ok, none, cmp: toggle, reset, prev: () => leave(steps()[steps().indexOf(id()) - 1]), early: () => { flush(); S.done = 'early'; save('没答完，先按写的话改'); draw(); }, done: () => { flush(); const m = miss(); if (m) return step(m); S.done = 'all'; save('确认：就按这个做'); draw(); } }, C = i => P.ctl(q(), i);
  const ON = { pick, tick, mark, go: d => { if (d !== id()) leave(d); }, ask: answer, edit: step, back: c => { told = ''; set(C(c), P.first(q(), C(c)), true); }, do: d => DO[d]?.(), page: d => { ui.page = d; keepUi(); all(true); }, mode: d => { ui.mode = d; keepUi(); all(); }, dev: d => { ui.phone = d === 'phone'; keepUi(); size(); draw(); } };
  document.addEventListener('click', e => { const p = e.target.closest('.pane'), b = e.target.closest('button'); if (p && cmp && isOne() && !b) { act = +p.dataset.pane; mine = true; return draw(); } if (!b || b.disabled) return; for (const [k, v] of Object.entries(b.dataset)) if (ON[k]) return ON[k](v); });
  const slide = (e, end) => { const d = e.target.dataset || {}; if (d.sl) set(C(d.sl), clamp(+e.target.value, C(d.sl).min, C(d.sl).max), end); else if (d.ax) { const [c, k] = d.ax.split(' '); hue(C(c), k, +e.target.value, end); } };
  document.addEventListener('input', e => slide(e)); document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.sw) set(C(d.sw), e.target.checked, true); else if (d.slow) { ui.slow = e.target.checked; keepUi(); all(); } else slide(e, true); });

  /* 色相环：拖、点、方向键 */
  const angle = (e, r, c, v) => { const b = r.getBoundingClientRect(), d = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI + 90, [lo, hi] = c.hue, l = [d - 360, d, d + 360, d + 720]; return l.filter(h => h >= lo && h <= hi).sort((x, y) => Math.abs(x - v.h) - Math.abs(y - v.h))[0] ?? (Math.min(...l.map(h => Math.abs(h - lo))) < Math.min(...l.map(h => Math.abs(h - hi))) ? lo : hi); };
  let held = null; const turn = (e, end) => { const r = strip.querySelector(`[data-ring="${held}"]`), c = held && C(held); if (r && c) hue(c, 'h', Math.round(angle(e, r, c, P.val(S, q(), c))), end); };
  strip.addEventListener('pointerdown', e => { const r = e.target.closest('.ring'); if (!r || e.button) return; e.preventDefault(); r.focus({ preventScroll: true }); held = r.dataset.ring; strip.setPointerCapture(e.pointerId); turn(e); });
  strip.addEventListener('pointermove', e => { if (held) turn(e); }); for (const k of ['pointerup', 'pointercancel']) strip.addEventListener(k, e => { if (held) { if (k === 'pointerup') turn(e, true); held = null; } });

  // 在页面里自己走动时，上面「看哪一页」跟着变；并排时点哪边就是换哪边
  setInterval(() => { for (const p of panes) { const w = p.up && p.el.isConnected && win(p); if (!w || !api(p)) continue; if (!w.pickSeen) { w.pickSeen = true; api(p).up = true; w.addEventListener('pointerdown', () => { if (cmp && isOne() && act !== p.i) { act = p.i; mine = true; draw(); } }, true); }
    const h = here(p); if (h !== p.url) { p.url = h; const base = p.want.url.slice(0, p.want.url.length - page().url.length), to = pages().find(x => base + x.url === h); if (to && !cmp && to.id !== ui.page) { ui.page = to.id; keepUi(); p.want = wearOf(p.i); draw(); } } } }, 250);
  const later = () => { clearTimeout(noteT); noteT = setTimeout(flush, 400); };
  note.addEventListener('input', () => { if (!typing) later(); }); note.addEventListener('compositionstart', () => { typing = true; clearTimeout(noteT); noteT = 0; }); note.addEventListener('compositionend', () => { typing = false; later(); });
  addEventListener('pagehide', () => { flush(); if (setT) { clearTimeout(setT); dirty = true; } keep(); }); addEventListener('resize', () => { size(); draw(); });
  addEventListener('keydown', e => {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return; if (e.target === note) { if (e.key === 'Enter') { e.preventDefault(); flush(); } return; }
    const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], r = e.target.closest?.('.ring'); if (r && n) { e.preventDefault(); const c = C(r.dataset.ring); return hue(c, 'h', P.val(S, q(), c).h + n * (e.shiftKey ? 10 : 2), true); }
    if (e.target.tagName === 'INPUT' || !/^Arrow(Left|Right)$/.test(e.key) || !isOne() || off(id()) || dlg.open) return; e.preventDefault(); const l = P.order(S, q()); pick(l[(l.indexOf(looking()) + n + l.length) % l.length]);
  });
  if (isEnd() && !small()) cmp = 'on'; if (!isEnd() && q().theme && !read(LS + ':ui')) ui.mode = q().theme;
  window.Picker = { get S() { return S; }, P, panes, ui, get cmp() { return cmp; }, idle: () => !busy && !dirty && !noteT && !setT, up: () => panes.every(p => !p.el.isConnected || p.up) }; all();
})();

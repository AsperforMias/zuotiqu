// 虚构的花店后台。样子只看 <html> 上的标记（data-layout、data-card……），没有标记时用默认的
(() => {
  const $ = (s, r = document) => r.querySelector(s), root = document.documentElement, app = $('#app'), here = document.body.dataset.page, KEY = 'flower-orders', nap = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), STATE = { todo: '待扎', ready: '扎好了', sent: '送出了' }, NEXT = { todo: ['ready', '扎好了'], ready: ['sent', '送出了'] };
  let list = null, tab = 'all', open = +new URLSearchParams(location.search).get('id') || 3, fail = false;
  const store = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, kept = o => ({ ...o, state: store()[o.id] || o.state });
  const layout = () => root.dataset.layout || 'rows', way = () => root.dataset.done || 'tap', far = () => parseFloat(getComputedStyle(root).getPropertyValue('--far')) || 35;

  /* —— 一单 —— */
  const button = o => { const n = NEXT[o.state]; return n ? way() === 'hold' ? `<button class="go hold" type="button" data-hold="${o.id}"><i></i><span>按住，${n[1]}</span></button>` : way() === 'swipe' && here === 'orders' ? '' : `<button class="go" type="button" data-next-of="${o.id}">${n[1]}</button>` : ''; };
  const card = o => `<div class="slot" style="--f:${o.color}"><div class="under" aria-hidden="true"><span>${NEXT[o.state]?.[1] || ''}</span></div>
    <article class="order${layout() === 'split' && o.id === open ? ' on' : ''}" data-id="${o.id}" ${NEXT[o.state] ? `data-next="${NEXT[o.state][0]}"` : ''}>
    <div class="pic">${bouquet(o.kind, o.color, o.name)}</div>
    <div class="txt"><h3><a href="order.html?id=${o.id}" draggable="false">${esc(o.name)}</a></h3><p class="to">${esc(o.to)}</p>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}</div>
    <div class="side"><time>${o.time}</time><span class="price">${o.price} 元</span><span class="rider">${o.rider === '自取' ? '自取' : o.rider + '送'}</span></div>
    <div class="act"><span class="st ${o.state}">${STATE[o.state]}</span>${button(o)}</div></article></div>`;
  const group = (title, l, empty) => `<section class="group"><h2>${title}<span>${l.length} 单</span></h2><div class="cards">${l.map(card).join('') || `<p class="none">${empty}</p>`}</div></section>`;
  const detail = o => `<div class="one" style="--f:${o.color}"><div class="pic">${bouquet(o.kind, o.color, o.name)}</div><div class="info"><h1>${esc(o.name)}</h1><p class="when"><time>${o.time}</time> 前送到　<span class="st ${o.state}">${STATE[o.state]}</span></p>
    <dl><dt>送到</dt><dd>${esc(o.to)}</dd><dt>谁去送</dt><dd>${esc(o.rider)}</dd><dt>价钱</dt><dd>${o.price} 元</dd><dt>卡片留言</dt><dd>${o.note ? esc(o.note) : '客人没有留言'}</dd></dl>
    <h2>要用的花</h2><ul class="stems">${o.stems.map(([n, c]) => `<li><label><input type="checkbox"> ${esc(n)}<b>${c} 枝</b></label></li>`).join('')}</ul>${here === 'order' || way() !== 'swipe' ? button(o) : ''}</div></div>`;

  /* —— 三个页面 —— */
  const DRAW = {
    orders() {
      const n = s => list.filter(o => o.state === s).length, l = list.filter(o => tab === 'all' || o.state === tab), left = n('todo'), head = `<div class="head"><h1>今天的订单</h1><p>${left ? `还有 ${left} 单没扎` : '今天的花都扎完了'}</p></div>`;
      const tabs = layout() === 'board' ? '' : `<div class="tabs" role="group" aria-label="看哪些">${[['all', '全部', list.length], ...Object.entries(STATE).map(([k, t]) => [k, t, n(k)])].map(([k, t, c]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${t} <span>${c}</span></button>`).join('')}</div>`, none = '这里还没有订单。';
      const hour = o => +o.time.slice(0, 2), body = layout() === 'board' ? Object.entries(STATE).map(([k, t]) => group(t, list.filter(o => o.state === k), '还没有。')).join('') : layout() === 'time' ? [['上午', l.filter(o => hour(o) < 12)], ['下午', l.filter(o => hour(o) >= 12 && hour(o) < 17)], ['晚上', l.filter(o => hour(o) >= 17)]].map(([t, x]) => group(t, x, '这一段没有订单。')).join('') : group('全部', l, none);
      return `${head}${tabs}<div class="lay">${body}${layout() === 'split' ? `<aside>${detail(list.find(o => o.id === open) || list[0])}</aside>` : ''}</div>`;
    },
    order() { const o = list.find(o => o.id === open); return `<a class="back" href="orders.html">返回今天的订单</a>${o ? detail(o) : '<p class="none">没有这一单。</p>'}`; },
    stems() {
      const m = new Map(); for (const o of list) if (o.state === 'todo') for (const [n, c] of o.stems) { const x = m.get(n) || { c: 0, o: [], f: o.color }; x.c += c; x.o.push(o.name); m.set(n, x); }
      const l = [...m].sort((a, b) => b[1].c - a[1].c); return `<div class="head"><h1>要备的花材</h1><p>按还没扎的订单算</p></div>${l.length ? `<table><thead><tr><th>花材</th><th>数量</th><th>用在哪几单</th></tr></thead><tbody>${l.map(([n, x]) => `<tr style="--f:${x.f}"><td>${n}</td><td><b>${x.c}</b> 枝</td><td>${x.o.map(esc).join('、')}</td></tr>`).join('')}</tbody></table>` : '<p class="none">今天的花都扎完了，不用再备。</p>'}`;
    },
  };
  function draw() {
    if (fail) { app.innerHTML = '<p class="none">订单没取到。<button class="go" type="button" data-act="again">再取一次</button></p>'; return; }
    if (!list) { app.innerHTML = `<div class="head"><h1>${document.title}</h1><p role="status">正在取今天的订单</p></div><div class="wait">${'<i></i>'.repeat(5)}</div>`; return; }
    app.innerHTML = DRAW[here]();
  }
  async function load() { list = null; fail = false; draw(); try { const r = await fetch('data/orders.json'); if (!r.ok) throw 0; list = (await r.json()).map(kept); } catch { fail = true; } draw(); }

  /* —— 做完一单 —— */
  const say = (t, undo) => { const e = $('#toast'); clearTimeout(say.t); e.innerHTML = t ? `<span>${t}</span>${undo ? '<button type="button" data-act="undo">撤回</button>' : ''}` : ''; e.classList.toggle('on', !!t); if (t) say.t = setTimeout(() => say(''), 5000); };
  let last = null; const put = (id, state) => { const o = list.find(o => o.id === id); o.state = state; localStorage.setItem(KEY, JSON.stringify({ ...store(), [id]: state })); };
  async function next(id, how) {
    const o = list.find(o => o.id === id), n = o && NEXT[o.state]; if (!n) return; const el = $(`.order[data-id="${id}"]`), b = $(`[data-next-of="${id}"],[data-hold="${id}"]`); el?.classList.add('busy'); if (b) { b.disabled = true; b.querySelector('span') ? b.querySelector('span').textContent = '正在记' : b.textContent = '正在记'; }
    try { const r = await fetch('data/ok.json'); if (!r.ok) throw 0; } catch { say('没记上，再试一次'); return draw(); }
    last = [id, o.state]; el?.closest('.slot').classList.add('gone'); await nap(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220); put(id, n[0]); draw(); say(`「${esc(o.name)}」${n[1]}`, true); dispatchEvent(new CustomEvent('pick:did', { detail: how }));
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'), c = e.target.closest('.order'); if (moved) { e.preventDefault(); return; }
    if (c && layout() === 'split' && here === 'orders' && !b && innerWidth > 760) { e.preventDefault(); open = +c.dataset.id; return draw(); } if (!b) return; const d = b.dataset;
    if (d.tab) { tab = d.tab; draw(); $(`[data-tab="${tab}"]`).focus(); } else if (d.nextOf) next(+d.nextOf, '点了一下'); else if (d.act === 'again') load(); else if (d.act === 'undo' && last) { put(...last); last = null; say(''); draw(); }
    else if (d.act === 'theme') { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('flower-theme', root.dataset.theme); }
  });
  // 按住：填满 0.9 秒才算，提前松手就退回去。键盘按住空格或回车也行
  let held = null; const drop = () => { if (!held) return; clearTimeout(held.t); held.b.classList.remove('on'); held = null; }, grip = b => { if (held || b.disabled) return; b.classList.add('on'); held = { b, t: setTimeout(() => { const id = +b.dataset.hold; held = null; next(id, '按住填满了'); }, 900) }; };
  document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b && !e.button) grip(b); }); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, drop);
  document.addEventListener('keydown', e => { const b = e.target.closest?.('[data-hold]'); if (b && /^( |Enter)$/.test(e.key)) { e.preventDefault(); grip(b); } if (way() === 'swipe' && e.key === 'ArrowRight') { const c = e.target.closest?.('.order[data-next]'); if (c) next(+c.dataset.id, '按了右方向键'); } }); document.addEventListener('keyup', drop);
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
  // 往右拖：跟手走，过了线底下的字变实，松手才算；没过线弹回去
  let drag = null, moved = false;
  document.addEventListener('pointerdown', e => { moved = false; const c = e.target.closest('.order[data-next]'); if (!c || e.button || here !== 'orders' || way() !== 'swipe' || c.classList.contains('busy')) return; drag = { c, x: e.clientX, y: e.clientY, id: e.pointerId, w: c.offsetWidth, on: false, dx: 0 }; });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return; drag.on = moved = true; drag.c.setPointerCapture(e.pointerId); drag.c.classList.add('drag'); }
    drag.dx = Math.max(0, dx); drag.c.style.transform = `translateX(${drag.dx}px)`; drag.c.closest('.slot').classList.toggle('over', drag.dx >= drag.w * far() / 100);
  });
  const let_ = e => { if (!drag) return; const { c, on, dx, w } = drag; drag = null; if (!on) return; c.classList.remove('drag'); if (e.type === 'pointerup' && dx >= w * far() / 100) { c.style.transform = 'translateX(100%)'; next(+c.dataset.id, '拖过去了'); } else { c.style.transform = ''; c.closest('.slot').classList.remove('over'); } setTimeout(() => moved = false); };
  document.addEventListener('pointerup', let_); document.addEventListener('pointercancel', let_); document.addEventListener('dragstart', e => { if (e.target.closest('.order')) e.preventDefault(); });

  const theme = () => { $('.mode').textContent = root.dataset.theme === 'dark' ? '换成亮色' : '换成暗色'; }; { const t = localStorage.getItem('flower-theme'); if (t) root.dataset.theme = t; } theme(); $(`[data-nav="${here === 'order' ? 'orders' : here}"]`).setAttribute('aria-current', 'page');
  new MutationObserver(l => { if (l.some(m => m.attributeName === 'data-theme')) theme(); if (list && l.some(m => /^data-(layout|done)$/.test(m.attributeName))) draw(); }).observe(root, { attributes: true });
  addEventListener('pick:reset', e => { e.preventDefault(); localStorage.removeItem(KEY); last = null; tab = 'all'; say(''); load(); });
  load();
})();

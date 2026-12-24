// 只在选择器的窗口里起作用：把选的样子写到 <html> 上，两个窗口的存储分开。页面自己的文件一个字不改。
(() => {
  if (!/^pick-/.test(window.name) || parent === window || !parent.pickWant) return;
  const { theme: T, keys } = window.pickSite, root = document.documentElement, pre = window.name + ':';
  const P = Storage.prototype, raw = { get: P.getItem, set: P.setItem, del: P.removeItem };
  P.getItem = function (k) { return raw.get.call(this, pre + k); }; P.setItem = function (k, v) { raw.set.call(this, pre + k, v); }; P.removeItem = function (k) { raw.del.call(this, pre + k); };
  P.clear = function () { for (const k of Object.keys(this)) if (k.startsWith(pre)) raw.del.call(this, k); };
  let want = parent.pickWant(window.name), told = null;
  const now = () => T.attr === 'class' ? (root.classList.contains(T.dark) ? 'dark' : 'light') : root.getAttribute(T.attr) === T.dark ? 'dark' : 'light';
  const themeTo = m => { if (T.attr === 'class') { root.classList.toggle(T.dark, m === 'dark'); if (T.light) root.classList.toggle(T.light, m === 'light'); } else if (root.getAttribute(T.attr) !== T[m]) root.setAttribute(T.attr, T[m]); root.style.colorScheme = m; };
  const wear = w => {
    want = w; told = null; if (T.storage && localStorage.getItem(T.storage) !== T[w.mode]) { localStorage.setItem(T.storage, T[w.mode]); dispatchEvent(new StorageEvent('storage', { key: T.storage, newValue: T[w.mode] })); }
    for (const k of keys) { const v = w.attrs[k]; if (k.startsWith('--')) { if (v === undefined) root.style.removeProperty(k); else root.style.setProperty(k, v); } else if (v === undefined) root.removeAttribute(k); else if (root.getAttribute(k) !== v) root.setAttribute(k, v); }
    themeTo(w.mode);
  };
  wear(want);
  // 在页面自己的按钮上换亮暗：外壳跟着变
  new MutationObserver(() => { const m = now(); if (m === want.mode || m === told) return; told = m; if (api.up) parent.pickTheme(window.name, m); else { told = null; themeTo(want.mode); } }).observe(root, { attributes: true, attributeFilter: [T.attr] });
  addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '@media (max-width:500px){html{scrollbar-width:none}html::-webkit-scrollbar{display:none}}'; document.head.append(s); });
  // 站外的链接不走，告诉外壳说一声；要开新窗口的就在这个窗口里开
  addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented) return; const u = new URL(a.href, location.href); if (!/^https?:$/.test(u.protocol)) { e.preventDefault(); return parent.pickAway(); } if (u.origin !== location.origin) { e.preventDefault(); return parent.pickAway(); } if (a.target && a.target !== '_self') { e.preventDefault(); location.assign(u); } });
  window.open = u => { const x = u && new URL(u, location.href); if (x && x.origin === location.origin) location.assign(x); else parent.pickAway(); return null; };
  addEventListener('pick:did', e => parent.pickDid(window.name, String(e.detail ?? '').slice(0, 60)));
  // 网慢一点：页面自己发的请求晚一会儿
  const nap = ms => new Promise(r => setTimeout(r, ms)), slow = () => want.slow || 0;
  const f = window.fetch; window.fetch = async (...a) => { if (slow()) await nap(slow()); return f.apply(window, a); };
  const xs = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (b) { if (slow()) setTimeout(() => { try { xs.call(this, b); } catch { /* 已经取消 */ } }, slow()); else xs.call(this, b); };
  const A = () => window.pickAdapter || {};
  const api = window.pick = {
    up: false, wear,
    enter: async () => { try { await A().enter?.(); } catch (e) { console.error(e); } },
    ready: sel => document.readyState !== 'loading' && (!sel || !!document.querySelector(sel)) && A().ready?.() !== false,
    reset: () => { try { A().reset?.(); } catch (e) { console.error(e); } const e = new Event('pick:reset', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; },
    to: sel => document.querySelector(sel)?.scrollIntoView({ block: 'start' }),
    ground: () => { for (const e of [document.body, root]) { const c = e && getComputedStyle(e).backgroundColor; if (c && c !== 'transparent' && !/,\s*0\)$/.test(c)) return c; } return ''; },
  };
})();

const BOOKS = [['海边的灯塔', '小满', '3 天后还'], ['面包入门', '老周', '5 天后还'], ['城市植物手册', '阿宁', '8 天后还'], ['修表匠的一年', '小满', '12 天后还']];
document.querySelector('ul').innerHTML = BOOKS.map(([t, who, when]) => `<li><div><h2>${t}</h2><p>借给${who}</p></div><p class="when">${when}</p><button type="button">还回来了</button></li>`).join('');
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { b.textContent = '已经还了'; b.disabled = true; } });

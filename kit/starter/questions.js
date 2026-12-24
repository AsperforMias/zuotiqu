// 起步题目：两份独立初稿二选一，再调松紧和主色。复制整个目录，把 pages/ 换成自己的页面，再改下面这些。
globalThis.PICKER = {
  id: 'starter',
  title: '借书单',
  port: 47730,
  site: { dir: 'pages' },
  pages: [{ id: 'list', name: '借书单', url: '/index.html', ready: 'li' }],
  questions: [
    { id: 'look', step: '样子', type: 'single', title: '借出去的书，哪种列法更清楚？', opts: [
      { id: 'a', name: '一行一本', say: '到期最早的排最上面。', base: '/a' },
      { id: 'b', name: '一格一本', say: '每本书一个方块，到期日写得最大。', base: '/b' },
    ] },
    { id: 'gap', step: '松紧', type: 'adjust', title: '排得多松？', controls: [
      { type: 'slider', id: 'gap', name: '松紧', min: 8, max: 28, value: 16, unit: 'px', lo: '紧', hi: '松', set: { '--gap': '{v}px' } },
    ] },
    { id: 'brand', step: '主色', type: 'adjust', split: true, title: '按钮用什么颜色？', controls: [
      { type: 'color', id: 'main', name: '主色', look: 'ring', value: { light: { h: 245, l: .48, c: .12 }, dark: { h: 245, l: .76, c: .1 } },
        hue: [200, 330], depth: { light: [.34, .66], dark: [.55, .88] }, set: { '--brand': '{v}', '--brand-ink': '{ink}' },
        check: [{ name: '按钮上的字', text: '{ink}', on: '{v}', min: 4.5 }] },
    ] },
  ],
};

// 花店订单页：一个虚构的例子，八种写法都用上了。改题目只改这一份，改完关掉再开。
globalThis.PICKER = {
  id: 'flower-shop',
  title: '花店订单页',
  port: 47730,
  site: { dir: 'pages' },
  theme: { attr: 'data-theme', storage: 'flower-theme' },
  pages: [
    { id: 'list', name: '今天的订单', url: '/orders.html', ready: '.order' },
    { id: 'one', name: '打开一单', url: '/order.html?id=3', ready: '.one h1' },
    { id: 'stems', name: '要备的花材', url: '/stems.html', ready: 'tbody tr' },
  ],
  questions: [
    { id: 'layout', step: '排法', type: 'single', title: '今天的订单，怎么排最好找？', pages: ['list'], opts: [
      { id: 'rows', name: '一行一单', say: '从早到晚往下排，一眼扫过去。', set: { 'data-layout': 'rows' }, from: '常见的收件箱式列表' },
      { id: 'time', name: '按时段分开', say: '上午、下午、晚上各一段，先做哪些看得出来。', set: { 'data-layout': 'time' }, from: '日历的日程视图' },
      { id: 'board', name: '三列看板', say: '待扎、扎好、送出各一列，做完一单就挪到右边。', set: { 'data-layout': 'board' }, from: '任务看板' },
      { id: 'split', name: '左边挑右边看', say: '左边点一单，右边直接看全，不用来回翻。手机上只有左边。', set: { 'data-layout': 'split' }, from: '邮件客户端的双栏' },
    ] },
    { id: 'info', step: '看什么', type: 'multi', title: '每张订单上，要直接看到哪些？', pages: ['list'], fixed: true, max: 3, value: ['photo', 'note'], opts: [
      { id: 'photo', name: '花束图', say: '一看图就知道是哪束。', set: { 'data-info': 'photo' } },
      { id: 'note', name: '卡片留言', say: '写卡片时不用再点进去。', set: { 'data-info': 'note' } },
      { id: 'price', name: '价钱', say: '客人问起来马上答得出。', set: { 'data-info': 'price' } },
      { id: 'rider', name: '谁去送', say: '出门前好分单。', set: { 'data-info': 'rider' } },
    ] },
    { id: 'photo', step: '图放哪', type: 'single', title: '花束图放在哪？', pages: ['list'], when: { info: ['photo'] }, skip: '上一题没有选「花束图」，这题用不上。', opts: [
      { id: 'left', name: '左边小方图', say: '字和图并排，一屏能看到更多单。', set: { 'data-photo': 'left' } },
      { id: 'round', name: '左边小圆图', say: '和小方图一样大，边角更软。', set: { 'data-photo': 'round' } },
      { id: 'top', name: '顶上大图', say: '花看得最清楚，一屏看到的单会少。', set: { 'data-photo': 'top' } },
    ] },
    { id: 'card', step: '底', type: 'single', split: true, title: '每张订单用哪种底？', pages: ['list', 'stems'], opts: [
      { id: 'line', name: '细线框', say: '干净的底，一圈细线。', set: { 'data-card': 'line' } },
      { id: 'tint', name: '跟着花的颜色', say: { light: '粉的花就是淡粉底，黄的花就是淡黄底。', dark: '粉的花就是暗粉底，黄的花就是暗黄底。' }, set: { 'data-card': 'tint' } },
      { id: 'flat', name: '不要框', say: '只用一条线隔开，最省地方。', set: { 'data-card': 'flat' } },
    ] },
    { id: 'feel', step: '松紧', type: 'adjust', title: '排得多松、边角多圆？', pages: ['list', 'one'], controls: [
      { type: 'slider', id: 'gap', name: '松紧', min: 6, max: 24, value: 14, unit: 'px', lo: '紧', hi: '松', set: { '--gap': '{v}px' } },
      { type: 'slider', id: 'radius', name: '边角', min: 0, max: 22, value: 10, unit: 'px', lo: '方', hi: '圆', set: { '--radius': '{v}px' } },
      { type: 'switch', id: 'big', name: '送达时间放大', value: false, on: { 'data-big-time': '1' } },
    ] },
    { id: 'brand', step: '主色', type: 'adjust', split: true, title: '按钮和选中的地方用什么颜色？', pages: ['list', 'one'], say: '灰的地方字看不清，拖不过去。', controls: [
      { type: 'color', id: 'main', name: '主色', look: { light: 'ring', dark: 'bar' }, value: { light: { h: 12, l: .5, c: .16 }, dark: { h: 12, l: .76, c: .11 } },
        hue: [-40, 160], depth: { light: [.34, .7], dark: [.5, .88] }, vivid: [.03, .18], ink: ['#ffffff', '#1c2321'], set: { '--brand': '{v}', '--brand-ink': '{ink}' },
        check: [{ name: '按钮上的字', text: '{ink}', on: '{v}', min: 4.5 }, { name: '能点的字', text: '{v}', on: { light: '#eff1f1', dark: '#2b3331' }, min: 4.5 }] },
    ] },
    { id: 'done', step: '划掉', type: 'try', title: '花扎好了，怎么划掉这一单？', pages: ['list'], opts: [
      { id: 'swipe', name: '往右拖', say: '按住订单往右拖，拖够了松手就算。', set: { 'data-done': 'swipe' } },
      { id: 'hold', name: '按住一会儿', say: '按住按钮，填满才算，不怕碰到。', set: { 'data-done': 'hold' } },
      { id: 'tap', name: '点一下', say: '点一下就算，点错了马上能撤回。', set: { 'data-done': 'tap' } },
    ], try: { hint: '在下面亲手试几单。', reset: true, slow: 2000, drag: { opt: 'swipe', from: '.order[data-next]', dx: 420 } },
      controls: [{ type: 'slider', id: 'far', name: '拖多远算数', min: 15, max: 60, value: 35, unit: '%', lo: '近', hi: '远', when: { done: ['swipe'] }, set: { '--far': '{v}' } }] },
  ],
  end: { pages: ['list', 'one', 'stems'] },
};

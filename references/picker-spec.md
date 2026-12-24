# 选择器：出题、搭建、开关

外壳在 `kit/`，不用改。一个新选择器 = 一个选择器目录（`<题目>/picker`）= 一份 `questions.js` 加上要给用户看的页面。

## 1. 开起来

需要 Node 18 以上，不装依赖。下面的 `KIT` 填本 skill 里 `kit/` 的绝对路径；`<题目>/picker` 由复制生成，不要先建，否则会套进一层。

```sh
KIT="<本 skill 目录>/kit"
cp -R "$KIT/starter" "<题目>/picker"
sh "$KIT/start.sh" "<题目>/picker" --port 47730
sh "$KIT/stop.sh"  "<题目>/picker" --port 47730
```

先看一眼各种题型长什么样，照着例子的 `questions.js` 改最快。例子要复制出来再开，答案才不会写进本 skill 的目录：

```sh
cp -R "$KIT/../examples/flower-shop" "<题目>/example"
sh "$KIT/start.sh" "<题目>/example" --port 47739
sh "$KIT/stop.sh"  "<题目>/example" --port 47739
```

端口被占时会说清楚，换一个就行；开和关要写同一个 `--port`。一份选择器占一段 10 个端口，哪个给谁用见 [sessions.md](sessions.md)「机器和进程」。

- 答案在 `<题目>/picker/answers/`：`answers.md` 给人看，`answers.json` 给程序用。改动自动存，刷新、关掉重开都接着答。
- `id` 只用英文、数字、横线，单选和多选至少两个选项，`when` 只能指向前面的题。写错了，启动时会说清错在哪。
- 改了 `questions.js` 要关掉再开；页面文件改了刷新就行。
- `--fresh` 从头开始，旧答案改名留底。
- **测试一律用副本**：换端口，再用 `--out` 换答案目录，和正式的互不影响。答案都放在这份选择器自己的目录里，各用各的：制作自测 `--port 47738 --out "<题目>/picker/test-answers"`，走查 `--port 47731 --out "<题目>/picker/walk-answers"`，主会话 `--port 47736 --out "<题目>/picker/main-answers"`。停副本时带同样的 `--port` 和 `--out`，答案目录对不上就不停。
- 只监听 127.0.0.1。用户正在用的那一份不改、不重启；要改就另开目录和端口。

## 2. 放页面

| 情况 | 写法 |
|---|---|
| 全新页面、独立初稿 | `site: { dir: 'pages' }`，普通 html/css/js |
| 每个方向一份独立初稿 | 各放一个子目录，选项里写 `base: '/a'`、`base: '/b'` |
| 已有项目，本地开发服务正在跑 | `site: { proxy: 'http://127.0.0.1:5173' }` |
| 已有项目，有构建好的文件 | `site: { dir: '/绝对路径/dist', spa: '/index.html' }` |

套真实项目时，项目文件一个字不改。外壳发页面时插进一行脚本，把选项的标记写到 `<html>` 上；方向的样式写在选择器目录的 `overrides.css`，在 `site` 里带上：`site: { proxy: 'http://127.0.0.1:5173', css: 'overrides.css', adapter: 'adapter.js' }`。每条规则都以标记开头，没选到的方向就不受影响：

```css
html[data-card="ticket"] .order-card { border-style: dashed; }
html[data-card="ticket"][data-theme="dark"] .order-card { border-color: #4b5a52; }
```

页面要先登录或要等数据时，在 `site.adapter` 指到的脚本里写（三个函数都可省）：

```js
window.pickAdapter = {
  async enter() { /* 没登录就点示例账号 */ },
  ready() { return !!document.querySelector('.order-card'); },
  reset() { /* 「重新来一遍」时把页面恢复原样 */ }
};
```

只用示例账号和虚构数据。

## 3. 出题

- 第一题选整体最接近哪一个，后面选局部，局部题不超过 6 道。待定项更多就按主题拆成几份选择器，先好的先给。
- 每题都放在真实页面里比，选完页面马上变，后面的题沿用前面的选择。
- 只问看得出差别、会影响结果的；答过的不再问。
- 问法用大白话。「点开一张订单，在哪儿看详情？」好过「详情页承载方式」。
- 选项只叫看得见的样子，例如「虚线边、像小票」。不写推荐、不写哪个是现状；学自哪家写在 `from`，它只进答案文件，网页上不显示。
- **顺序交给外壳打乱**：排第一的和默认选中的会占便宜。两种情况写 `fixed: true`：大小、多少这类本来有次序的；第一题，要和总览图的顺序一致。
- **不必样样出题**：字号、行高、导航这类用设计系统或平台的常规值，出处表写「常规值，用户没表态」；用户提过的、几种做法一眼看得出差别的才出题。
- **能调的都给合适的默认值**：取有出处的数值，或范围里最稳妥的一档，用户不碰也好看。滑杆两头都要能用，拖到底字仍看得清。
- **亮色暗色默认分开选**：凡是颜色、材质、光影的题写 `split: true`。同一个颜色在两边很少都好看，两边的值各自调。布局、流程题不用分。
- 手感题用 `try`，让他亲手拖、滑、点；截图和自动演示不算。加载类开 `slow`，不然本机太快看不到；它只拖慢页面自己发的请求，没有请求就没效果。独立初稿只收 GET，假的提交就读一个 json 文件。
- 后面的题只对某些选择有意义时写 `when`，外壳会自动跳过。

按要问的事挑题型：

| 要问的 | 写法 |
|---|---|
| 几种里挑一种 | `type: 'single'` |
| 哪些要、哪些不要 | `type: 'multi'`，可配 `min`、`max`、`value` |
| 要不要某个效果 | `type: 'adjust'` 加 `switch` 控件 |
| 多大、多快、多密 | `slider` 控件，必有 `min`、`max`、`value` |
| 什么颜色 | `color` 控件，必有 `value`、`hue`、`depth`，再配 `check` |
| 拖起来、点起来怎么样 | `type: 'try'` |

控件能挂在任何题型上，例如选「虚线边」的同时调粗细。

外壳给每题配好了：喜欢 / 不要、两个并排、都不行、写一句话、上一步、亮暗切换、电脑手机宽度、顶上的进度，以及最后亮暗并排的总结页。

## 4. questions.js

一份能跑的最小写法：

```js
globalThis.PICKER = {
  id: 'order-card',
  title: '订单卡片',
  port: 47730,
  site: { dir: 'pages' },
  pages: [{ id: 'list', name: '订单列表', url: '/orders.html', ready: '.order-card' }],
  questions: [
    {
      id: 'card', step: '卡片', title: '订单卡片哪种最顺眼？', type: 'single', split: true, pages: ['list'],
      opts: [
        { id: 'ticket', name: '虚线边、像小票', set: { 'data-card': 'ticket' }, from: '甲家收据页，refs/同类竞品/甲-收据.png' },
        { id: 'solid', name: '实底、大圆角', set: { 'data-card': 'solid' }, from: '乙家订单列表，refs/成熟产品/乙-列表.png' }
      ]
    },
    {
      id: 'gap', step: '疏密', title: '卡片之间离多远？', type: 'adjust', pages: ['list'],
      controls: [{ type: 'slider', id: 'gap', name: '疏密', min: 8, max: 24, step: 1, value: 14, unit: 'px', lo: '密', hi: '疏', set: { '--gap': '{v}px' } }]
    },
    {
      id: 'brand', step: '主色', title: '按钮用什么颜色？', type: 'adjust', split: true, pages: ['list'],
      controls: [{
        type: 'color', id: 'brand', name: '主色', look: 'ring',
        value: { h: 150, l: 0.45, c: 0.09 }, hue: [-40, 160], depth: [0.32, 0.6],
        ink: ['#ffffff', '#16201b'],
        set: { '--brand': '{v}', '--brand-ink': '{ink}' },
        check: [{ name: '按钮上的字', text: '{ink}', on: '{v}', min: 4.5 }]
      }]
    }
  ]
};
```

还没走到的题不写选项标记，所以页面在没有标记时也要完整好看；控件的默认值一打开就生效。

页面样式照标记和变量写：`[data-card="ticket"] .order-card { … }`、`gap: var(--gap)`、`background: var(--brand)`。

### 每道题的字段

| 字段 | 意思 |
|---|---|
| `id` `step` `title` | 英文短名、进度条上的短名、题目 |
| `type` | `single` 单选、`multi` 多选、`adjust` 只有控件、`try` 亲手试 |
| `say` | 题目下的一句说明，可省 |
| `pages` | 这题看哪几页，写 `pages` 里的 id，进题自动打开第一个 |
| `opts` | `{ id, name, say, set, base, from }` |
| `controls` | 开关、滑杆、颜色 |
| `split: true` | 亮暗分开选，自动变成两步（`card.light`、`card.dark`） |
| `when` `skip` | `when: { info: ['photo'] }` 是 info 选了 photo 才问，多个键要同时满足；依赖控件时写 `'题id.控件id': [true]`。`skip` 是跳过后点回去看到的说明 |
| `fixed: true` | 按写的顺序放 |
| `min` `max` `value` | 多选：最少、最多、一开始勾上的 |
| `try` | `{ hint, reset: true, slow: 2000, drag: { opt, from, to, dx } }`。`reset` 出「重新来一遍」；`slow` 出「网慢一点」，单位毫秒；`drag` 告诉走查脚本先选哪个选项（`opt`，可省）、拖哪个元素（`from`），拖到 `to` 或横移 `dx` 像素。`to` 只认第一个匹配的，有藏着的写 `.plot:visible`；手机宽度下外壳占掉近一半高，落点要一打开就在屏幕里 |

选项和控件里的任何值都能写成 `{ light: …, dark: … }`，亮暗分开选的题用它给两边各自的默认值和范围，例如 `value: { light: 14, dark: 18 }`。多选的同名标记用空格连起来，样式写 `[data-info~="photo"]`。

### 控件

开关：

```js
{ type: 'switch', id: 'big', name: '时间放大', value: true, on: { 'data-big': '1' }, off: {} }
```

颜色：`value` 用 OKLCH（`h` 色相、`l` 深浅、`c` 鲜艳）或 `'#2f6b4a'`；`look` 是 `ring` 色相环或 `bar` 色相条；`hue`、`depth`、`vivid` 是各自能调的范围，`vivid` 不写就不出「鲜艳」这一条。`ink` 是字色候选，自动取最清楚的。`check` 任何一条不够，那个位置就拖不过去，旁边写明原因。颜色当链接或细线用时，也加一条它对页面底色的 `check`。底色由前面的题决定时，`check` 拿不到选的是哪种，填几种底色里最难看清的那种。

范围从调研来的色号往两边放，让用户怎么拖都不会离谱。

### 其他顶层字段

| 字段 | 意思 |
|---|---|
| `theme` | 页面怎么切亮暗。默认 `{ attr: 'data-theme', light: 'light', dark: 'dark', storage: 'theme' }`；用类名切就写 `attr: 'class'` |
| `always` | 一直写在 `<html>` 上的标记，能分亮暗：`{ '--brand': { light: '#2f6b4a', dark: '#7fc3a0' } }`。下一轮用它带上已经选定的 |
| `pages[].scroll` | 打开后滚到哪个元素。两题的页面网址一样时不会重开，也就不滚；给其中一个加个参数，例如 `/index.html?try=1` |
| `end` | `{ pages: ['list'] }`，总结页看哪几页 |

### 亲手试的页面怎么配合

都可省，写了更准：

- 外壳点「重新来一遍」时页面收到 `pick:reset` 事件。页面自己恢复并调用 `preventDefault()`；没监听就整页重开。
- 用户真做成一次时，页面发 `dispatchEvent(new CustomEvent('pick:did', { detail: '拖过去了' }))`，外壳记下试了几次。

## 5. 交给用户前

```sh
node "$KIT/walk/walk.cjs" "<题目>/picker" --one --shots "<题目>/picker/shots"
```

脚本自己开一份临时副本，用两种浏览器内核从头走到确认，截图、查报错，并核对正式答案没被动过，走完自己关掉。两种内核各走电脑、手机两种宽度，共四趟。`--one` 一趟接一趟，浏览器一次开一个，只占一个端口；没有别的会话在用浏览器时可以去掉，同时走几趟，占四个端口。端口从正式端口加 2 往后数，用 `--port` 换一段。碰到正式那份的端口或已经开着的副本，它一趟也不走，什么都不停。

浏览器驱动是可选的：已经装过 `playwright-core` 的，用 `--playwright <它所在的目录>` 指过去。只有浏览器、没有驱动的，先问过用户，再装到 `<题目>/tools/`（`npm i --ignore-scripts playwright-core@<版本>`），不动项目依赖。驱动和浏览器的版本要对上：看浏览器缓存目录 `ms-playwright` 里文件夹末尾的编号（mac 在 `~/Library/Caches/`，Linux 在 `~/.cache/`，Windows 在 `%LOCALAPPDATA%`），选包里 `browsers.json` 编号相同的那一版，多半是最近几版之一。没装时脚本打印手工清单（也在 `kit/walk/manual.md`），退出码为 2，照清单在两种浏览器里手工走一遍；只缺一种内核时退出码也是 2，手工补缺的那种。

然后派人走查，见 [walkthrough.md](walkthrough.md)。

## 6. 读答案

先看 `answers.json` 的 `status`：

| 值 | 意思 | 做什么 |
|---|---|---|
| `answering` | 还在选 | 等；他在对话里说了话就先处理 |
| `early` | 他写了话，点了「先按我写的改」 | **停下来处理，不等他答完** |
| `confirmed` | 点了「就按这个做」 | 处理完他写的话，再写方案 |

每题在 `results[]` 里：

- `note`、`noteWhenNone`：他写的话，最先看。顶层的 `note` 是最后总的一句。
- `status`：`picked` 选了，`none` 都不行，`open` 没答，`skipped` 依赖不满足用不上。
- `picked`、`names`、`from`：选了什么、学自哪家。`liked`、`disliked`：喜欢和不要。
- `controls`：滑杆、开关、颜色的值和对比度。
- `looked`：每个选项看过几次，次数多的说明在犹豫。`tried`：亲手试了几次。

控件的值只从 `results[].controls` 读，定下的题（`picked`）里总是全的，没动过的按默认值列出。`state.set` 是内部记录，定下一题时会把默认值补写进去，不能用来判断用户动没动过。要判断就看 `history`：动过会有一行「疏密：疏密 16px」（进度条短名、控件名、值），没有就是没碰过的默认值。

顶层的 `history` 是修改记录；`marks` 是最后写到页面上的全部标记，亮暗各一份，落地时照它写。

接着按 [iterate.md](iterate.md) 处理。

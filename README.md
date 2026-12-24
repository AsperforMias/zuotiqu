# 做题区

<p align="center"><img src="docs/hero.jpg" alt="就算是为了 Agent 好吗，对 UI 使用「做题曲」吧" width="720" /></p>

**更适合中国宝宝的 UI 设计 Skill —— zuotiqu「做题曲」来啦**

众所周知，中国人热爱且擅长做题，这个 skill 会强迫 agent 帮你生成多套 UI 配色/布局/视觉方案，你只需要从中做出选择。

有什么比做题更让中国人又爱又恨呢？即使有了 AI 我们依然离不开做题，是的，做题我们爱你！

就算是为了 Agent 好吗，对 UI 使用「做题曲」skill 吧！

![两种排法并排比较](docs/compare.png)

## 为什么做这个

让 AI 改界面，常见的过程是这样：它做一版，你说不对；它再改一版，还是不对。你知道哪里不舒服，但说不出该改成什么。

选比说容易。所以这里有一条规矩：每个设计决定只能有两种来源，要么来自调研到的真实产品，要么是你亲手选的。两样都没有的，就去调研，或者变成一道题。

另一条规矩是，AI 不能替你删方向。它觉得不好看的，也得摆出来给你看。我们吃过这个亏：它自作主张换掉的那一版，正好是最后想要的那一版。

## 题目长什么样

- 单选、多选、开关、滑杆，每题都能选「都不行」，也能写一句话
- 两个选项并排看，随时切亮色暗色、电脑手机宽度
- 亮色和暗色可以分开选，同一个颜色很少两边都好看
- 调颜色有色环，但只能在限定范围里调，字会看不清的地方拖不过去
- 拖、划、长按这类手感，直接在页面上试
- 答案自动存在本机，刷新或关掉重开都能接着答

![在限定范围里调颜色](docs/color.png)

## 先玩一下

需要 Node.js（在 22 上跑过），不用装别的依赖。

```sh
git clone https://github.com/AsperforMias/zuotiqu.git
cd zuotiqu
sh kit/start.sh examples/flower-shop
```

打开 <http://127.0.0.1:47730/>。这是一家虚构花店的订单页，九步，各种题型都有。玩完关掉：

```sh
sh kit/stop.sh examples/flower-shop
```

## 装成 skill

```sh
git clone https://github.com/AsperforMias/zuotiqu.git ~/.claude/skills/zuotiqu
```

然后在 Claude Code 里直接说你想改什么：

```text
/zuotiqu 我们的订单页太乱了，想清爽一点，但说不清要什么样
```

其他能读 `SKILL.md` 的 agent 工具也可以用，放进它自己的 skills 目录就行。

## 它怎么干活

```text
你说需求
  → 调研：同类产品、成熟产品，国内国外都看
  → 核对：换一个会话去查来源和数值
  → 判定：做 / 不做 / 让你选
  → 撮合：列出几个方向，先给你一张总览图
  → 做题：你在网页上选、调、写
  → 按你写的话进下一轮，直到你确认
  → 出方案，先落地一个真实页面
```

调研和核对分给不同的会话，做网页的和试用网页的也不是同一个，免得自己检查自己。大题目可以多开几个会话同时跑，小题目一个会话按顺序做完就行。怎么分、谁交给谁，写在 [references/sessions.md](references/sessions.md)。

## 只想用这个网页

不走整套流程也可以。复制 `kit/starter/`，换上你的页面，改一份 `questions.js`：

```js
{ id: 'gap', step: '松紧', type: 'adjust', title: '排得多松？', controls: [
  { type: 'slider', id: 'gap', name: '松紧', min: 8, max: 28, value: 16, unit: 'px',
    lo: '紧', hi: '松', set: { '--gap': '{v}px' } },
] }
```

选项通过 `<html>` 上的属性和 CSS 变量改变页面，所以也能套在已有的项目上，不用改页面文件。全部写法见 [references/picker-spec.md](references/picker-spec.md)。

![亲手试：往右拖、按住或点一下](docs/swipe.png)

## 目录

| 位置 | 是什么 |
|---|---|
| `SKILL.md` | 主流程，每一步写了怎样才算做完 |
| `references/` | 任务书、调研、判定、走查、迭代等细则和提示词 |
| `kit/` | 选择器网页的外壳、起步模板、自动走查脚本 |
| `examples/flower-shop/` | 花店例子 |

## 要知道的几件事

- 网页只监听 `127.0.0.1`，别的设备打不开，答案也只存在本机。
- 网页不会通知 agent。你选完，回对话里说一声。
- 界面和文档目前只有中文。
- 自动走查要另装 `playwright-core`，不装也能用，照 [手工清单](kit/walk/manual.md) 走就行。
- 流程里调研、核对、判定这几步用多个会话真跑过；撮合到落地之间的分工，多会话的跑法只推演过。遇到卡住的地方，欢迎提 issue。

## 许可

[MIT](LICENSE)

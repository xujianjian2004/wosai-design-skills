# 移动端交互（Mobile Interaction）

两条完全不同的路径，先分清你在做哪一条：

- **手机原生页（H5 / App 壳）** → 本篇 §一–§六，触摸地板与 H5 版式数值见 §九。设计目标就是手机，视口是设备宽度。
- **桌面页在手机上不破** → 本篇 §七（移动地板）。页面主体在桌面，手机只是不能崩。

这两者的义务不同。把桌面页的规则套到手机原生页上，会得到一个"缩小版网页"；把手机原生页的拇指区反转套到桌面页上，会得到一个布局怪胎。

前置：`anti-cheap.md` 的硬禁令与数值下限同样生效。

---

## 一、viewport 契约

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no">
```

`viewport-fit=cover` 是让 `env(safe-area-inset-*)` 生效的前提。没有它，刘海屏与 Home 指示条区域拿不到内边距值，所有 safe-area 数学都等于 0。

`maximum-scale=1, user-scalable=no` 关掉双击缩放——固定框 UI 一旦被双击放大就立刻"露馅"（露出桌面背景、fixed 元素错位）。
**唯一例外**：纯阅读页（长文、文章、移动端官网）要**去掉**这两个参数——它没有固定框要保护，却剥夺了需要放大的人的 pinch-zoom 权利。

**滚动架构反转**：手机原生页不要用 `body` 滚动。

```css
html, body { height: 100%; overflow: hidden; }        /* 锁死 body */
#app { height: 100%; overflow-y: auto; -webkit-overflow-scrolling: touch; }  /* 滚容器 */
```

框内高度用 `100%` 不是 `100dvh`：容器已被 flex 父级夹住，`dvh` 在 iOS 地址栏收起时白白触发一次重排。
（反过来，**滚 `body` 的普通移动页**才该用 `100dvh` 应对地址栏高度变化——两条路径别混。）

原因：`body` 滚动会让 `position: fixed` 的底栏在 iOS Safari 上随地址栏收起而跳动，且无法可靠地在 sheet 打开时禁止背景滚动。锁 `body` + 滚 `#app` 之后，fixed 元素真正固定，sheet 的背景锁定只需要给 `#app` 加 `overflow: hidden`。

## 二、safe-area 数学

不要写 `padding-bottom: 34px`。写公式，让它在没有刘海的设备上自动归零：

```css
.tab-bar {
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 12px);
}
.sticky-buy-bar {
  bottom: calc(env(safe-area-inset-bottom, 0px) + 11px);
}
.top-bar {
  padding-top: calc(env(safe-area-inset-top, 0px) + 8px);
}
```

**滚动容器必须为底部栏预留内边距**，否则最后一行内容永久藏在 TabBar 底下（这是 H5 第一大成版缺陷，桌面预览框里看不见）：

```css
#app { padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 108px); }
/* 108 = 62 高的悬浮条 + 16 间距 + 30 余量；多 tab 时每个 .view 都要各留一份，别只补第一个 */
```

横屏时左右也有 inset（刘海在侧面）：
```css
.page { padding-left: max(16px, env(safe-area-inset-left));
        padding-right: max(16px, env(safe-area-inset-right)); }
```

**陷阱**：`env()` 的 fallback 值必须写（`env(safe-area-inset-bottom, 0px)`）。部分安卓 WebView 不支持 `env()`，整个 `calc()` 会失效导致 padding 归零，底栏贴到屏幕边缘。

## 三、拇指区反转

桌面页的主操作在**顶部**（导航栏、header CTA）。手机原生页必须反转：**主操作在底部**。

原因不是审美，是生理：单手握持时拇指的自然弧线覆盖屏幕下半部，顶部需要改变握姿才能触及。

| 元素 | 桌面 | 手机原生 |
|---|---|---|
| 主导航 | 顶部横向 | 底部 TabBar（3–5 项） |
| 主 CTA | 首屏右上或 hero 内 | 底部 sticky 条 |
| 次级操作 | 顶部工具栏 | 顶部（可接受，低频） |
| 破坏性操作 | 就近 | 需要二次确认，且不放在拇指热区中心 |

**TabBar 项数**：3–5 个。超过 5 个就该有"更多"抽屉，或者信息架构本身有问题。
每个 tab 的热区 ≥ 44×44px，即使图标只有 24px。

## 四、底部 sheet 手势（核心难点）

sheet 是移动端最难的交互，因为它同时是**拖拽**（必须 1:1 跟手）和**动画**（必须有回弹）。
把这两件事混在一起实现，就会得到"拖着有延迟"或"松手后跳一下"。

### 四段跟手链

```
1:1 跟随 → 阻尼 → commit 判定 → snap 到 detent
```

**① 1:1 跟随**：拖拽中，位移**必须**直接等于手指位移，零延迟。

在 Compose 里这意味着用 `snapTo` 而不是 `animateTo`：
```kotlin
// 错误：animateTo 会启动一个弹簧去追目标值，视觉上就是"跟手有延迟"
scope.launch { offset.animateTo(newValue) }
// 正确：直接设值
scope.launch { offset.snapTo(newValue) }
```
Web 里对应的是：拖拽中直接写 `transform: translateY()`，**不要**加 `transition`。
`transition` 只在松手后的 snap 阶段才加上。

**② 阻尼**：拖到边界之外（上拉到顶、下拉超过关闭点）时，位移要衰减，不能线性跟随。

用 `tanh` 或平方根做软钳制：
```js
const damped = (raw, limit) => Math.sign(raw) * limit * Math.tanh(Math.abs(raw) / limit);
```
Android 液态玻璃库对过拉的 sheet 用一个 `ProgressConverter`：`progress > 1` 之后走 `convert(progress - 1)`，把超出部分压缩进 `[1, 1.15]` 这样的窄区间。

**③ commit 判定**：松手时决定去哪个 detent。

**必须双条件 OR**——只看位置或只看速度都是错的：

```js
const shouldDismiss =
  offsetY > height * 0.5 ||        // 位置：拉过一半
  velocityY > 0.55;                // 速度：快速轻扫（px/ms）
```

**速度测量的陷阱**：不能用整段拖拽的平均速度，也不能用最后一帧的瞬时速度。
- 瞬时速度（最后一帧）：手指停一下再松开 = 0，用户明明拉了大半屏却不关闭。
- 全程平均速度：慢慢拖到底再松手 = 很低，但该关闭。
- **窗口化测速**：取松手前约 100ms 窗口内的位移/时间。这是唯一同时正确的做法。

Android 实现用 `VelocityTracker` 加时间戳采样，再除以量程归一（toggle 除以 `50f`，bottom tabs 除以 `10f`，sheet 除以 `maxDragHeight`）。

**detent 判定顺序**：先按位置落到最近的 detent，再用速度**覆盖一档**。
不要反过来——先按速度会在一格内快速轻扫时直接跳过两档。

**④ snap**：弹簧回弹到目标 detent。这一阶段才允许动画。

### sheet 的弹簧参数

来自 Kyant 液态玻璃库的实测值（Compose `spring(dampingRatio, stiffness, visibilityThreshold)`）：

| 用途 | dampingRatio | stiffness | 说明 |
|---|---|---|---|
| 上滑展开 | `0.5` | `300` | 欠阻尼，有轻微回弹，感觉"活" |
| 下滑关闭 | `1.0` | `300` | 临界阻尼，不回弹，关闭要干脆 |
| 拖拽中的值 | `1.0` | `1000` | 高刚度临界阻尼 = 跟手 |
| 按压缩放 X | `0.6` | `250` | 与 Y 刻意不同 |
| 按压缩放 Y | `0.7` | `250` | 非均匀回弹，避免"橡胶感"太假 |
| 弹出菜单入场 | `0.55` | `380` | scale 0.75→1.0 + alpha 0→1 |

**关键设计**：X 轴与 Y 轴的 `dampingRatio` 和 `stiffness` **故意不同**（0.6/250 vs 0.7/250）。
两个轴参数相同时，形变回弹是均匀缩放，看起来像 CSS `scale()`；参数不同时，才有"软材料"的非均匀回弹感。

**`stiffness` 推荐区间 200–500**。超过 500 会抖动（弹簧在每帧之间过冲）。

### Web 实现要点

```js
// 单指针 + 捕获，pointerup 与 pointercancel 双出口
el.setPointerCapture(e.pointerId);
el.addEventListener('pointerup', end);
el.addEventListener('pointercancel', end);   // 漏这个 = 系统手势打断后 sheet 卡在拖拽态
```

`pointercancel` 必须处理。来电、系统手势返回、通知下拉都会触发它，漏掉之后 sheet 会永久停在半拖拽状态。

**FLIP 动画**（sheet 从卡片展开成全屏）需要**双 `requestAnimationFrame`**：
```js
el.style.transform = `translate(${dx}px,${dy}px) scale(${s})`;  // 第一帧：设起始态
requestAnimationFrame(() => requestAnimationFrame(() => {        // 双 rAF
  el.style.transition = 'transform .32s cubic-bezier(.22,1,.36,1)';
  el.style.transform = 'none';
}));
```
单 `rAF` 不够——浏览器可能把两次样式修改合并到同一次布局里，动画直接消失。这是承重的，不是迷信。

### 关闭态的 transform 要超出 100%

```css
.sheet { transform: translateY(102%); }   /* 不是 100% */
```
`100%` 会在圆角处露出 1px 的边。带阴影的 sheet 用 `calc(100% + 28px)`。

### sheet 的三样免费"原生感"

- **背后的页面要后退，不只是变暗**。`scale(.94) + blur(2.4px)` 同时给——只降透明度（scrim）读起来是"禁用"，不是"在后面"。
- **grab handle 常驻**：`42×4px`、`border-radius 99px`、约 14% 墨色。它是用户判断"这块能拖 / 能划掉"的唯一线索，哪怕还没上手。
- **遮罩可点关闭**。sheet 从底部升起是原生约定（divergence §0：OS 家具有肌肉记忆，不许为了"新"改它的方位）；居中缩放入场的是 modal，是另一种东西，别混。

### 手势的深水区（漏了立刻露馅）

- **`touch-action` 要跟着手势方向设**：纵向拖拽的把手用 `touch-action: none`（全交给 JS）；横向滑动行用 `touch-action: pan-y`——纵滚仍归页面，否则你在横滑区里把上下滚也吞了（见 §九轴锁定）。
- **`getCoalescedEvents()` 找回丢掉的采样**：120Hz 屏一帧内采多个点，浏览器只派发最后一个。画路径（手写 / 签名 / 涂鸦）时直接 `lineTo` 派发点，快速笔画会画成可见的多边形。取 `e.getCoalescedEvents?.() ?? [e]`，用真实采样点做贝塞尔控制点、两采样中点做端点，才平滑。
- **可中断的弹簧交接（§3 detent 的进阶）**：飞行途中被重新抓住时，**读取当前渲染位置 + 实测速度**接着走，**绝不重置到上一次的目标位**；松手把带符号的速度带进回弹弹簧。单位坑：本文测速是 **px/ms**，弹簧若收 px/s 要 `×1000`；别拿"剩余距离"归一（剩余为 0 会除零）。
- **多档 sheet：松手不许停在两档之间**。停在两 detent 之间是 bug 不是自由——下一次手势没有确定起点。到不了下一档就回弹到最近的。第二层 sheet 覆盖第一层时，第一层也要后退（`translateY(-10px) scale(.94)`），否则用户以为"内容变了"而非"多了一层"；**超过两层就改用 push 页**。
- **push 转场：旧页必须让位**。新页 `translateX(100%→0)` 时旧页要 `translateX(→-28%) scale(.94)` + 34% 遮罩。旧页纹丝不动，新页就像贴上去的贴纸。

## 五、按压反馈

按压不是"变暗"。它是**三层同时变化**：视觉反馈 + 形变 + 光影。

### 透明度分级（Material Ripple 默认值）

| 状态 | alpha |
|---|---|
| hovered | `0.08` |
| pressed | `0.10` |
| focused | `0.10` |
| dragged | `0.16` |

拖动态比按压态更重，因为拖拽时用户需要确认"我还抓着它"。

### 液态玻璃的按压光影公式

`p` = 按压进度 `0→1`：

```
highlight alpha  = 0.15 + 0.35p
shadow alpha     = 0.08 + 0.22p
innerShadow 半径 = 4dp + 8dp·p
innerShadow alpha= 0.1 + 0.3p
```

**线性增强**，不是阶跃。按压过程中光影连续变强，才有"材料被压下去"的物理感。

### 形变公式（拖拽跟随型）

```
scale        = lerp(1, 1 + 4dp/height, p)          // 容器；纯图标按钮用 lerp(1, 1.15, p)
translationX = minDim * tanh(0.05 * offsetX / minDim)   // 0.05 = initialDerivative
angle        = atan2(offsetY, offsetX)
scaleX      += (4dp/height) * |cos(angle) * offsetX / maxDim| * min(w/h, 1)
scaleY      += (4dp/height) * |sin(angle) * offsetY / maxDim| * min(h/w, 1)
```

`maxDragScale = 4dp/height` 与 `initialDerivative = 0.05` 是**可调的两个旋钮**。
形变太夸张就调低这两个值。`tanh` 保证位移无上限增长时形变仍然收敛。

### 速度剪切（拖拽越快形变越扁）

```
scaleX /= 1 - clamp(velocity * 0.75, -0.2, 0.2)
scaleY *= 1 - clamp(velocity * 0.25, -0.2, 0.2)
```

X 轴系数（0.75）是 Y 轴（0.25）的三倍——水平拖动时物体被"拉长"的错觉比垂直方向更强。
`clamp` 到 ±0.2 防止高速时形变爆炸。

### Web 等价实现

```css
.btn { transition: transform .18s cubic-bezier(.2,.9,.3,1); }
.btn:hover  { transform: scale(1.04); }
.btn:active { transform: scale(.97); }
@media (prefers-reduced-motion: reduce) {
  .btn { transition: none; }        /* 去掉过渡，但保留终态 */
}
```

`:active` 的 `scale(.97)` 是最低成本的正确按压反馈。不要只做 `opacity` 变化——opacity 看起来像"禁用"，scale 看起来像"被按下"。

**焦点环**：`:focus-visible`（不是 `:focus`）追加 `box-shadow: 0 0 0 3px rgba(2,121,255,.35)`。
用 `:focus` 会让鼠标点击也出现焦点环，用户会以为是 bug。

## 六、六种手机页形态

| 形态 | 特征 | 典型场景 |
|---|---|---|
| **A 每日工作台** | 顶部问候 + 多环进度 + 卡片流 | 健康、习惯、日程 |
| **B App 壳** | 状态栏 + 内容区 + 浮动 TabBar + 中心凸起 FAB | 社交、工具 |
| **C 编辑/内容** | 大标题 + 长文 + 底部阅读进度 | 资讯、博客 |
| **D 商务栈** | 图库横滑 + SKU 选择 sheet + sticky 购买条 | 电商 PDP |
| **E 表单流程** | 分步 + 编号 section + 实时校验 + pre-submit 检查 | 报名、开户 |
| **F 全屏沉浸** | 无边框 + 手势导航 + 隐藏式控件 | 相机、阅读、地图 |

**形态 D 的三个硬要求**：
1. SKU 选择**必须在 sheet 内**完成，不能跳页——跳页会丢失购买意图。
2. sticky 购买条用 `bottom: calc(env(safe-area-inset-bottom) + 11px)`，不能贴底。
3. 图库横滑用 `scroll-snap-type: x mandatory` + 实时 pager 指示，不要用轮播库的自动播放。

**加购抛物线动画**（D 形态的标志性反馈）：
```js
// 两段贝塞尔：先上升到顶点，再落进购物车图标
// 球体 22px，动画结束后徽章做 1 → 1.5 → 1 的弹性缩放
```
`prefers-reduced-motion` 下**移除**这个飞行动画（而不是冻结）——冻结在半空的球是视觉垃圾。
这是少数"reduce 时应该删掉而非定格"的情况，因为它是纯装饰性反馈，不承载信息。

**多环进度 gauge**（A 形态）的实现陷阱：
```css
/* 23×37px 的胶囊，transform-origin 设在环心 */
.arc { transform-origin: 50% 128px; transform: rotate(var(--a)); }
```
11 段弧跨 −101° → +101°。两个必须记住的坑：
1. 弧段必须插在**中心读数之前**（DOM 顺序即层叠顺序），否则弧会盖住数字。
2. 旋转后的胶囊会溢出容器约 22px，所以下一张卡需要 `margin-top: 40px`，不能只靠 `gap`。

## 七、移动地板（桌面页在手机上不破）

六条规则，每条都对应一个真实的破版方式。测 320 / 375 / 414 / 768 四个宽度。

**M1** `overflow-x: clip`，**不是** `hidden`。
`hidden` 会创建一个新的滚动容器，**杀死 `position: sticky`**——页面里所有吸顶导航、吸底按钮全部失效，而且症状看起来像"sticky 写错了"，极难排查。
`clip` 同样裁剪溢出，但不影响 sticky。

**M2** grid 轨道用 `minmax(0, 1fr)`，不用裸 `1fr`。
裸 `1fr` 的最小值是 `auto`，里面的长内容（URL、代码、中文长词）会把轨道撑破，产生横向滚动条。

**M3** 可点文字在**任何宽度**下不折行。
按钮里的文字折成两行，热区高度变化，布局跳动。用 `white-space: nowrap` + 缩短文案，或让按钮宽度自适应。
（这条需要真实渲染才能验，grep 看不见。）

**M4** 长内容用 `overflow-wrap: anywhere`。
URL、邮箱、代码片段在 320px 下必然溢出。`break-word` 是旧属性，`anywhere` 才参与最小宽度计算。

**M5** 一页**只能有一个** `top: 0` 的 sticky 元素。
两个 `top:0` 的 sticky 会互相重叠——吸顶导航和吸顶筛选条叠在一起，文字糊成一团。
第二个必须 `top: <第一个的高度>`。

**M6** 全大写的 `line-height` ≥ 1.0。见 `anti-cheap.md`。

## 八、桌面预览手机页

开发时在桌面浏览器里看手机页，用一个 560px 的手机框包裹：

```css
@media (min-width: 900px) {
  body { display: grid; place-items: center; background: #1a1d24; }
  .phone {
    width: 390px; height: 844px;
    border-radius: 44px; overflow: hidden;
    box-shadow: 0 0 0 12px #0a0c10, 0 40px 80px rgba(0,0,0,.6);
  }
}
```

框的宽度用 390px（iPhone 14/15 逻辑宽度），不是 375——390 是当前主流，且能暴露 375 下侥幸没破的布局。
框高用 `min(880px, 94vh)` 而不是写死 844px——写死的底栏在 13" 笔记本窗口里会被挤出屏幕外，`94vh` 在任何窗口高度都留一条呼吸边。
桌面背景应是**页面配色的去饱和近亲**（`radial-gradient` 一层），不要中性灰——纯灰背景读起来像一张没样式的截图。

**但预览不能替代真机**。至少在一个真实手机上验一次：safe-area、`-webkit-overflow-scrolling`、键盘弹起时的视口变化、`pointercancel` 触发，这四项在桌面浏览器里全都测不出来。

## 九、触摸地板与 H5 版式数值

以上各节之外，还有一批"桌面上根本没有等价物、因此极易漏"的硬规则。

### 触摸地板

- **`* { -webkit-tap-highlight-color: transparent; }`**。默认每次点击一团灰/蓝闪，一眼就是"webview 里的网页"。这是 H5 头号廉价签名，且在桌面预览框里看不见。
- **手机上 hover 不存在，`:active` 是唯一的免费反馈**。每个可点元素都要有 `:active { transform: scale(.96) }` 或 `filter: brightness(.9)`，`transition ≤ .2s`。没有按下态的按钮在手机上是"死的"。
- **`passive` 写对**：`touchstart`/`touchmove`/`wheel` 默认 `passive:true`（不阻塞滚动）；只有确实要 `preventDefault()` 时才 `passive:false`，否则那次 `preventDefault` 被静默忽略。写反 =「滑动没反应」和「滚动卡顿」是同一个 bug。
- **横滑不要锁死纵滚**：只有手势被证明横向（`|dx|>|dy|` 且 `|dx|>8`）之后才 `preventDefault()`。在此之前抢掉垂直滚动，那块区域就再也滚不动了。
- **拖拽用 Pointer Events 不用 Touch Events**（除非要多点触控）：`pointerdown/move/up/cancel` 鼠标/触摸/笔通吃，手势能在桌面框里测。`pointercancel` 见 §四。
- **tap 与 swipe 靠阈值分开**：~8px 起拖、~50px 才 commit；未到 commit 阈值的松手动画回弹，绝不半途停着。

### H5 版式与密度（固定 390 框里没有"响应式范围"，用确定 px）

- 正文 `14–15px`，**绝不低于 `12px`**（`11px` 在便宜安卓上读不出）；次级/元信息最低 `11.5px` 且仍 ≥4.5:1。
- **`clamp()` 在固定框里是死代码**——它藏起了本该做的决定。标题 `19–24px/700–800`，区块头 `15–17px`，hero 数字 `72–120px`。
- **超大细字数字**（`font-weight:200`、`92–120px`、`letter-spacing:-.03em`）是 H5 hero 的招牌动作——一块手机屏没有别的元素扛得住这个视觉重量。
- 竖排节奏比桌面紧：卡片内距 `14–18px`（非 24–32）、卡间距 `9–12px`、区块间距 `22–28px`、页面左右 `20–24px`。桌面留白塞进 390 会白占三分之一屏。
- 圆角偏大才像 app：卡片 `16–22px`、sheet `28–30px`、pill `99px`；小圆角像网页。
- **`backdrop-filter` 是这一档最贵的属性**：叠在背景图上会掉帧，同屏可见的模糊层 **≤4**，且**绝不要动画一个被模糊元素的尺寸**（每帧重采样）。
- 入场错峰是这里最便宜的工艺：`animation-delay: calc(var(--i)*70ms)`，每项 60–80ms、总时长封顶 ~600ms。
- 状态栏时钟**用真实时间**（`toTimeString().slice(0,5)`）——写死 `9:41` 是"偷来的截图"味。

**这些不许靠"发散"去掉**：`env()` 全覆盖、锁定 `body` 滚 `#app`、44px 热区、`:active`、TabBar 在底、sheet 从下升起、返回键在左上——都是用户靠肌肉记忆导航的 OS 家具。手机页**在配色 / 字体 / 材质 / 隐喻上发散，绝不在"东西在哪"上发散**。

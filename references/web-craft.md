# 网页设计（Web Craft）

适用：落地页、品牌站、活动页、营销页、编辑型内容页。
不适用：后台/工作台/AI 控制台（→ `software-ux.md`）、手机原生页（→ `mobile-interaction.md`）、单个组件（→ `ui-components.md`）。

前置：任何产出都先过 `anti-cheap.md`。本篇只讲网页特有的部分。

---

## 一、先判类型，再动手

网页设计最贵的错误是**用错语言**。两类页面的死法不同：

- **品牌/落地页**死于**被忘掉**。它要灵魂、要惊艳、要一处只属于这个产品的视觉决定。
- **信息/内容页**死于**读不下去**。它要清晰、要节奏、要让眼睛知道下一站去哪。

判据不是"好不好看"，而是**这一页的任务是让人记住，还是让人读完**。
两者共享的只有工艺底线（`anti-cheap.md`）与交付门禁（`preflight` 节）。落地页的巨型标题、颗粒底材、hero 引擎**不会**自动适配到内容页；内容页的密度与栅格也**不会**让落地页变得有灵魂。

## 二、断言式确认，不发菜单

需要和用户对齐方向时，**断言，不要给选项列表**。

错误做法：「您想要什么风格？简约 / 科技 / 高级 / 活泼？」
——用户没有词汇，他会选第一个，而你什么也没学到。「高级」「炫酷」在每个模型那里都映射到同一个粒子 hero。

动手前先**在两个层次上点名并拒绝默认**——二阶默认才是真正会抓住你的那个：

```
一阶：「咖啡品牌 → 默认是暖米色 + 黄铜衬线 + 牛皮纸纹理。拒绝。」
二阶：「对那套 cliché 的『标准反驳』——奶油底上的编辑衬线体——本身也是默认。也拒绝。
        走向：冷石墨 + 一点酸绿，等宽字打头，把烘焙坊当作实验室。」
```

「拒绝俗套」这句话自己就有它的吸引盆：每个被告知避开米色黄铜的模型，都伸手去拿奶油底编辑衬线。把它也命名出来、也踩掉。

正确做法：用画面断言一张节拍表，并让两个分叉在**结构上不同**。

```
我会这样处理这一页：
· 首屏：全屏摄影 + 三层压暗遮罩，标题靠左下而非居中
· 第二节：非对称 Bento（2.15fr / 1.7fr / 1fr），不是三张等宽卡
· 滚动到中段：一个 Canvas 手绘的数据可视化，随滚动逐帧绘入
· 配色：暖灰底 #f4f1ec + 单点强调 #c4553a，不用纯白纯黑
· 动效：只有 2 处重拍，其余是安静的位移

不太对？两个方向我可以换：
A. 更克制——去掉 Canvas 可视化，改成静态分层图，留白更多
B. 更浓——强调色提到 #e04a26，首屏加一层颗粒质感
```

`你会看到：` 后面的每一行，都必须是用户**能想象、能排序、能否决**的东西。
`SPECTACLE=8`、`三层 scrim 栈`、`Three.js 粒子`不是——非设计师无法想象它们，因此无法否决它们。**只有一个答案能过的门不是门。**

用户连断言都无法评估时（完全的 Mode 2），做**三个真变体**。**不要描述选项，把它们做出来**——低保真也行，但必须能渲染、能截图，用户靠"看"来选，这是人类唯一会选设计的方式。每个变体在**不同轴**上移动（三张同版式换三个强调色不算选择）。

**squint test 的硬判据（给出任何三件套之前必过）**：给每个变体贴一个**你自己起的具体名词**——展厅 / 驾驶舱 / 店面 / 戏报 / 田野手册 / 标本柜 / 印刷间。
- 两个变体套得上同一个名词 → 它们是同一页，**返工**。
- 名词只差一个形容词（"暗驾驶舱 / 亮驾驶舱"）→ 不算发散。
- 移动的若是颜色/主题轴：三张**不许共享同一主题且同一主色相**（两张暗 + 一张暗不是三件套）。

三件套之外仍要**推荐一个**并给一句理由——摆选项却没有观点的设计师等于弃权。但**无论如何内部都要真做三个**：做三个的动作本身就是拦住你直接交第一个想到的东西。

## 三、底材（substrate）

底材是页面最底下那层"物理质感"，它决定了页面像印刷品还是像默认网页。

**颗粒层**（grain）：内联 SVG `feTurbulence`，透明度 `.025–.05`。

```css
.grain::after {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 9999;
  opacity: .035;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

**陷阱**：SVG 经 `encodeURIComponent` 处理时，`fill="url(%23n)"` 会被二次转义成 `%2523n` 而静默失效。手写 data-URI 时必须写 `url(%23n)`（单层转义），不要过编码函数。

**暗角**（vignette）：径向渐变，`rgba(0,0,0,.18) → transparent 70%`，`position:fixed`，`pointer-events:none`。

**巨型 display 标题**：
```css
font-size: clamp(56px, 9vw, 160px);
letter-spacing: -.045em;
line-height: .96;          /* 非全大写时可低于 1.0 */
```
全大写时 `line-height` 必须 ≥ 1.0（见 `anti-cheap.md`）。

**中文标题**：多行中文标题的 `line-height` 用 **1.15–1.3**，不能套用英文 display 的 `.96`——汉字方块密度高，紧行距会让笔画粘连。

## 四、摄影 hero 的遮罩栈

图上放字，单层半透明黑是新手做法。用**多层 scrim 栈**，每层解决一个问题：

```css
.hero {
  background:
    linear-gradient(to top, rgba(8,10,14,.86) 0%, rgba(8,10,14,.42) 38%, transparent 72%),  /* 底部可读性 */
    radial-gradient(120% 80% at 20% 100%, rgba(8,10,14,.55), transparent 60%),              /* 文字区局部加压 */
    linear-gradient(to bottom, rgba(8,10,14,.35), transparent 30%),                          /* 顶部导航可读 */
    url(hero.jpg) center/cover;
}
```

三层的职责互不重叠：底层管文字对比、径向层管局部聚焦、顶层管导航栏。
文字对比度必须在**图片最亮的那一块**上实测（不是平均色——glyph 压到的最亮像素过不了，就在那儿 fail）；`text-shadow` 是最后手段，不是第一反应。

**让照片"化进"版面，而不是"贴在"版面上**：用 `mask-image` 渐变把图的一侧溶解进底色，文字压在化开的那半边、不需要遮罩层：
```css
.photo { object-fit: cover; object-position: 50% 32%;        /* 定位到主体，别用默认居中裁 */
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 42%);
          mask-image: linear-gradient(90deg, transparent, #000 42%); }
```
这比盖一个 `linear-gradient` 的 overlay div 强——overlay 必须写死后底色、一换主题就穿帮；mask 作用于元素本身，叠在任何背景上都对。Safari 仍要 `-webkit-` 前缀。
**运动要留在你设计的那一帧上**：Ken Burns 在 reduce 下停在 `scale(1.06)`（构图就是按 1.06 设计的），**不是** drop 回 `scale(1)`——回到 1 会重新裁切 hero、把主体挪走。

## 五、Hero 引擎选型

一页**只允许一个**引擎。多引擎叠加 = 多个 60fps 预算互相打架。

| 引擎 | 适用视觉强度 | 体积 | 何时选 |
|---|---|---|---|
| **A · Three.js / WebGL** | 7–10 | ~600KB | 3D 物体、粒子场、真实光照折射 |
| **B · Canvas 2D** | 5–8 | 0 | 数据可视化、程序化图形、流体近似 |
| **C · 手写着色器（GLSL/SDF）** | 8+ | 0 | 独一无二的材质效果，愿意自己写数学 |
| **D · GSAP + ScrollTrigger** | 4–7 | ~70KB | 复杂时间线、滚动叙事、FLIP 布局动画 |
| **E · 纯 CSS** | 3–6 | 0 | 过渡、简单关键帧、`animation-timeline` |

**决策顺序**：先问"这一页到底需不需要引擎"（大多数页面答案是 E），再问"哪个引擎"。
跳过第一问直接选 A，是默认产物长得像 AI 页的主要原因。

**必须做的清理**：引擎 unmount 时要 `cancelAnimationFrame` + `renderer/controls.dispose()` + 移除监听，漏一个就是内存泄漏、SPA 里切几次页面就卡死（框架内的完整清单见本节末"框架内清理"）。

**Canvas DPR**：`canvas.width = cssWidth * Math.min(2, devicePixelRatio)`，CSS 盒子仍用 CSS 像素。
不设上限的 `devicePixelRatio`（Retina 是 2，部分安卓 3.5）会让像素数暴涨约 12 倍、直接掉帧；cap 在 2 是因为 3x 多花 2.25 倍填充率肉眼几乎看不出。
关键补充：**画进去的每个尺寸常量（半径/线宽/振幅）和从 DOM 读回的每个坐标（鼠标位置）都要 ×DPR**，否则 DPR 适配后"对但小一圈"。

**WebGL 色彩管线——"为什么我的 WebGL 灰蒙蒙/发平"的头号修法，三行、永远开**：
```js
renderer.outputColorSpace = THREE.SRGBColorSpace;    // r152+ 默认，但显式写死
renderer.toneMapping = THREE.ACESFilmicToneMapping;  // 胶片级 rolloff，亮部不再削平成一团灰
renderer.toneMappingExposure = 1.0;                  // 0.8–1.3 微调
```

**bloom / 发光强度**：strength `0.6–1.1`（超 1.5 就是"AI 紫光"廉价感）；`threshold ≈ 0.85`——**只让最亮的像素 bloom，调低就变成"全是光=一坨泥"**；composer 也要 `setPixelRatio(min(dpr,2))`（bloom 是全屏多趟模糊，retina 上加倍就崩帧）；用了 bloom 后循环里 `composer.render()` **取代** `renderer.render()`，滚动驱动的 `onUpdate` 也一样，漏改 = bloom 被跳过。

**引擎作用域（正交于"选哪个引擎"）**——引擎只占首屏，还是铺满整页？两种都合法：
- **仅 hero（默认）**：引擎是入场，占第一屏，之后页面干正事。引擎只是"氛围"而非"论点"时用它，最省最安全。
- **全页 fixed + 每节半透明 scrim**：canvas `position:fixed;inset:0;z-index:0` 跑满整程，每个 section 叠一层 `rgba(bg,.55–.90)` 的底色遮罩按需要压暗引擎。引擎**本身就是论点**（文案在讲这张网/这个流体）时才用。**首屏下方第一节的顶部 ~40% 要从透明渐变到 scrim 值（fade band）**，硬边直接怼在满强度 hero 下面读起来像 bug。
- 无论哪种：**绝不在正文背后跑无遮罩的引擎**——那是穿着设计外衣的对比度失败；全页引擎要按"边滚边跑还能 60fps"定粒子数，reduce 下冻成一帧合成静帧。

**框架内清理（SPA 必修，否则内存泄漏 + 幽灵触发器）**：unmount 时 `ScrollTrigger.getAll().forEach(t=>t.kill())`（漏了会在别的页面误触发）、`renderer.dispose()`（Three.js 最常见的显存泄漏）、`cancelAnimationFrame(raf)`。**别用 `window.addEventListener('scroll', …)` 逐帧驱动动画**——用 ScrollTrigger / IntersectionObserver / CSS `animation-timeline`，否则是帧率杀手。

**三方库怎么加载——按体积定，不按偏好**（这是"引擎静默失效 / 上线才发现没文件"的根源）：
- **小的单文件库（GSAP core + ScrollTrigger ~70+43KB，无依赖树）→ 自托管** `./lib/gsap.min.js` 并提交，离线安全、版本随页面冻结。
- **带内部 import 树的重库（Three.js core ~1.2MB + `three/addons/*` 互相 import）→ 锁版 CDN import map + 懒加载**（`IntersectionObserver` 让画布进视口才 `import()`，绝不在首屏 paint 时拉）。
- **版本必须钉死**（`three@0.160.0`），core 与 addons 用**完全相同**的版本；绝不用裸 `three` / `@latest`——一次静默 major bump 就打断 addon API。
- **绝不留一个 `./lib/x.js` 的 `<script src>` 却没有落文件**——这正是 `check.mjs` 的 `dead-local-ref` P0 要抓的；示例里的相对 `lib/` 路径抄进新项目不落地就是死引用。

### CSS 3D 与真实 3D

3D 分两档，**选错是头号错误**：

| | CSS 3D（伪 2.5D） | Three.js（真 3D） |
|---|---|---|
| 成本 | 免费、零依赖、任何页面都能上 | ~150KB 起、懒加载、GPU |
| 适合 | tilt 卡 / flip / coverflow / 深度视差 / kinetic 层 | 可转产品/模型、位移图平面、粒子纵深 |
| 视觉强度 | 3–6 | 7–10 |

- **默认 CSS 3D**：约 80% 的"让它感觉立体"用 CSS 就够、零 jank。**tilt / flip 永远不要用 Three.js**。只有真要渲染一个物体才上 Three。
- **一屏一个 3D 时刻**（和引擎同规则）。tilt 网格 + coverflow + Three 场景 = 噪音。
- **tilt 幅度 ±8–14°**——`±20°+` 读起来就是廉价 CodePen；要更强推 glare（`::after` 高光跟指针）不是推旋转角度。`pointerleave` 把 transform **置空**，让 CSS transition 缓回家，别在 JS 里做回弹。
- **perspective 契约**：`perspective` 放**父级 wrapper**（700–1200px，越小畸变越强）不是 body；`transform-style: preserve-3d` 放在会动的元素**及其与父级之间的每一个祖先**——漏一层，深度就塌平。
- **flip 要 `:focus-within` 也触发**（否则键盘够不到），一张卡只翻一次；**触屏没有 hover** → tilt/视差要么压平（卡片就静止，可接受）要么用 `deviceorientation` 驱动（iOS 要一次授权点击）。别做一个只有桌面态的交互。
- **`overflow: hidden` 在 perspective 父级上会把 `translateZ` 朝观众弹出的子级裁掉**；flip 面记得 `backface-visibility: hidden`。
- **Three.js 产品查看器**：`scene.environment`（用 `RoomEnvironment` 生成的 IBL，**不是 `scene.background`**）+ 一盏 key light——金属/玻璃没有可反射的东西就像塑料；**色彩管线（SRGB + ACES）这里是强制项**，PBR+IBL 不配它渲出来又灰又闷，正是 IBL 本想消除的"廉价"味；`pmrem.dispose()`；给一张静态产品图 poster 兜底 reduce / 加载失败，绝不留空白 canvas。

## 六、四套骨架

选定骨架后**不要**在同一页混用两套。

1. **全宽堆叠**：每个 section 占满视口宽度，靠间距与底材变化分段。适合品牌叙事。
2. **Bento 非对称**：`grid-template-columns: 2.15fr 1.7fr 1fr` 这类**非等分**轨道。真 Bento 的关键是轨道不等宽——等宽就是卡片墙。
3. **编辑式跨栏**：`296px 1fr 320px` 三联，或正文列 + 侧注列。适合内容密度高的页面。
4. **居中限宽**：`max-width` + 居中。最保守，也最容易平庸——用这套时必须靠字体与底材撑住。

**Bento 陷阱**：`grid-template-columns: 1fr 1fr 1fr` 不是 Bento，是三张等宽卡。
真 Bento 至少有一个轨道的 `fr` 值与其他不同。**先按信息权重分配角色**（主张/主图 = 最大面积，辅助 = 中，事实 = 小格），用 span 表达重要性；**重排后 DOM 顺序必须仍是一条有意义的阅读 / 键盘序**，别用 dense placement 把叙事顺序暗中改掉。小格只配放一个事实，不能因为"网格还剩个空格"就塞一段正文。

**裸 `1fr` 轨道 + 图片**：如果 grid 轨道是裸 `1fr`（不是 `minmax(0,1fr)`）且里面放图片，长图会撑破容器。要么写 `minmax(0,1fr)`，要么全局 `img{max-width:100%}`。

**容器查询，不是一律媒体查询**：hover 展开的胶片条 / 可调面板 / 手风琴里，一个面板的宽度由**兄弟节点**决定，不由视口决定——1600px 屏上一个收起的面板可能只有 64px，`@media` 看到 1600 就留着全文标签，于是裁切。用 `container-type: inline-size` + `@container (max-width: …)` 按**元素自身宽度**分级掉内容：**先掉标签 → 再掉标签外的 tag → 最后才缩数字**，绝不让文字在两行处折断。触屏给**另一个布局家族**（横向胶片条 → 纵向堆叠），不是把同一条挤压。

**最能防同质化的骨架是没人手摆过的**：要么用算法生成的非对称网格（递归切分，设 `MIN_W/MIN_H` 下限防碎条、按长宽偏向切向），要么纯 CSS 几何拼贴（`clip-path` 三角 / 单边 `border-radius` 半胶囊 / 纯描边环 / 嵌套点阵）——零资源、零库、且因为是你手Composition 出来的，**没有可回落的默认**。后者是本技能"每次产出都带一个可指认决定"主张最硬的落点。

## 七、动效决策

分两个正交的问题：

**① 效果（EFFECT）**——用户看到什么变化？
十个家族：淡入 / 位移 / 缩放 / 旋转 / 遮罩揭示 / 路径绘入 / 数字滚动 / 视差 / 磁性吸附 / 形变。
每个家族都有它的"slop form"（滥用形态）。淡入上移套在每个元素上就是 slop；只在 hero 与章节转场用就不是。

**② 路由（ROUTE）**——谁触发它？
- **R1** 页面加载（一次性，入场）
- **R2** 滚动位置（ScrollTrigger / `animation-timeline: view()`）
- **R3** 指针（hover / 磁性跟随）
- **R4** 点击/拖拽（用户主动，必须 1:1 跟手）
- **R5** 状态变化（数据到达、表单校验）
- **R6** 循环（idle 动画——**最贵，一页最多一处**）

**规则**：只动 `transform` 和 `opacity`。动 `width/height/top/left/margin` 会触发布局重排，60fps 直接没了。
`transition: all` 是禁令，因为它会连带过渡布局属性。

**节拍**：一页最多 4 拍，重拍（大幅度、抢注意力）最多 1 拍。
四拍都做成重拍的页面，等于没有重拍。

**两个探针，脚本顶部读一次，然后逐效果分支**：
```js
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE   = matchMedia('(hover: hover) and (pointer: fine)').matches;
```
`REDUCE` 管一切会动的；**`FINE` 管一切依赖指针的**（磁吸按钮、光标跟随、hover 展开、tilt）——不 gate 它们会在触屏上触发却根本没法工作，给用户一个卡住或半套用的 transform。

**reduced-motion 的分支不是 `if(!REDUCE) animate()`**——那会把元素留在**初始（通常 opacity:0）**态，reduce 下就是一整页空白，不是"安静"。正确写法是分支两边都到终态：
```js
if (REDUCE) el.classList.add('is-visible');   // 终态，立即施加
else gsap.to(el, { opacity:1, y:0, ... });     // 会抵达那个终态的动画
```
canvas 循环同理：守卫要写在 `frame()` **内部**（`if(!REDUCE) raf = requestAnimationFrame(frame)`），别依赖 `if/else` 的语句顺序；静帧要**合成过**（选一个构图好看的 `t`，`t=0` 常是塌平的退化态——程序化场可以先把模拟离屏跑 N 步演化出一张好帧再停）。**空间型的动效要在空间里定格、不是在时间里冻结**：如"字重沿标题排开"这类，reduce 下保留每个字各自的那个值，画面静止却仍是那条有起伏的渐变，而不是把所有字打回同一字号。
CSS backstop（`animation-duration:.001ms`）是**地板不是回退**——它停得掉动效，但不负责合成终态；上面那条才是。

**钉住的 section 在 reduce 下要"解除钉"不是"解除动画"**：`position:static; height:auto`，压根别建那个 ScrollTrigger。只关动画、留着 pin = 一段把滚动困住却永远不往下走的死区。

**交替明暗区块上的固定导航**：白字会在米色上消失、墨字会在炭黑上消失。别用 `mix-blend-mode: difference` 兜——它在中间调照片/灰块上糊成脏反色，只对纯黑白高对比成立。用 scroll-spy：标记哪些是暗段，`scroll`（`{passive:true}`）时探测有无暗段压在导航下（`r.top<80 && r.bottom>0`）切一个 class，`transition: color .5s` 让它**淡过去**而不是闪。**深链/刷新落在中段也要先跑一次** `update()`。

## 八、图表：先选型，再手绘

**选型**：按"这份数据要回答什么问题"选，不按"哪个图好看"选。

| 问题 | 图型 |
|---|---|
| 随时间怎么变 | 折线 / 面积 |
| 各部分占比 | 堆叠柱 / donut（类别 ≤5 时） |
| 谁比谁多 | 横向柱（类别名长时优于纵向） |
| 两个变量相关吗 | 散点 |
| 单一指标现况 | 大数字 + sparkline / gauge |
| 分布形态 | 直方图 / 箱线 |

**无库手绘**（引擎 B/E）的关键配方：

柱状图**必须**用容器相对高度，不能写死像素：
```css
.bar { height: calc(var(--value) / var(--max) * 100%); }
```
写死 `height: 87px` 的柱子在容器高度变化时会断开——这是最常见的断柱陷阱。

SVG 折线用坐标归一化函数，不要在模板里手算：
```js
const xs = (i) => pad + i * (w - pad*2) / (n - 1);
const ys = (v) => h - pad - (v - min) / (max - min) * (h - pad*2);
```

**绘入动画**：`path.getTotalLength()` → `stroke-dasharray = len` → `stroke-dashoffset` 从 `len` 到 `0`。
donut / gauge 用同一段弧的 `stroke-dashoffset` 增长。
数字滚动用 `requestAnimationFrame` 插值，**不要**用 CSS `counter` 动画（无法控制缓动）。

三种动画都必须配 `prefers-reduced-motion`：折线直接显示终态、数字直接显示终值、donut 直接画满。
**冻在终态，不是删掉**——删掉会让用户看不到数据。

**条形图"条形码"失效——最常翻车的自绘图，命中任一即 ship-blocker：**
- 每根一样高 / 顶满容器上沿 → **高度从没被数值驱动过**。柱高必须 `= value / max`，且 `max` 取一个 **≥ 最大值的整数（不是 data-min）**。
- 基线用 `value/max` 从**零**起，绝不用 `(value−min)/(max−min)`——柱的**面积**编码数值，基线只能是 0；那条减 min 的 `ys` 是给折线/散点用的。
- 柱比柱间距还细（条形码）、没有每列 x 轴标签、分组/双系列没图例、**用柱画"随时间趋势"**（那是折线）——都算坏。柱要**宽而少**（`max-width 48–64px`、≤~12 根），只动填充不动尺寸。
- 堆叠柱：整列高 = `total/max`，段按份额切**这一列**，段数动画、列尺寸先定。

**donut / 环：** `transform: rotate(-90)` 让弧从 **12 点**起不是 3 点；`stroke-linecap: round` 软端点**但多段 donut 要关掉**（圆帽会和下段叠在一起）；每段起始角 = 前面所有段角度之和（跑一个 `startAngle` 累加器）。

**缩放后仍要保持细的线**：`vector-effect: non-scaling-stroke`（否则 viewBox 一放大线就糊成面）。sparkline 用 `preserveAspectRatio="none"` 铺满。

**GSAP 相关（用 `gsap.*` 前必须真的加载了 GSAP）**：没加载时 `gsap.to(...)` **静默什么都不做**——图表永不 reveal；示例里 `src="lib/gsap.min.js"` 是相对 `examples/` 的，抄到新项目不落地 = 死引用。没有 GSAP 就降级成 CSS transition/keyframes，保持同样的 reduce 终态。**入场绘入用 `gsap.to`（带动画），滑杆驱动的实时更新用 `gsap.set`（即时）**——没人要每拖一像素跑一遍 1.6s tween。首屏就可见的 KPI/图**别套 ScrollTrigger**，用 `.reveal` 类 + 一次性 `gsap.to('.reveal', {stagger, onStart: 触发所有绘入})`。

**边界**：无库手绘只适合 ≤4 种图型、<1000 个数据点。超出就用库——**按渲染方式选库，不是按图名**：

| 桶 | 图型 | 库 |
|---|---|---|
| 声明式（大多数） | line/area/bar/pie/radar/gauge/waterfall/box | Chart.js · ApexCharts · ECharts（框架内 Recharts/Nivo） |
| 需完全控制 | treemap/sunburst/sankey/network/分解树/流程图 | 直接 D3（这类几乎没有好现成组件） |
| 实时/金融 | streaming、K线/OHLC、异常监测 | Lightweight-Charts(TradingView) |
| 地理 | 分级地图/气泡地图 | D3-geo/Leaflet；>~1k 区域才上 Mapbox/Deck.gl |
| 3D | 3D 散点/曲面 | Three.js |

**别为声明式桶去裸写 D3**——同样的结果更多代码、更大出错面，用能少踩坑的那个。**数据量决定渲染技术**：折线 <1k 点用 SVG、≥1k 用 Canvas+降采样、>10k 先聚合到区间；散点 <500 SVG、500–5k Canvas（.6–.8 透明度）、>5k 用 hexbin；网络图 ≤100 SVG、101–500 Canvas、>500 必须先聚类。

**选型红线（命中即换图）**：**3D 饼/环永远禁止**（读数和可访问性双输）；饼/donut **≤5 片**、差距 <5% 的切片根本分不出→改 100% 堆叠柱；radar >8 轴或要精读→改分组柱（radar 必须再配一个分组柱替代）；funnel 只在数值单调递减时用、3–8 段；gauge 要有基准目标否则没意义；box plot 每组 <20 点分布不成立。**Fragile 级图（pie/sunburst/treemap/sankey/词云）在任何 a11y 优先的场合，数据表回退是强制项**；network / 3D 属 Never-primary——只能作表格之外的补充视图，不能当唯一呈现。流式图必须带**暂停/恢复控件**，reduce 下冻在当前帧或换成静态末值卡。

## 九、性能与可访问性底线

- 图片：`loading="lazy"`（首屏图**不要** lazy）、`decoding="async"`、显式 `width`/`height` 防 CLS、`srcset` 给 1x/2x。
- 字体：`font-display: swap`；中文子集化，全量中文字体 3–8MB 会毁掉首屏。
- 焦点：每个可交互元素都有 `:focus-visible` 样式，**不能** `outline:none` 而不给替代。
- 语义：`button` 就用 `<button>`，链接就用 `<a href>`。`div onclick` 无法被键盘和读屏器访问。
- `prefers-reduced-motion` 是 P0 级要求，见 `anti-cheap.md`。
- `prefers-contrast: more` 与 `forced-colors: active` 至少不要崩——后者用系统色关键字（`Canvas`/`ButtonText`），不要硬编码。
- **`text-wrap: balance` 给标题、`text-wrap: pretty` 给正文**：一行 CSS 消掉"最后一行只剩一个词"的孤字，比手工塞 `&nbsp;` 稳。
- **光学居中存在不对称的符号上**（圆形里的播放三角、icon-button 里的图标、圆形头像的首字母）要补 1–2px `translateY` 或非对称内距——数学居中 ≠ 视觉居中。
- **卡片网格里的 CTA 底对齐**（卡用 `flex-column`、CTA `margin-top:auto`），并排比价表的功能行要从同一 Y 起——文案长短把按钮/行推歪是布局 bug 不是风格。

**跑马灯 / 轮播 / 自动播放的可访问性**（这类最容易只顾好看、把辅助技术坑死）：
- 无缝循环靠**复制一份条目**实现时，复制出来的那份必须 `aria-hidden="true"` 且从 tab 序里摘掉（`tabindex="-1"`）——否则读屏器和键盘用户会把同一批内容读/走两遍。
- **生产环境的自动播放必须配暂停控件**、用户正在交互时自动停、`prefers-reduced-motion` 下关掉动只留静态。
- 展开细节时暂停流动、关闭时把焦点**交还给可见的来源元素**；图库用描述性 alt + 对话框可访问名 + `Esc` 关闭。
- 拖拽画廊要给按钮和键盘替代路径，别把"拖"做成唯一交互。

**别漏的功能性缺项**（这些是"看起来做完了、其实少东西"，不是审美问题）：
- **skip-to-content 跳转链接**——键盘用户每页都得先 Tab 过整条导航。
- **占位数据必须清干净**：`Jane Doe`、lorem ipsum、假邮箱留在成品里 = 没交付完。
- **死胡同流程**：任何子页都要有回去的路；AI 控制台的失败态要能"从此步重试"（见 `software-ux.md` §四）。
- **多页项目**才需要：自定义 404、页脚法务链接（隐私/条款）——单页落地页不必硬凑。
- 固定导航的 `height ≤ 80px`、hero 的文本元素 ≤ 4（标题/一句副标/主 CTA/至多一个次级），再多就是没做减法。

## 十、图片槽位：点名是 offer，不是绿灯

写代码**之前**，把需要图片的位置点出来：

```
这一页需要 4 张图：
1. 首屏 hero（产品实拍，横构图 16:9）
2. 第二节左栏（使用场景，竖构图 3:4）
3. 团队介绍（3 张头像，方图）
4. 底部案例（客户 logo 墙）

要我用生成图 / 占位图，还是你自己提供？
```

**默认的失败是静默的**：该有照片的地方被填了渐变，而从来没人说过"图片"这个词。
它的镜像同样失败：四张图未经同意就生成、被计费、无人索要。

生成与下载都是有真实成本和真实来源后果的动作。**唯一的授权是用户回答 yes。**

用户同意后，**先实测本会话的图片能力**——"工具列表里有"不等于"这个会话能用"。
没有凭据的生成器不是一条可用路径。实测失败时**只降一级**（生成 → 图库 → 生成式占位渐变），不要直接落到手绘简笔画。

**生成式占位**配方（零素材、零成本、可换真图）：
```js
const PH = (hue) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'>
     <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
       <stop offset='0' stop-color='hsl(${hue},42%,62%)'/>
       <stop offset='1' stop-color='hsl(${hue+38},38%,38%)'/>
     </linearGradient></defs>
     <rect width='800' height='600' fill='url(#g)'/></svg>`)}")`;
```
注意：内层 `fill='url(#g)'` 不要写成 `url(%23g)`——`encodeURIComponent` 会把它二次转义成 `%2523g` 而静默失效（同 §三 的陷阱）。
`<img>` 的 `object-fit` / `filter` / `border-radius` 与出货时保持一致，换真图只改 `src`。

**三条路径，别跳档**：A 生成 → B 真实图库 → C 生成式占位。**从 A 直接跌到 C 是经典失败**——生成不可用时，B（真照片、一行 URL）就在旁边却没试过，而你手绘的 SVG 块只是"hero=文字+渐变块"换了身皮（`anti-cheap` 早禁了）。降级要**说出口**（哪条路、为什么、现在走哪条），静默降级等于交付了另一个东西。

**Path B（图库）怎么做才算对**：
- **用按具体 photo-id 的直链 CDN**（`images.unsplash.com/photo-{id}?w=&fit=crop&q=`），**绝不用随机端点**（`source.unsplash.com/random` 之类每次刷新换一张、还被限流过）——不能把页面接在一个今天和明天返回不同图片的地址上。
- **挑具体图、验构图**（按 brief 的情绪/主体去搜、开几张确认色调与可裁性一致再定），不要盲贴一个搜索结果页。下载/热链是把公网资源拉进用户项目，属**要停下来征得同意**的外部动作，一次批量确认、别每张 nag。
- **许可别想当然**：Unsplash/Pexels 许可允许免署名商用，但不代表每个"免费图站"都行；用前查该站条款，宁可优先这两个。**别暗示代言**——图库里的人像不是那个"真人客户"，可作氛围图不可作假证言头像。
- 若热链实测很慢/不稳（几十秒、超时），**停下来问**：保持热链还是把这几张下载进项目本地——别自己静默选边。
- **风格锁**：整页共享一套调色/光感/裁切逻辑；**绝不伪造来源**（把生成图说成某真摄影师/真地点）；alt 描述真实所见。

**一个没被回答的询问 = "不"，不是"大概会同意"**。用户岔开话题、或对别的问题说"看着不错你继续"，都不构成对生图/下载的授权。能算 yes 的，只有对**这一个问题**的 yes。

## 十一、商业转化页的绝对禁区（PDP / 结账 / 活动页）

只要这一页要促成**购买 / 报名 / 下单 / 订阅**，下面这些不是"风格建议"，是**信任与合规红线**（多法域可诉），命中即缺陷：

- **假倒计时**（刷新就重置 / 不对应真实截止）→ 只有真会过期、真截止的 offer 才配倒计时。
- **编造的稀缺 / 热度**（"仅剩 2 件""14 人正在看"没有真实数据支撑）→ 要么显示真实库存，要么别放这个信号。
- **结账默认勾选**加购 / 保险 / 升级 → 一律 opt-in，默认不勾。
- **drip pricing 挤牙膏式报价**（运费 / 税费 / 手续费藏到最后一步）→ **总成本从结账第一屏就可见**，最好在常驻订单摘要里。
- **强制注册才能买** → 先给游客结账，账号放在下单之后作为选项，不是下单之前的门。
- **confirmshaming**（拒绝按钮写成"不用了，我不想省钱"）→ 拒绝文案中性、体面。
- **订阅好订难退** → 取消路径和订阅一样易得，能从账号设置直接找到。
- **划线原价是虚高的、从未真卖过的价** → 被划掉的价必须真实成交过；折扣写成一个事实（"20% off"），不靠划线暗示。
- **伪装成关闭的 X**（点了其实加购 /  opted in）→ 一个关闭控件只做一件事：关闭。

**信任元素反过来也要诚实**：库存 / 紧迫 / 评分必须反映真实数据（评分给 1–5 星真实分布直方图，不是一个四舍五入的平均）；信任徽章（安全结算 / 退换 / 支付 logo）要小、放在 CTA 之下、**绝不比 CTA 更大**——它们支撑决策，不替代商品信息。

**电商的版式硬约定**（PDP/PLP 属混合语域：PDP 卖单品有灵魂，PLP/购物车/结账是任务=产品语域）：
- **PDP 是唯一一张没图就不存在的页**，图源在写代码前就点名（同 §十）；但**真实 SKU 不能用生成图/图库冒充**——先问用户有没有真图，造一张"像"的照片是虚假陈述。
- 变体：颜色用真实色板 swatch + 名称（**绝不只靠颜色区分**）；≤8 个尺码用按钮网格不用下拉；**缺货变体可见但置灰**（划线/变淡），不能删掉——删掉等于隐瞒"这个码存在过"。
- 结账：`shipping → payment → review` 分步带进度、可返回不丢输入；卡号字段用原生 `autocomplete`（`cc-number`/`cc-exp`/`cc-csc`）+ `inputmode`；确认页给订单号 + 明细 + 送达预估，别只用一个"谢谢"。

## 十二、交付前

跑 `scripts/check.mjs`，然后过 `anti-cheap.md` 的 30 秒自检。
**没在浏览器里打开过，就说没打开过**，不要说"已验证渲染正常"。
告诉用户具体看哪两处（例如"请看第二节的 Bento 在 1280px 和 375px 下的换行"），比说"请查收"有用得多。

# 交付门禁与迭代

两个阶段：**交付前**（Gate 0 → Gate 1 → 视觉自检）和**交付后**（反馈 → 动词）。

---

## Gate 0 · 承诺兑现（优先级最高）

回到你对用户说过的那句 `你会看到：` / `我会这样处理：`，**逐条对照成品**。

任何一条没做到 = **P0**，比所有视觉问题都严重。

```
承诺：「第二节是非对称 Bento（2.15fr / 1.7fr / 1fr）」
实际：三张等宽卡片
→ P0。要么改成 Bento，要么回去改承诺，不能默默交付。
```

**做不出来的降级必须明说**，不要静默替换：

```
✗ 「已按方案实现滚动拆解动画」   ← 实际掉帧，你改成了静态图却没说
✓ 「滚动拆解动画在真机上掉帧到 20fps，我改成了静态分层图。
    如果你更想要动画，可以接受掉帧，或者我们简化图层层数。」
```

静默降级 = 用户拿到一个和承诺不符的东西，而且**不知道**它和承诺不符。
他会在三天后发现，那时信任已经没了。

**没打开过浏览器就说没打开过。**

```
✗ 「已验证渲染正常」          ← 你没打开过
✓ 「我没有在浏览器里实际打开这个文件。
    请你重点看两处：① 第二节 Bento 在 375px 下的换行
                   ② 玻璃顶栏在滚动经过那张亮色图片时的文字对比度」
```

告诉用户**具体看哪两处**，比说"请查收"有用十倍。
而且这两处应该正好是你自己最没把握的地方——把不确定性交给能验证它的人，不是隐瞒它。

## Gate 1 · 跑脚本

```bash
node scripts/check.mjs <你的产出文件或目录>
node scripts/check.mjs --json <...>     # 需要结构化结果时
```

脚本检 12 条规则（3 个 P0 / 6 个 P1 / 3 个 P2）：

| id | 级别 | 检什么 |
|---|---|---|
| `dead-local-ref` | **P0** | 本地引用指向磁盘上不存在的文件（含样式表 → 页面无样式渲染） |
| `no-reduced-motion` | **P0** | 有连续动效但没有 `prefers-reduced-motion` 降级 |
| `spectacle-not-shown` | **P0** | 声明了高视觉强度却没有真引擎支撑 |
| `eyebrow-overuse` | P1 | eyebrow 数量超过 `ceil(sections/3)` |
| `uppercase-tight-leading` | P1 | 全大写配 `line-height < 1.0` |
| `gradient-text` | P1 | 渐变文字（`background-clip:text` 附近确有渐变） |
| `side-stripe` | P1 | 侧边色条（`border-left/right ≥ 2px` 的强调条，1px 发丝不算） |
| `overflow-x-hidden` | P1 | `html/body` 用 `overflow-x:hidden` 且页面有 `sticky`（应为 `clip`，见 M1） |
| `dual-sticky-top0` | P1 | 两个以上 `sticky` 都在 `top:0`（会互相重叠，见 M5） |
| `transition-all` | P2 | `transition: all`（含 Tailwind `transition-all`，会连带过渡布局属性） |
| `pure-bw` | P2 | 纯 `#fff`/`#000` **或 CSS 关键字 `white`/`black`（值位置）** 界面色（`rgba()` 玻璃填充、Canvas `fillStyle`、theme 定义文件、`white-space`/`whitesmoke`/`url(white.png)` 等误伤源均不报） |
| `bare-1fr-track` | P2 | 页面有**内在尺寸无界的图**（具体外部 src、无 `width` 属性 / `srcset` / 非 data: / 非模板绑定）且用了裸 `1fr` grid 轨道、又无 `img{max-width:100%}`（见 M2）；小头像 / data-URI / `${img}` 模板图不误报 |

后 7 条把 `SKILL.md §四` 那些"不可协商、是地板"的硬禁令兜进了门禁——地板不该只靠自觉。
每条都刻意压低误报：不存在的动效不算 P0、`rgba` 白不算纯白、无 `sticky` 时不报 `overflow-x`。
改检测规则后跑一次 `node scripts/test-false-positives.mjs` 回归（当前守 `pure-bw` 的 white/black 关键字不误伤；命中数走 JSON 的 `total` 字段，不是被截断到 8 的 `hits`）。

**P0 必须清零才能交付。** P1 应该有意识地决定"改"还是"接受并说明理由"。P2 是建议项，
命中不代表失败，但**同一类 P2 反复命中**说明默认审美在往模板滑，值得停下来看一眼。

**关于退出码**：脚本默认**恒 exit 0**，即使有 P0。
发现项是报告里的**数据**（JSON 的 `p0` 字段），不是工具失败。
不要因为退出码是 0 就认为通过了——**读报告**。
（需要 CI 硬门时传 `--strict`，那时 P0 才会 exit 1。）

**关于豁免**：目录扫描时，如果**任何一个**文件里有 `prefers-reduced-motion`，
整个项目的该项检查就被豁免。理由是组件项目里该偏好只在 shell 层接一次。
所以：**单文件扫描一个独立落地页时，它无法借此藏身**；而扫整个项目时，确认那个 fallback 真的存在且生效。

**脚本末尾会输出「正则层未覆盖」清单（12 条）。读它。**
干净的结果只说明"没有可被正则检出的廉价感"，**不代表页面是好的**。
以下这些脚本看不见：默认审美的"味儿"、div 拼的假截图、同构卡片墙、该有图却零图、
玻璃被当装饰滥用、布局家族重复、引擎是否真渲染出像素、320px 下的折行溢出、
JS 拼出的 HTML 片段、根相对路径、玻璃在真实内容下的对比度、**文案里的 AI 腔（em-dash 排比 / 没来源的精确数字 / 硬套的 01·02·03 / 残留 lorem）**。

**去看页面。**

## Gate 2 · 视觉自检

过 `anti-cheap.md` §五 的 30 秒自检（10 问）。

再按场景补：

**网页**（`web-craft.md`）
- [ ] 五轴坐标与上一次产出相比 ≥3/5 轴不同？CSS 首行写了坐标戳？
- [ ] 一页只有一个视觉引擎？unmount 时清理了 rAF / 监听 / dispose / `ScrollTrigger.kill()`？
- [ ] Three.js 场景设了 `outputColorSpace=SRGB` + `toneMapping=ACES`？bloom `threshold≈0.85` 不是全糊？
- [ ] 三方库按体积加载（小库自托管、重库锁版 CDN+懒加载）？没有 `./lib/x.js` 死引用 / 裸 `@latest`？
- [ ] 3D 选对档了吗（tilt/flip 用 CSS 不用 Three.js，一屏一个 3D 时刻，tilt ≤14°）？`preserve-3d` 每层祖先都有？
- [ ] Canvas 按 DPR 缩放且尺寸常量/鼠标坐标都 ×DPR？
- [ ] 指针类动效（磁吸/光标/tilt）gate 在 `@media (hover:hover) and (pointer:fine)` 里？
- [ ] reduce 分支是"到终态"不是"`if(!REDUCE) animate`"（否则留 opacity:0 = 白页）？钉住的 section 在 reduce 下**解除钉**不是解除动画？
- [ ] 交替明暗区块的固定导航用 scroll-spy，不是 `mix-blend-mode: difference`？
- [ ] 图片槽位在写代码前点过名？用户同意了才生成/下载？图库用**具体 photo-id 直链**不用随机端点？
- [ ] 图表：类型配得上问题（无 3D 饼、饼≤5、radar 配分组柱）？数据量与渲染技术匹配？Fragile 图配了数据表回退？
- [ ] 8 节以上的页面用了 ≥4 种布局家族？
- [ ] 跑马灯/无缝循环：复制出来的条目已 `aria-hidden` + 移出 tab 序？自动播放有暂停、reduce 下关动？
- [ ] 没有残留占位数据（`Jane Doe` / lorem / 假邮箱）？有 skip-to-content？子页不是死胡同？nav ≤80px、hero 文本元素 ≤4？

**移动端**（`mobile-interaction.md`）
- [ ] 测过 320 / 375 / 414 / 768 四个宽度？
- [ ] `overflow-x` 用的是 `clip` 不是 `hidden`？（`hidden` 会杀死 sticky）
- [ ] 全页只有一个 `top: 0` 的 sticky？
- [ ] `env(safe-area-inset-*)` 都带 fallback 值？
- [ ] sheet 的拖拽是 1:1 跟手（`snapTo` / 无 transition），只有松手后才有动画？
- [ ] 处理了 `pointercancel`？
- [ ] 速度测量用的是**窗口化**测速，不是瞬时也不是全程平均？
- [ ] `* { -webkit-tap-highlight-color: transparent }` 写了？（灰/蓝点击闪 = H5 头号廉价签名）
- [ ] 每个可点元素都有 `:active`？（手机上 hover 不存在，没按下态就是"死的"）
- [ ] `touch/wheel` 监听 `passive` 写对？要 `preventDefault` 才 `passive:false`，否则被静默忽略
- [ ] 横滑没有锁死纵滚？只在 `|dx|>|dy|` 且 `|dx|>8` 后才 `preventDefault`
- [ ] 滚动容器 `#app` 底部预留了 `bar 高 + inset`，最后一行不被 TabBar 盖住？
- [ ] sheet 打开时**背后页面后退**（`scale(.94)+blur`），不是只压暗？grab handle 常驻？

**组件**（`ui-components.md`）
- [ ] **八态**齐全（default / hover / active / focus-visible / disabled / loading / error / success）？
- [ ] 状态间**不改 `border-width`**？一行控件一个基准高度？helper/error 槽 `min-height:1lh` 预占位？hover 包在 `@media (hover:hover)` 里？
- [ ] 焦点环 ≥3:1 且**带 `forced-colors` 的 outline 兜底**（高对比模式会抹掉 box-shadow 环）？
- [ ] 每个 prop 都有 validator 白名单？
- [ ] 表格**数值右对齐 + tabular-nums**、文本左？筛选后为空 ≠ 无数据？
- [ ] 浮层 Teleport 到 body？（祖先有 `backdrop-filter` 或 `transform` 时 fixed 会失效）
- [ ] 三条关闭路径（遮罩点击 / ESC / 关闭按钮）？关闭后归还焦点？
- [ ] 在四种背景上测过玻璃（grid / aurora / prism / light）？
- [ ] 图表：颜色不是唯一信号（叠形状/纹理）、脆弱图型有文字/表格回退？
- [ ] （若做多主题）切到**每一套**主题都重查了 AA 对比度？换的是整套 bg/ink/surface 不只是 accent？
- [ ] （若做多主题）没有硬编码第一套的色——淡出渐变用 `color-mix(var(--bg))`、canvas 读当前主题色、无 `color: var(--dim)` 用在正文？

**软件界面**（`software-ux.md`）
- [ ] 侧栏 / rail / tab 选中态用了**滑动指示器**，不是"选中项瞬间变色"？有 motion 库→`LayoutGroup`+`layoutId` 共享布局（首选）；无库→`transform`+`getBoundingClientRect` 实测（非 `index×步长`）。加了**悬停跟随层**（淡底药丸随光标滑，取代逐项 `:hover` 铺背景）？文字另 ~200ms 交叉淡变？reduced-motion 下瞬移——**motion 组件走 `duration:0` / `MotionConfig reducedMotion`，CSS `@media` 管不到 JS 动效**。
- [ ] 键盘 Tab 能走完整条主流程？
- [ ] 四种空态都区分了（从未有过 / 筛选后为空 / 加载失败 / 权限不足）？
- [ ] 表格五态齐全？排序是三态循环？**数值右对齐 + tabular-nums**？
- [ ] 表单 `max-width: 680px` 限宽？label 用 `<label for>` 而非 placeholder？
- [ ] 工作流：pre-submit 卡**每行显示值不是"OK"**、禁用提交有明说原因？派生金额**给算式+费率**、缺输入显示公式不是 `¥0`？步骤条在**顶栏**且 ≤5 步？
- [ ] AI 控制台：四问持续可答？**每步显耗时**？九个运行状态？`partial` 用的是琥珀**不是绿**？停止常驻且**乐观改 UI 再对账、与"清空"可辨**？审批卡带证据回链、有**"改一下"三选一**、写了超时策略？预算是**有界仪表**？
- [ ] 破坏性操作都有确认，且确认文案说明了**具体后果**？
- [ ] （若涉购买/下单）§十一 商业禁区逐条为**否**？

**玻璃材质**（`liquid-glass.md`）
- [ ] 玻璃只出现在承载层级的地方（导航/工具栏/浮层/瞬态控件）？
- [ ] 一屏只有一个**主**玻璃系统，其余更 calm？
- [ ] 四连降级都写了（`prefers-reduced-transparency` / `prefers-contrast` / `prefers-reduced-motion` / `forced-colors`）？
- [ ] `forced-colors` 用的是系统色关键字而非硬编码色？
- [ ] 档 ② / ③ 的浏览器或系统门槛已向用户明说？

---

## 交付后：反馈 → 动词

用户说"不太对"时，把它翻译成一个**只动一层**的操作。
同时改配色、字体、布局、动效，等于重做，而且用户无法判断哪个改动起了作用。

| 用户说 | 动词 | 具体动作 |
|---|---|---|
| 「太素了」「没感觉」「平淡」 | **bolder** | 视觉强度 +2；引擎升一档（E→D→B→A）；强调色饱和度提高 |
| 「太花了」「晃眼」「乱」 | **quieter** | 视觉强度 −2；去掉 idle 循环动画；重拍从 4 减到 1 |
| 「像别的 AI 做的」「很模板」 | **diverge** | 换五轴坐标（≥3 轴不同）。**不是**换配色——问题在结构不在颜色 |
| 「没有灵魂」「不知道是谁家的」 | **soul** | 找一处只属于这个产品的视觉决定，做深做透 |
| 「感觉不动」「死的」 | **animate** | 先分叉：**看到什么变化**（效果家族）还是**谁触发**（路由 R1–R6）？两个问题分别答 |
| 「太挤了」「喘不过气」 | **densify −** | 加大间距、减少每屏元素数、提高留白比例 |
| 「太空了」「信息太少」 | **densify +** | 提高密度、加数据维度、缩小间距 |
| 「加个深度」「有层次」 | **depth** | 表面分层（背景→surface→card 各差 2–4% 亮度）、阴影分级、玻璃层级 |

**有些反馈不是审美、是某个语域的功能要求没满足——别去调样式，去补机制。** 把它们当"太素/太花"处理等于答非所问：
| 用户说 | 病根 | 去哪 |
|---|---|---|
| 「不知道它在干嘛」「一直转圈」「停不下来」「花了多少看不到」（AI 工作台） | 四问没答上，不是颜色问题 | `software-ux.md` §四：逐条带耗时的 run stream、九个运行态、常驻停止、回执 + 预算仪表 |
| 「像个聊天窗口，不像工作台」 | 只有"现在"、缺"未来+过去" | §四：补队列 + 历史（或移动端的置顶 strip），先加时态再动视觉 |
| 「刘海挡住了」「底部栏遮住内容」「按不动」（手机页） | 机械缺陷不是版式意见 | `mobile-interaction.md`：缺 `env()`、缺 `#app` 底部留白、热区<44 或缺 `:active` |
| 「不像 app、像个网页」（手机页） | 缺的是 OS 家具不是配色 | 状态栏 / TabBar 选中态 / home indicator / sheet grab handle / push 转场 |
| 「改个颜色而已」 | 但 accent 若被锁 | 见 `ui-components.md` §二：跨页锁住的 accent，改动要显式说明波及已建页面，别静默只改一页 |

**规则**：
- **一次只动一层**。用户说"太素"，你改了配色又改了布局又加了引擎，
  下一次他说"还是不对"时你完全不知道是哪一步错了。
- **「像别的 AI 页」要 diverge，不要 soul**。这两个听起来像，实际相反：
  diverge 换的是**结构坐标**，soul 加的是**产品专属决定**。
  模板感来自结构（居中 hero + 三卡 + 淡入上移），不来自缺少灵魂。
- **`audit` 严格只读**。用户说"帮我看看有什么问题"时，不要顺手改代码。
  输出 findings，每条四要素：**看起来什么样（On screen） / 代价是什么（Cost） / 怎么改（哪个动词） / 严重度（P0/P1/P2）**，能带 `文件:行` 就带。改不改由用户决定。
  - **`Cost` 必须说它对访客做了什么**，不能是发现项的换句话复述——"渐变标题是 AI 签名"什么也没教；"→ 访客第一眼认定是模板做的"才给了排序依据。用户靠"看什么 + 不改会怎样"两件事来 triage。
  - **先跑脚本再上眼**：`check.mjs` 出可机械检的项（恒 exit 0、读 JSON 的 `p0`），干净只说明"无正则可检的廉价感"，`notCovered` 那些要靠眼看，别当免检。
  - **开头一句结论 + 结尾给"先修这一个"**：点名杠杆最高的那处、为什么。审计不给优先级 = 把决策成本全推回用户。
  - **别堆 P2 墙**：findings 超过 ~8 条，P0/P1 逐条写全，其余收成一句"另有 N 个打磨项，要看列出来"。P2 铺满会把真正的 P0 淹掉。
  - 术语首次出现带一句可观察的解释（见 `SKILL.md` §五），但**别复述用户自己已经用过的词**。

### 记录与旋转

如果项目里有 `.wosai/log.json`，每次产出后追加五轴坐标；下次产出前读它，确保 ≥3/5 轴不同。
没有这个文件就在 CSS 首行写坐标戳（见 `anti-cheap.md` §四），作为下一次旋转的对照物。

**"别重复自己"这条规则靠意志力从未成功过一次。** 它需要一个外部记录物才能执行。

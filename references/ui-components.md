# UI 组件开发（Component Scope）

**快速通道**：如果任务只是"做一个按钮/输入框/卡片/弹窗"这类**单个元素**，直接用本篇，
**跳过** `web-craft.md` 的底材、hero 引擎、页面骨架那一整套页面机械——那些是给整页用的，套在单组件上只会增加无关决策。

前置：`anti-cheap.md` 的硬禁令仍然生效（对比度、触摸目标、焦点环、reduced-motion）。

---

## 一、先定 props 契约，再写样式

组件的质量不取决于它好不好看，取决于它的 **API 是否可预测**。
一套 35 个组件的库，如果每个组件的变体参数叫法都不一样，它就不可用。

### 统一命名约定（来自一个真实 Vue3 玻璃组件库的设计）

| 维度 | prop 名 | 取值 | 说明 |
|---|---|---|---|
| 变体 | `variant` / `type` | `default \| primary \| danger` | 视觉重量，**不是**颜色名 |
| 语义色 | `color` | `info \| success \| warning \| error` | 只用于反馈类组件 |
| 尺寸 | `size` | `sm \| md \| lg` | 三档，不给 `xs`/`xl` |
| 形状 | `shape` | `default \| pill \| circle` | 圆角形态 |
| 可交互 | `interactive` | boolean | 是否启用 hover/active |
| 浅色 | `light` | boolean | 亮色背景变体 |
| 紧凑 | `compact` | boolean | 缩小内边距 |
| 危险 | `danger` | boolean | 破坏性操作样式 |

**规则**：
- **每个 prop 都带 validator 白名单**。自由字符串 prop 迟早会收到 `"Primary"`（大写 P）而静默失效。
- **不要做 `intensity` / `glass-strength` 这类连续 prop**。强度通过覆盖 CSS 变量实现（见 §二），而不是给每个组件加一个 0–1 的旋钮——那会让 API 面积爆炸，且用户不知道 0.6 和 0.7 的区别。
- 列表数据统一 `{ label, value }` 形状，不要每个组件自创 `{ text, id }` / `{ name, key }`。
- 双向绑定：主值 `v-model`（或 `value`+`onChange`），开关类用命名模型 `v-model:open` / `v-model:current`。

## 二、设计令牌（Design Tokens）

所有视觉值先进 `:root`，组件只引用令牌。**组件里不允许出现裸色值。**

```css
:root {
  /* 材质 */
  --lg-blur: 10px;
  --lg-bg: rgba(255,255,255,.05);
  --lg-bg-hover: rgba(255,255,255,.3);
  --lg-rim-size: 2px;
  --lg-rim-blur: 2px;
  --lg-rim-color: rgba(255,255,255,.5);
  --lg-radius: 24px;

  /* 语义色（玻璃上的文字同样守 anti-cheap 禁令：白用近白，不用纯 #fff） */
  --lg-text: #fbfbfd;
  --lg-accent: #0279ff;
  --lg-accent-highlight: #8abeff;
  --lg-danger: #ff1d40;
  --lg-danger-highlight: #ff7a7a;

  /* 浮层专用：比组件底色更实，防止内容透底 */
  --lg-overlay-bg: rgba(14,24,42,.84);

  /* 动效：点名属性，不用 all（all 会连带过渡布局属性，见 anti-cheap §一） */
  --lg-transition: transform .18s cubic-bezier(.2,.9,.3,1), opacity .18s, background-color .18s;
  --lg-transition-enter: transform .3s cubic-bezier(.22,1,.36,1), opacity .3s;  /* 浮层入场 */
}
```

**两级结构**：`MASTER`（全局令牌）+ `PAGE OVERRIDES`（页面级覆写）。
生成过程中**禁止即兴新增令牌**。需要新值时，要么复用现有令牌，要么停下来把它加进 MASTER 并说明理由。
即兴新增的令牌是设计系统腐烂的起点——三个月后没人知道 `--accent-2` 和 `--accent-alt` 有什么区别。

**多页一致性**（一个项目 ≥2 页、要跨页/跨会话复现时才启用；单页跳过）：
- 先把"绝不漂移的一套"钉死：品牌 accent、中性色族（bg/ink/border）、字体三件套（display/body/mono）、底材（grain/圆角/缓动）。页面级 override **只能改属于该页的东西**（spectacle / density / section 顺序 / 列宽），**不许动 accent 与 display 字体**——跨页的性格一致性不可协商。
- 未变化的值一律从 MASTER 继承，别在 override 里重复一遍；每开新页前先补上它的 override 记录，别边写边即兴。
- **改既有项目时，代码里的现成令牌赢过你的偏好**：先读真实的 CSS/theme/token 文件按实际值走，别往一个锁了 accent 的项目里塞一个新 `#4F46E5`（那是缺陷不是设计）。`document`（抽现成系统）与 `redesign`（修它）是两步、分开诚实做——**抽现实不是抽愿望**：代码用的是 `#fff` 和硬 `#333`，就照记下来再列进 drift，别粉饰。若现状和用户的新要求冲突，**摆出冲突让他定，不要静默覆盖**。

**颜色命名三段式**：`--{scope}-{role}-{state}`，例如 `--btn-bg-hover`。
不要 `--blue-500`（描述实现而非用途）或 `--color1`（无信息量）。

**OKLCH 优先**：需要生成色阶时用 `oklch()`，它在感知上均匀——`L` 相同的两个颜色看起来一样亮，而 HSL 的 `L=50%` 在黄色和蓝色上亮度差一倍。

## 三、组件清单基线

一套完整的界面库至少覆盖这六类。缺任何一类，用户就会自己拼一个风格不一致的。

**① 通用/材质**：玻璃容器、基础按钮、图标按钮、搜索条、FAB
**② 布局与导航**：侧边菜单、面包屑、分页、步骤条、标签页、Dock
**③ 数据录入**：文本输入、多行文本、数字输入、开关、下拉选择、复选组、单选组、日期选择
**④ 数据展示**：表格、统计数字、描述列表、标签、头像、时间线、进度条、徽章、空状态
**⑤ 反馈与浮层**：模态框、抽屉、下拉菜单、气泡确认、警告条、Toast、Tooltip、加载态（含骨架屏）
**⑥ 状态完整性**：每个交互组件都要有 default / hover / active / focus-visible / disabled / loading / error / success **八态**——这是组件路线**唯一的硬性清单**，不是建议

**八态里最常被漏掉的是 disabled、active 与 error**。
disabled 不是 `opacity: .5` 就完了——它要**三条通道一起**：`opacity: .5` **且** `cursor: not-allowed` **且** 原生 `disabled` 属性（或 `aria-disabled="true"`）。光降透明度只是"淡了的可用态"。且**不能**用 `pointer-events: none`（那会让 tooltip 无法解释"为什么不能点"）。
active 是"最常见的缺失态"——没有按下反馈的控件在触摸屏上像死的（见 `mobile-interaction.md` §九）。
error 态要给出**原因 + 修法**（"密码至少 8 位含数字"而非"无效"），不是只把边框变红。
success 通常**静默**才对——效果已经在屏幕上可见时，不要再为一个看得见的结果弹 toast（那是噪音）。

### 状态几何（做坏布局的硬规则）

- **任何两态之间都不许改 `border-width`**。default/hover/focus/error 用同一粗细；状态走 `background`/`border-color`/`box-shadow`/`outline`。改宽度 = 每个邻居错动 1px。
- **一行表单控件一个基准高度**（触摸 44px 为下限）。38px 输入框挨着 44px 按钮是最常见的"没调过"的味道。
- **焦点环 ≥3:1 对比相邻表面**，且**绝不做出现动画**——键盘用户需要它落焦即现（用 `outline`/`outline-offset` 或 `box-shadow`，别用会改几何的 `border`，见 §七）。
- **helper/error 槽预占位**：`min-height: 1lh`（即使为空），否则错误文案出现会把整块往下顶。
- **hover 态包在 `@media (hover: hover)` 里**，不然触屏上 hover 会"粘住"。

### 表格的五态

表格是最容易做坏的组件，因为它有五种独立状态需要同时正确：
1. **空**（无数据）——给引导文案与主操作，不是空白区域
2. **加载**——骨架屏保持列宽，不要用居中 spinner（会让布局跳动）
3. **错误**——给重试按钮
4. **筛选后为空**——文案必须区别于"完全没有数据"，并提供"清除筛选"
5. **正常**——行 hover、选中、排序指示、斑马纹（可选）

排序用**三态循环**：`升序 → 降序 → 关闭`。只有两态的排序无法回到未排序状态。

### 表格列对齐（不可协商）

**数值 / 百分比 / 货币一律右对齐 + `font-variant-numeric: tabular-nums`；文本 / 日期左对齐；状态徽章左或中。** 眼睛靠右边缘扫读量级——把数字居中或左对齐，一张表就变成了噪音，这是数据产品最刺眼的低级错误。
列宽：id/时间/状态用定宽（80–120px），名称/描述用 `1fr`；行高密度锁一档（紧凑 32–36 / 常规 40–48 / 宽松 56–64，移动 ≥44）。桌面不许横向滚动。

## 四、浮层组件的实现约定

**统一走 Portal / Teleport 到 `body`**：
```vue
<Teleport to="body">...</Teleport>
```
不 Teleport 的模态框会被祖先的 `overflow: hidden`、`transform`、`filter` 裁剪或创建新的包含块，导致 `position: fixed` 相对错误的元素定位。
**特别注意**：任何祖先有 `backdrop-filter` 或 `transform` 时，`position: fixed` 都会失效——这是玻璃拟态界面里最常见的浮层错位原因。

**开关用类名驱动 CSS 过渡，不用框架 `<Transition>`**：
```js
// is-open 类名 + CSS transition，比 JS 过渡更可控
el.classList.toggle('is-open', open);
```

**模糊度分层**——浮层比底层组件更模糊，制造"离屏幕更远"的深度感：
```css
.modal    { backdrop-filter: blur(calc(var(--lg-blur) + 8px)); }
.dropdown { backdrop-filter: blur(calc(var(--lg-blur) + 8px)); }
.tooltip  { backdrop-filter: blur(calc(var(--lg-blur) + 6px)); }
.drawer   { backdrop-filter: blur(calc(var(--lg-blur) + 10px)); }
```

**入场动画的位移方向必须符合来源**：
| 组件 | 起始态 | 时长 | 缓动 |
|---|---|---|---|
| Modal | `translateY(16px) scale(.95)` → 0 | `.3s` | `cubic-bezier(.22,1,.36,1)` |
| Dropdown | `translateY(-6px) scale(.96)` → 0 | `.22s` | 同上 |
| Drawer | `translateX(calc(100% + 28px))` → 0 | `.32s` | 同上 |
| Toast | `translateX(24px) scale(.95)` → 0 | `.28s` | 同上 |

`cubic-bezier(.22,1,.36,1)` 是"快进慢出"，比 `ease-out` 更有弹性且不过冲。
**位移方向**：Dropdown 从上方触发所以向上偏移起始，Drawer 从右侧滑入所以向右偏移起始。方向错了会感觉"从错误的地方长出来"。

**浮层底色更实**：用 `--lg-overlay-bg: rgba(14,24,42,.84)` 而非组件的 `.05`。
浮层下面往往是密集内容，透明度太高会导致文字叠文字，完全不可读。
**密集表单或破坏性操作的确认弹窗，进一步提高不透明度。**

**关闭路径必须齐全**：点击遮罩（`@click.self`）、ESC 键（`document keydown`）、关闭按钮，三条都要有。
只有 X 按钮的模态框在键盘操作下是死路。
关闭后要**归还焦点**到触发元素，否则键盘用户的焦点会丢在 `body` 上。

**Toast 单例**：
```js
const toasts = reactive([]);           // 模块级单例
let seed = 0;
export function showToast(message, type = 'info', duration = 2800) { ... }
export function dismissToast(id) {
  const t = toasts.find(x => x.id === id);
  t.leaving = true;                     // 先播离场动画
  setTimeout(() => splice(t), 260);     // 260ms 对齐 CSS 的 .24s 出场
}
```
移除前的等待时间必须与 CSS 离场动画时长对齐，否则要么动画被截断，要么留下空白占位。

## 五、Tooltip 的纯 CSS 实现

不需要 JS 的 tooltip，用 `data-*` + `::after`：
```css
.tip { position: relative; }
.tip::after {
  content: attr(data-tooltip);
  position: absolute; bottom: calc(100% + 6px); left: 50%;
  transform: translateX(-50%) scale(.96);
  padding: 4px 8px; border-radius: 6px; font-size: 12px;
  background: var(--lg-overlay-bg); color: var(--lg-text);
  backdrop-filter: blur(calc(var(--lg-blur) + 6px));
  opacity: 0; pointer-events: none;
  transition: opacity .18s, transform .18s;
  white-space: nowrap;
}
.tip:hover::after, .tip:focus-visible::after { opacity: 1; transform: translateX(-50%) scale(1); }
```
**必须**同时响应 `:hover` 和 `:focus-visible`——只有 hover 的 tooltip 对键盘用户不存在。
`white-space: nowrap` 防止长文案折成窄条；但超长文案（>40 字）应该用 popover 而不是 tooltip。

## 六、实时调参器（开发期工具）

做组件库时，给自己建一个令牌调参面板，比反复改 CSS 快得多：

```js
// 4 个 range 输入实时改写全站令牌
const bind = (prop, el) => el.addEventListener('input', () =>
  document.documentElement.style.setProperty(prop, el.value + 'px'));
bind('--lg-blur', blurInput);          // 0–24
bind('--lg-bg', bgInput);              // 0–0.45
bind('--lg-rim-size', rimInput);       // 0.5–4
bind('--lg-rim-blur', rimInput);       // 与 rim-size 同值联动
```

**背景切换器**：玻璃组件必须在**多种背景**上验证。至少四套：
- `grid`：细网格线（暴露模糊不足）
- `aurora`：多层径向渐变（暴露色散缺失）
- `prism`：高对比棱镜渐变（暴露对比度问题）
- `light`：亮色主题（暴露白底白字）

只在深色纯底上测玻璃组件，等于没测。玻璃的全部风险都来自"背景不确定"。

## 七、组件级的可访问性

- **语义优先**：`<button>` 而非 `<div onclick>`。用了 div 就必须补 `role="button"` + `tabindex="0"` + `keydown` 处理 Enter/Space，三件事漏一件就不可访问。
- **图标按钮**必须有 `aria-label`，且配 tooltip。
- **开关**：`role="switch"` + `aria-checked`，不是 `role="checkbox"`。
- **表格**：`<th scope="col">`，排序按钮加 `aria-sort`。
- **加载态**：`aria-busy="true"`，且用 `aria-live="polite"` 通报完成。
- **焦点环**：`:focus-visible` 而非 `:focus`（`:focus` 会让鼠标点击也出环，用户以为是 bug）。环要 ≥3:1 对比相邻表面，静止时预留 `outline: 2px solid transparent` 避免落焦抖动。
  - 圆角组件上 `outline` 与 `box-shadow: 0 0 0 3px` 都可跟随圆角（现代浏览器的 `outline` 已圆角化：Chrome 94+/Safari 16.4+/Firefox 88+），按视觉选即可。
  - **但优先 `outline`**：进入 `forced-colors`（Windows 高对比）时系统会**抹掉 `box-shadow`**，纯靠 box-shadow 的焦点环会直接消失；`outline` 走系统 `Outline` 色，得以保留。用 box-shadow 时必须另加 `@media (forced-colors: active)` 的 outline 兜底。
- **装饰性元素** `aria-hidden="true"`，避免读屏器念出无意义的图形。

## 八、性能红线

- **滚动列表里不要每一项都是玻璃**。每个 `backdrop-filter` 都要采样并模糊它背后的内容，100 个列表项就是 100 次。改成：列表项用普通卡片，只保留**一个**浮动玻璃元素（工具栏/FAB）复用同一个背景采样。
- `backdrop-filter` 会创建新的层叠上下文与包含块，导致内部 `position: fixed` 失效（见 §四）。
- 动画只用 `transform` / `opacity`，并给持续动画的元素加 `will-change: transform`（动画结束后**移除**，长期挂着会占用显存）。
- `box-shadow` 模糊半径 > 40px 时绘制成本显著上升。大阴影改用预渲染的 PNG 或 `filter: drop-shadow()`。

## 九、图表的可访问性回退（组件层）

- **颜色不能是唯一信号**。涨跌 / 状态 / 系列除了 hue，还要叠 **形状、图标或纹理**（▲/▼、✓/✕、斜纹）——约 8% 男性有色觉缺陷，纯红配纯绿是最经典的失效。
- **脆弱图型必须给非视觉等价物**。sparkline、热力图、多系列折线这类"看着有、读屏全丢"的图，随图附一个 `aria-hidden` 之外的**文字摘要或数据表**（"较昨日 +12.4%"），否则对键盘/读屏用户它等于不存在。
- 图表容器要能键盘进入（`tabindex="0"` + 方向键走系列），别只做 `mouseenter` 的 tooltip（触摸屏点不出）。

## 十、运行时多主题 / 换肤

**默认是单一锁定配色**——不要主动加主题切换器。只有 brief 明确要求（亮/暗开关、可命名的多套主题、给客户预览挑色）才做，且做了就要吃下面这套"每个令牌都要亮/暗双值"的税。

**整档主题，不是换个强调色**：一次切换必须**整套协调系统一起动**——bg、surface、ink、muted、border **和** accent。只换 accent 而每套都保持同一近黑底 = "一个主题的五个高亮色"，点了确实响应、但页面什么都没变，是最常见的近似失败。
- 要亮色选项就给一条**真正的浅色档**（浅色页令牌：染色 off-white 底、近黑 ink、浅色版 `--dim`），别把同一个暗底每个主题调亮/调暗几个百分点——那是 N 个同色深浅、不是 N 个主题。好的组合是"2–3 套真深色宝石色 + 1–2 套真浅色档"。
- **强调色选取器（accent picker）本身不是主题**：它可以和一个**独立的亮/暗开关**并存（teal/indigo/plum… 只给当前亮/暗档重上色），但两个控件在实现里也要分开——`applyTheme(name)` 读当前是不是暗档、选该色的暗色安全变体，`applyMode(dark)` 再重新贴回当前强调色，谁也别盖谁；两者各自持久化到 `localStorage`。

**令牌语义要跨切换存活**：
- **`--dim` 只给发丝线和三级装饰，绝不用于正文**。它是"贴着底色"定义的，暗档调好的低对比淡字，翻到浅色档就近乎看不见。任何 `color: var(--dim)` 用在真文字上都是只在切换那一刻才暴露的潜在 bug——**发多主题前审一遍所有 `color: var(--dim)` 调用点**，正文级次文字一律走 `--muted`。
- **`--ink` / `--bg` 角色互换但同名变量必须同时承载两档**——凡是被期望参与切换的地方，绝不硬编码这两个色。
- **每套主题各给一个 `--on-accent`**（叠在 accent 填充上的文字/图标色）：深 accent 配浅字、亮 accent 配深字，别全局写死一个值到处复用。

**没有一处能硬编码"第一套主题"的颜色**：
- **凡是朝页面底色淡出的渐变/遮罩**（暗角、图注 scrim、导航滚动淡入）用 `color-mix(in srgb, var(--bg) X%, transparent)`，不是从第一套抄的 `rgba(r,g,b,X)`。
- **任何 Canvas/WebGL/Three 引擎**画到页面同色系元素（连线/节点/粒子/标签）都要从**活的 JS 调色对象**（或 `getComputedStyle` 读自定义属性）取当前主题色、每次切换更新——否则暗档起稿的 canvas 一翻浅色档就线条融进背景、整块失效。
- 写成字面 `rgba(255,255,255,.07)` 的描边默认假定暗底；改从 `--ink` 派生（`color-mix` 或每套预算一个 rgba），浅色档才不会消失或糊成一团。

**验证**：切到**每一套**主题各查一遍——WCAG AA 对比度是**逐主题**判定（不是只验你最初设计的那套）、渐变/描边有没有变成错色斑块、引擎元素还在不在。**只在默认主题里测过的切换器 = 未验证，不是已完成。**

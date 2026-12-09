# 液态玻璃材质（Liquid Glass）

这是一条**材质专线**，不是页面类型。玻璃可以出现在网页、组件、移动端、软件界面里。
加载本篇的前提：你已经知道在做哪类界面（`web-craft` / `ui-components` / `mobile-interaction` / `software-ux`），
现在要给它加玻璃材质。

**先读 §一。大多数情况下，答案是"不要大面积用玻璃"。**

---

## 一、放置规则：玻璃是层级材料，不是壁纸

这是 Apple HIG 对液态玻璃最核心的一条，也是最容易被违反的一条。

**玻璃表达的是"这块东西浮在内容之上"**。当你到处都用玻璃，它就不再表达任何信息了。

### 该用玻璃的地方

- 全局与局部**导航**（顶栏、侧栏、TabBar）
- **工具栏**、命令面板、浮动操作簇（FAB cluster）
- **浮层**：popover、sheet、menu、modal、tooltip、toast
- **瞬态/活动控件**：slider、toggle、segmented control、scrubber、inspector
- 拖拽中的元素、选中态的卡片

### 不该用玻璃的地方

- 网格里**重复的内容卡片**——一整墙玻璃卡 = 一整墙噪音
- **表格、文档、表单、图表、信息流、密集数据面板**——玻璃会吃掉文字对比度
- **纯装饰背景**——玻璃不是纹理，是材料
- 任何"大面积模糊会损害可读性"的表面

### 一屏一个主玻璃系统

> Prefer one prominent glass system per viewport.

如果顶栏、底部 TabBar、浮动 inspector 都是玻璃，**次要的那些必须更 calm**（更低模糊、更实底色、更弱高光）。
三处同等强度的玻璃 = 没有层级。

**密集表单或破坏性操作的确认弹窗，进一步提高不透明度。**
用户需要确定地读到"我要删除什么"，而不是透过一层毛玻璃猜。

## 二、三档实现路线

按**真实折射程度**与**平台兼容性**排序。选能满足需求的最低档。

| 档 | 技术 | 折射真实性 | 兼容性 | 性能 | 何时用 |
|---|---|---|---|---|---|
| **① 纯 CSS** | `backdrop-filter` + 内阴影 | 无位移，靠光影暗示弧面 | 好（需 `@supports` 降级） | 高 | **默认选择**。90% 的场景 |
| **② SVG 位移滤镜** | `feDisplacementMap` + 三色分离 | 真边缘折射 | 差（仅 Chromium） | 中 | 少数几个 hero 级玻璃元素 |
| **③ 着色器** | AGSL / GLSL / SDF | 完整折射 + 色散 + 光照 | 平台锁定 | 低（需 GPU 层管理） | 原生 App、独一无二的材质 |

**规则**：能用 ① 就不要 ②，能用 ② 就不要 ③。
每一档升级都要付兼容性与性能的代价，而大多数用户**看不出**①和③的区别——他们只看得出"干净"还是"脏"。

---

## 三、档 ①：纯 CSS（默认路线）

### 核心配方：三件套

一个真实 Vue3 玻璃组件库的核心发现——**不需要 SVG 位移、不需要 WebGL、不需要 Canvas**：

```
5% 白底 + blur(10px) + 对角双向内阴影
```

```css
:root {
  --lg-blur: 10px;
  --lg-bg: rgba(255,255,255,.05);
  --lg-bg-hover: rgba(255,255,255,.3);
  --lg-rim-size: 2px;
  --lg-rim-blur: 2px;
  --lg-rim-color: rgba(255,255,255,.5);
  --lg-radius: 24px;
}

.lg-glass {
  background: var(--lg-bg);
  backdrop-filter: blur(var(--lg-blur));
  -webkit-backdrop-filter: blur(var(--lg-blur));
  border-radius: var(--lg-radius);
  /* 关键：对角双向内阴影，不是实线边框 */
  box-shadow:
    inset  var(--lg-rim-size)  var(--lg-rim-size) var(--lg-rim-blur) var(--lg-rim-color),
    inset calc(-1 * var(--lg-rim-size)) calc(-1 * var(--lg-rim-size)) var(--lg-rim-blur) var(--lg-rim-color);
}
```

**为什么是对角双向内阴影而不是 `border`**：
左上 + 右下两个方向的 inset 高光，在圆角处自然形成"一侧受光、对侧衰减"的弧面折射感。
实线 `border` 是一圈均匀的线，看起来像贴纸，不像玻璃。

**为什么底色只要 5%**：
传统毛玻璃用 `rgba(255,255,255,.15–.30)`，那个白度会让玻璃**发灰**，失去通透感。
5% 刚好够让表面可辨识，又不会洗掉背景。这是"通透不发灰"的关键数值。

### Apple 风格的更完整令牌集

需要更接近 Apple 官方质感时，用这套（含饱和度提升与外阴影）：

```css
:root {
  --lg-radius-xl: 28px;  --lg-radius-lg: 20px;  --lg-radius-md: 14px;
  --lg-blur: 22px;
  --lg-saturation: 1.35;          /* 关键：玻璃会洗掉背景色彩，需补饱和 */
  --lg-fill: rgba(255,255,255,.56);
  --lg-fill-strong: rgba(255,255,255,.74);
  --lg-stroke: rgba(255,255,255,.62);
  --lg-stroke-dark: rgba(20,24,31,.12);
  --lg-shadow: 0 18px 44px rgba(18,23,34,.18);
  --lg-highlight: inset 0 1px 0 rgba(255,255,255,.72);
}
```

```css
.glass-chrome {
  background:
    linear-gradient(135deg, rgba(255,255,255,.38), transparent 42%),  /* 左上受光 */
    var(--lg-fill);
  border: 1px solid var(--lg-stroke);
  border-bottom-color: var(--lg-stroke-dark);   /* 底边单独用暗描边 = 模拟底部阴影 */
  border-radius: var(--lg-radius-xl);
  box-shadow: var(--lg-shadow), var(--lg-highlight);   /* 外阴影 + inset 顶部高光，同一条声明 */
}

@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-chrome { backdrop-filter: blur(var(--lg-blur)) saturate(var(--lg-saturation)); }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-chrome { background: var(--lg-fill-strong); }   /* 降级为更实的纯色 */
}
```

**三个细节，每个都有物理依据**：
1. `saturate(1.35)`——模糊会降低背景的色彩浓度，不补饱和的话玻璃看起来"灰蒙蒙"。
2. `border-bottom-color` 单独用暗色——真实玻璃的底部边缘是背光面，均匀描边会显得平。
3. `linear-gradient(135deg, ...)` 的受光层停在 `42%`——超过一半就变成"半白半透"的分块，不是渐变光照。

### 暗色模式覆写

```css
[data-theme="dark"] {
  --lg-fill: rgba(24,28,36,.50);
  --lg-fill-strong: rgba(32,37,48,.72);
  --lg-stroke: rgba(255,255,255,.18);        /* 暗色下高光要弱得多 */
  --lg-stroke-dark: rgba(0,0,0,.35);
  --lg-shadow: 0 18px 44px rgba(0,0,0,.38);
  --lg-highlight: inset 0 1px 0 rgba(255,255,255,.20);   /* .72 → .20 */
}
```

暗色模式下顶部高光从 `.72` 降到 `.20`。不降的话，暗色界面里每块玻璃顶部都有一条刺眼的白线。

### 组件级参数速查（实测值）

| 组件 | 关键数值 |
|---|---|
| 顶部导航 | `rgba(255,255,255,.8)` + `blur(36px)` + `inset 0 -2px 2px` |
| 浮动胶囊条 | `blur(10px)` + `border 1px rgba(255,255,255,.6)` + `radius 32px` |
| 搜索条 | 高 92px / `radius 54px`；激活态转纯白卡片 `radius 32px` + `0 16px 40px rgba(0,22,46,.18)`；紧凑版 56px / `9999px` |
| 实心按钮 | `inset -1.2px -1.2px 1px rgba(255,255,255,.3), inset 1.2px 1.2px 2px var(--accent-highlight)` |
| 圆形 FAB | 96px；大号 114px（图标 60px / 文字 15px） |
| Modal | `blur(base + 8px)`、`max-width 480px`、`radius 28px`、`0 24px 60px rgba(0,10,28,.42)` |
| Dropdown | `blur(base + 8px)`、`radius 20px` |
| Tooltip | `blur(base + 6px)`、`font-size 12px` |
| Drawer | `blur(base + 10px)`、`width: min(460px, 100vw - 28px)`、`inset 14px` |
| 开关 | 轨道 52×30、球 22px、选中 `translateX(22px)` |
| 输入框 | `radius 16px`；聚焦时底色 `.16` + `inset 1.5px 1.5px 2px rgba(138,190,255,.8)` + `0 0 0 3px rgba(2,121,255,.25)` |
| 表格容器 | `radius 20px`、表头底 `rgba(255,255,255,.08)`、行 hover `.09`、字号 13.5px |
| Dock 按钮 | 44px；hover `translateY(-4px) scale(1.12)` |
| 标签页选中 | `rgba(255,255,255,.26)` + 双向内高光 + `0 2px 10px rgba(0,0,0,.12)` |

**浮层模糊度递增规律**：`blur(calc(var(--lg-blur) + N px))`，N 随"离底层的深度"增加：
Tooltip +6 < Modal/Dropdown/Toast +8 < Drawer +10。

---

## 四、档 ②：SVG 位移滤镜（真边缘折射）

需要真实的**边缘折射 + 色散**时用这一档。核心是"边缘限定三色分离位移"。

### 滤镜链顺序（顺序是承重的，不能调）

```
1. feImage href={displacementMap}  → DISPLACEMENT_MAP
   (preserveAspectRatio="xMidYMid slice")
2. feColorMatrix (灰度 .3/.3/.3)
   → feComponentTransfer / feFuncA type="discrete" tableValues="0 {aberration*0.05} 1"
   → EDGE_MASK                     ← 只作用于边缘，中心保持清晰
3. feOffset SourceGraphic → CENTER_ORIGINAL
4. 三次 feDisplacementMap（各取 R/G/B 通道），scale 分别为：
     displacementScale * -1
     displacementScale * (-1 - aberration*0.05)
     displacementScale * (-1 - aberration*0.1)
   → 各经 feColorMatrix 抽单通道 → 两次 feBlend mode="screen" 合成色差
5. feGaussianBlur stdDeviation={max(0.1, 0.5 - aberration*0.1)}
   → feComposite in EDGE_MASK
   → 与 CENTER_CLEAN（feFuncA table "1 0" 反相遮罩）用 operator="over" 叠合
```

**为什么是"边缘限定"**：整块位移会让文字变形不可读。
`EDGE_MASK` 用 `feFuncA type="discrete"` 把中间调压成 0、只保留边缘，实现"中心清晰 + 边缘折射"——这正是真实玻璃的物理行为。

**为什么三次位移**：R/G/B 三个通道用**递增的 scale**（`-1`、`-1-.05a`、`-1-.1a`），位移量不同就产生色散。
`feBlend mode="screen"` 把三个单通道结果加色混合。

### 外层 CSS

```js
backdropFilter: `blur(${(overLight ? 12 : 4) + blurAmount * 32}px) saturate(${saturation}%)`
```

边框用双层 mask + `mask-composite: exclude`（`mix-blend-mode: screen` opacity .2 / `overlay`）：
```css
box-shadow:
  0 0 0 .5px rgba(255,255,255,.5) inset,
  0 1px 3px rgba(255,255,255,.25) inset,
  0 1px 4px rgba(0,0,0,.35);
```
`0 0 0 .5px` 是发丝级描边——比 `1px` 细，在 Retina 上才不会出现"框感"。

### 参数与取值范围

| prop | 默认 | 范围 | 说明 |
|---|---|---|---|
| `displacementScale` | 70 | 0–200 | 折射强度。越大边缘扭曲越强 |
| `blurAmount` | 0.0625 | 0–1 | 映射到 `blur(4 + x*32)px` |
| `saturation` | 140 | 100–300 | 百分比 |
| `aberrationIntensity` | 2 | 0–20 | 色散强度 |
| `elasticity` | 0.15 | 0–1 | 鼠标跟随的弹性形变 |
| `cornerRadius` | 999 | 0–100 | 999 = 胶囊 |
| `overLight` | false | — | 亮背景模式 |

`overLight=true` 时：`displacementScale * 0.5`、blur 基数 4→12、阴影改 `0 16px 70px rgba(0,0,0,.75)`、叠两层黑（opacity .2 + `mix-blend-overlay`）压暗。
**亮背景下玻璃必须压暗**，否则白色高光叠白色背景 = 完全看不见边界。

### displacement map 的两种来源

- **预置**：内联 base64（standard / polar / prominent 三种，2 JPEG + 1 PNG）。零运行时成本。
- **程序化生成**（shader 模式）：离屏 canvas 逐像素跑片段着色器，
  `roundedRectSDF(ix, iy, 0.3, 0.2, 0.6)` + 双 `smoothStep`，R 通道存 dx、G/B 存 dy，
  边缘 2px 内做 edgeFactor 平滑，最后 `toDataURL()`。
  **最准确，但最不稳定**（依赖浮点精度与 canvas 实现差异）。

### 鼠标跟随的弹性形变

```js
const activationZone = 200;                       // 按**边缘距离**算，不是中心距离
const fadeIn = 1 - edgeDistance / activationZone;
const stretch = Math.min(centerDistance / 300, 1) * elasticity * fadeIn;
scaleX = 1 + Math.abs(nx) * stretch * 0.3 - Math.abs(ny) * stretch * 0.15;   // 下限 0.8
dx = (mouseX - centerX) * elasticity * 0.1 * fadeIn;
```

**按边缘距离而非中心距离**是关键：大元素（如整张卡片）如果用中心距离，鼠标在卡片边缘时形变已经衰减到 0，感觉不到响应。
`scaleX` 下限 `0.8` 防止极端情况下元素被压成一条线。
`:active` 时改为固定 `scale(0.96)`，不与弹性形变叠加。

边框渐变角度跟随鼠标：`135 + mouseOffset.x * 1.2` deg。

### 浏览器兼容（必须明说）

> **Safari 与 Firefox 仅部分支持，位移/边缘折射不可见。**

`feImage` + 3×`feDisplacementMap` **仅在 Chromium 生效**。
Firefox 需要 UA 检测后直接 `filter: null` 降级。
Safari 会渲染但边缘折射不可见。

**这意味着**：如果你的用户群有显著的 Safari/Firefox 占比（中文互联网通常有），档 ② 的核心效果**大部分用户看不到**。
所以档 ② 只适合：① 内部工具（可指定浏览器）② hero 级单元素（看不到也不影响可用性）③ 明确以 Chromium 为目标的产品。

**不要把档 ② 用在承载功能的地方**（导航、表单、按钮的可读性）。

---

## 五、档 ③：着色器（原生 / SDF 折射）

完整折射 + 色散 + 双向斜面光照。用于原生 App 或需要独一无二材质的场景。

### 效果链顺序（强制）

```
color filter  ⇒  blur  ⇒  lens
```

**顺序不可调**。lens（折射）必须在 blur 之后——先折射再模糊会把折射边缘糊掉；
color filter 必须最先，因为后续的模糊与折射都基于已调色的像素。

### 统一参数规范（一套跨组件的基线）

```
blur   = 2dp
lens   = refractionHeight 12dp, refractionAmount 24dp, chromaticAberration = true
底色   = 15% 不透明度（浅色 FAFAFA / 深色 121212）
常驻光影 = highlight 0.15 · shadow 0.08 · innerShadow radius 4dp alpha 0.1
```

**模糊不要超过 8–12dp**。32dp 的模糊在移动端会显著掉帧，且看起来像"没对焦"而不是"玻璃"。

**lens 的取值上下限**：`refractionHeight ∈ [0, 形状最小圆角]`、`refractionAmount ∈ [0, 短边]`。
关键陷阱——**形状若不是 `CornerBasedShape`，其 `minCornerRadius = 0`，`refractionHeight` 被夹到 0，折射直接没效果**（不是变弱，是完全没有）。给非圆角形状上 lens 前先确认这一点。

### SDF 折射着色器五步（AGSL）

从一张 SDF 位图（R 通道存有符号距离，G/B 通道存法线 xy）计算折射：

```
1. 坐标映射   p = coord / size * sdfTexSize;  越界返回 half4(0)
2. 解码       sd = v.r * 2 - 1
              v.a = smoothstep(0.5, 1.0, v.a)      // alpha 作抗锯齿遮罩
              v.a <= 0 提前返回；0 < v.a < 1（边缘）时把 sd 置 0
3. 法线       normal = normalize(v.gb * 2 - 1)
4. 折射       circleMap(x) = 1 - sqrt(1 - x²)     // 线性距离 → 圆面轮廓
              intensity = circleMap(1 - min(1, -sd * 1.5))
              refractedCoord = coord - intensity * refractionHeight * normal
              color = content.eval(refractedCoord) * v.a
5. 双向斜面光照
              lightDir = (cos, sin)(lightAngle * π/180)
              正面 bevel = clamp(dot(normal, lightDir), 0, 1)
                   color.rgb *= 1 + 0.5 * intensity * bevel
              背面 用 dot(normal, -lightDir)，乘窄带权
                   min(1, smoothstep(1, 0, |intensity - 0.25| * 6))
                   → 只在 intensity ≈ 0.25 的边缘环带提亮
```

**第 5 步的窄带权是精髓**：背面高光只在 `intensity ≈ 0.25` 的一条窄环带上出现，
这就形成了真实玻璃倒角的"双侧高光"——正面一片、边缘一圈细亮线。
全区域提亮会得到一个均匀发光的塑料球。

`circleMap` 把线性 SDF 距离转成圆面轮廓，是折射看起来"有厚度"而不是"贴图偏移"的原因。

### 自适应亮度玻璃

玻璃背后的内容亮度会变（滚动经过图片、暗色区、亮色区）。固定参数的玻璃在暗背景上会糊成一团。

**采样**：每 500ms 一次，`layer.toImageBitmap().scale(5,5).readPixels(IntArray(25))`——
缩到 5×5 再读 25 个像素，成本极低。**不要每帧采样**，也不要读全尺寸位图。

**亮度权重（BT.709）**：`0.2126R + 0.7152G + 0.0722B`。
（去饱和矩阵用 `0.213 / 0.715 / 0.072`，同一套权重的三位小数版。）

**符号保持平方**——把线性亮度转成感知亮度：
```
v = luminance * 2 - 1              // 映射到 [-1, 1]
l = sign(v) * v * v                // 平方但保留符号
```

**参数映射**（`l > 0` = 背景偏亮，`l < 0` = 背景偏暗）：
```
brightness = l>0 ? lerp(0.1, 0.5, l) : lerp(0.1, -0.2, -l)
contrast   = l>0 ? lerp(1, 0, l)     : 1
saturation = 1.5
blur       = l>0 ? lerp(8dp, 16dp, l): lerp(8dp, 2dp, -l)
```

**亮背景 → 更糊、更亮、降对比**（内容太杂，糊掉才能读玻璃上的文字）。
**暗背景 → 更清、更暗**（内容本来就干净，保留细节）。
文字色：`luminance > 0.5 → 黑字，否则白字`。用 `tween(1000)` 平滑过渡，不要瞬变。

### 渐进模糊（Progressive Blur）

滚动容器边缘的模糊渐隐，用于"内容从玻璃下方滑出"的效果：

```
blur(4dp) + AGSL AlphaMask:
blurAlpha = tintAlpha = smoothstep(size.y, size.y * 0.5, coord.y)   // 自底向上渐隐
color = mix(content.eval(coord) * blurAlpha, tint * tintAlpha, tintIntensity)
tintIntensity = 0.8    // tint: 浅色 White / 暗色 0xFF808080
```

### 高光预设

| 预设 | width | blurRadius | alpha | falloff | 适用 |
|---|---|---|---|---|---|
| `Strong` | 1dp | 0.5dp | 0.8 | 2.0 | 亮色主题 |
| `Default` | — | — | — | — | 通用 |
| `Ambient` | 环境光 | | | | 按压时 width/blurRadius 各除以 1.5，alpha = progress |
| `Weak` | 0.5dp | 0.25dp | 0.3 | 0.5 | 暗色主题 |
| `Plain` | — | — | — | — | 无高光，最省性能 |

高光角度可以跟随设备重力（`uiSensor.gravityAngle`，falloff 2.0）——
转动手机时高光方向不变，玻璃会立刻显得"假"。这是移动端玻璃的关键细节，桌面端不需要。

### 平台门槛与性能红线

| 能力 | 门槛 |
|---|---|
| `RenderEffect`（blur） | Android API 31+ (12) |
| `RuntimeShader`（AGSL / lens / SDF） | Android API 33+ (13) |

**必须运行时检查并降级**：
```kotlin
if (!isRenderEffectSupported()) return          // 降级为 White@0.2 半透明
if (!isRuntimeShaderSupported()) return         // 降级为无折射玻璃
```
`minSdk 21` 只保证**编译期**通过，运行时在低版本上会静默无效果。

**性能红线**：
- **禁止滚动列表每项独立 backdrop**。`LazyColumn` 每项都是玻璃必掉帧。
  改成：列表项用普通卡片，只保留**一个**浮动玻璃元素复用同一背景采样。
- **玻璃嵌套 ≤ 2–3 层**，且必须走 `exportedBackdrop`。
  每层玻璃都录到独立 GraphicsLayer 并各复制一份背景采样，GPU 图层尺寸/数量有硬件上限。
  超限会 **native 崩溃**（SIGSEGV / Fatal signal 11, code 2 SEGV_ACCERR）。
- 效果链过长时精简为 `blur(8dp) + lens(16dp, 16dp)`。
- 不需要高光阴影时用 `drawPlainBackdrop` 而非 `drawBackdrop`。
- blur 32dp 过大，改 8–12dp。

**踩坑结论**：
- 玻璃上叠玻璃**必须**用 `exportedBackdrop`；`rememberLayerBackdrop` 必须配 `Modifier.layerBackdrop`。
- **禁止** `layerBackdrop` + `drawBackdrop` 同层 → SIGSEGV。
- "效果完全不生效" 的最常见原因：漏了 `Modifier.layerBackdrop(backdrop)`，
  或者背景与玻璃不在同一图层树（玻璃必须在背景**之后**声明）。
- `Backdrop.drawBackdrop(density, coordinates = null)` 画不出任何东西——依赖坐标的 backdrop 需要有效 `LayoutCoordinates`。
  调试时改用不依赖坐标的 `rememberCanvasBackdrop`。
- 走 Maven 依赖时**必须删除**库源码副本目录（`effects/`、`backdrops/`），否则重复声明冲突。

**Android 侧其它必踩点（Compose/RenderEffect 路线）**：
- `android:hardwareAccelerated="true"` 必须开着（Application 默认开），否则 RenderEffect 静默失效。
- 协程一律 `rememberCoroutineScope()`，**禁用** `GlobalScope.launch`（重组不回收 = 内存泄漏）。
- 每帧复用的对象（如 `InteractiveHighlight`）必须包在 `remember { … }` 里，否则每次重组重建 → 掉帧。
- 自适应亮度那类 `while (isActive)` 采样循环里**必须有 `delay()`**，少了就是 CPU 空转直到 ANR。
- `exportedBackdrop` 嵌套上限约 3 层（根 → 顶栏/菜单 → 菜单项）；键盘与底部导航这类互斥的全屏层，用开关**二选一**，别同时挂满 backdrop 树。
- 版本坑要当真：官方文档里的 `exposureAdjustment` / `gammaAdjustment` 在当前库版本**可能尚未实现**，调用即失败——以运行时/源码为准，别只信文档。

---

## 六、四连降级（可访问性，P0 级）

玻璃的可访问性风险高于任何普通材质，因为它**主动降低对比度**。四个媒体查询必须都处理
（与 `SKILL.md`、`preflight.md` 的"四连降级"一致）：

```css
/* ① 用户要求降低透明度 */
@media (prefers-reduced-transparency: reduce) {
  .glass { background: var(--lg-fill-strong); backdrop-filter: none; }
}

/* ② 用户要求更高对比度 */
@media (prefers-contrast: more) {
  .glass { background: var(--lg-fill-strong); backdrop-filter: none;
           border-color: currentColor; }
}

/* ③ 用户关闭动效 */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .001ms !important;
    scroll-behavior: auto !important;
  }
}

/* ④ Windows 高对比度主题 */
@media (forced-colors: active) {
  .glass {
    background: Canvas;                 /* 用系统色关键字，不要硬编码 */
    border: 1px solid ButtonText;
    box-shadow: none;
  }
}
```

**`forced-colors` 必须用系统色关键字**（`Canvas` / `ButtonText` / `Highlight`），
硬编码的 `#fff` 会被系统强制覆盖，而硬编码的 `rgba()` 会直接失效导致元素不可见。

### 玻璃上的文字与焦点

- **玻璃控件始终提供可见焦点环**（≥3:1 对比相邻表面）。圆角上 `box-shadow: 0 0 0 3px` 与 `outline` 都可跟随（现代浏览器 outline 已圆角化）；但**要带 `outline` 的 `forced-colors` 兜底**——高对比模式会抹掉 box-shadow，详见 `ui-components.md` §七。
- 玻璃上的文字对比度必须在**多种内容背景**下实测：纯白底、纯黑底、彩色图片、密集文字。
  背景复杂时用更强 scrim 或更不透明填充。
- 用语义元素（`button` / `nav` / `dialog` / `input`），不要 div-only。
- 图标必须有 accessible name + tooltip。
- **禁止 idle shimmer 或持续背景动效**（在生产力界面里）。玻璃自己"呼吸发光"是装饰，不是功能。

## 七、合规红线

如果做的是"Apple 风格"玻璃：

- 只能称 **Apple-inspired** / **Liquid Glass-inspired**，不得呈现为官方 Apple 组件库。
- 不得复制 Apple 专有资产：logos、SF Symbols、产品截图、官方渲染图。
- **不得声称通过 Apple review**，只能说"follows a practical interpretation of Apple HIG principles"。
- 不得再分发 Apple 资产。

## 八、选型决策树

```
需要玻璃吗？
├─ 它是导航/工具栏/浮层/瞬态控件吗？
│   ├─ 否 → 不要玻璃。用实心卡片或淡着色底。
│   └─ 是 ↓
├─ 一屏内已经有主玻璃系统了吗？
│   ├─ 是 → 这一块要更 calm（更低模糊、更实底色、更弱高光）
│   └─ 否 ↓
├─ 用户群能锁定 Chromium 吗？且这是 hero 级单元素吗？
│   ├─ 是 → 档 ②（SVG 位移滤镜，真边缘折射）
│   └─ 否 ↓
├─ 是原生 App 且需要独一无二材质吗？
│   ├─ 是 → 档 ③（着色器 + SDF + 自适应亮度）
│   └─ 否 → 档 ①（纯 CSS：5% 白底 + blur + 对角双向内阴影）
```

**默认答案是档 ①。** 它在所有浏览器都能工作（带 `@supports` 降级），性能最好，
而 90% 的用户看不出它和档 ③ 的区别——他们只看得出干净还是脏。

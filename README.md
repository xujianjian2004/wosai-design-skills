# WOSAI-Design-skill

> 设计能力集：**默认产物会长得一模一样，而「一模一样」就是廉价感的来源。** 本技能让每一次产出都携带至少一个可被指认的、只属于这个产品的设计决定。

覆盖四类界面的**产出**与**审计**：给出有明确视觉主张、非模板化的界面与交互；也能对现有界面做只读诊断与分级修复建议。附带一条**液态玻璃材质专线**和一个**零依赖的交付前自检门禁**。

---

## 覆盖范围

| 场景 | 判据 | 深度材料 |
|---|---|---|
| **网页设计** | 任务是让人**记住**（落地页 / 品牌站 / 活动页 / 编辑型内容页，含商业转化页信任红线） | `references/web-craft.md` |
| **软件交互** | 任务是让人**用完**（后台 / 工作台 / 编辑器 / AI Agent 控制台 / 工具软件） | `references/software-ux.md` |
| **移动端交互** | 设计目标就是手机（H5 原生页 / App 壳 / sheet 手势 / safe-area / 移动地板） | `references/mobile-interaction.md` |
| **UI 组件** | 任务是**单个元素**或组件库（按钮 / 表单 / 表格 / 浮层 / 设计令牌 / 运行时多主题） | `references/ui-components.md` |
| **液态玻璃材质**（专线，可叠加在上述任一场景上） | 任务明确涉及玻璃 / 毛玻璃 / 半透明材质 | `references/liquid-glass.md` |

**共享底线**：`references/anti-cheap.md`（任何产出都要过，无一例外）· **交付门禁**：`references/preflight.md`。

**不适用**：海报与平面印刷设计、品牌 VI / Logo 设计、后端逻辑与数据建模、图片 / 视频 AIGC 生成、PPT 演示文稿排版。

---

## 目录结构

```
WOSAI-Design-skill/
├── SKILL.md                     # 入口：判场景 → Reference 加载表 → 工作流 → 跨场景硬约束
├── README.md                    # 本文件
├── references/
│   ├── anti-cheap.md            # 硬禁令 / 数值上下限 / 反射性拒绝清单 / 五轴反同质化 / 30 秒自检
│   ├── web-craft.md             # 网页：底材 · 摄影 hero 遮罩栈 · hero 引擎选型 · 骨架 · 动效 · 图表 · 图片槽位 · 商业禁区
│   ├── software-ux.md           # 软件：三型判据 · 读型后台 · 操作型工作台 · AI 控制台 · 表单 · 快捷键 · 空状态
│   ├── mobile-interaction.md    # 移动：viewport 契约 · safe-area 数学 · 拇指区 · sheet 手势链 · 按压反馈 · 六形态 · 移动地板 M1–M6
│   ├── ui-components.md         # 组件：props 契约 · 设计令牌 · 八态与状态几何 · 浮层 · 多主题 · 可访问性 · 性能红线
│   ├── liquid-glass.md          # 材质：放置规则 · 三档实现（纯 CSS / SVG 位移 / 着色器）· 平台门槛 · 四连降级 · 决策树
│   └── preflight.md             # 门禁：Gate 0 承诺兑现 → Gate 1 跑脚本 → Gate 2 分场景自检；交付后「反馈 → 动词」
└── scripts/
    ├── check.mjs                # 零依赖 · 零网络 · 本地自检器（12 条规则）
    └── test-false-positives.mjs # 回归：覆盖全部 12 条规则的 POS/NEG 断言
```

`references/*.md` 是深度材料——**按 SKILL.md §二 的加载表取你需要的那一篇，不要全量内联**。

---

## 怎么用它

作为 Agent 技能：以 `SKILL.md` 为入口，按 §一 判场景 → 按 §二 加载对应 reference → 按 §三 工作流执行：

1. **判场景 + 读 `anti-cheap.md`**——场景模糊（尤其「工作台」这类过载词）只问一件事：用户在这里反复做的那件事是什么。
2. **断言，不发菜单**——用画面节拍表对齐方向，让分叉在结构上不同；说不出方向时做三个真变体 + squint test。
3. **定五轴坐标**——配色 / 字体 / 布局家族 / 视觉引擎 / 材质隐喻，与上次相比 ≥3/5 轴不同，坐标戳写进 CSS 首行。
4. **图片槽位先点名**——是 offer 不是绿灯，唯一授权是用户回答 yes；同意后先实测本会话图片能力。
5. **实现**——默认单个自包含 HTML，数值写确定值（hex / 圆角 / 字号 / 阈值）。
6. **交付门禁**——`preflight.md`：Gate 0 → Gate 1（跑脚本）→ Gate 2（分场景视觉自检）。

---

## 交付前自检门禁（`scripts/check.mjs`）

零依赖、零网络，扫描 HTML/CSS/JS，报告**可被机械检出的**设计缺陷。

```bash
node scripts/check.mjs <文件或目录 ...>        # 目录 = 递归扫描
node scripts/check.mjs --json <...>            # 结构化结果（含 p0/p1/p2 计数、每条 finding 的 total）
node scripts/check.mjs --strict <...>          # 让 P0 以 exit 1 阻断（CI / git hook 用）
```

**12 条规则：**

| id | 级别 | 检什么 |
|---|---|---|
| `dead-local-ref` | **P0** | 本地引用指向磁盘上不存在的文件（含样式表 → 页面无样式渲染） |
| `no-reduced-motion` | **P0** | 有连续动效（rAF/gsap/@keyframes）但没有 `prefers-reduced-motion` 降级 |
| `spectacle-not-shown` | **P0** | 声明高视觉强度（≥7）却找不到任何引擎支撑 |
| `eyebrow-overuse` | P1 | 标题上方的短标签实例数超过 `ceil(sections/3)` |
| `uppercase-tight-leading` | P1 | `text-transform:uppercase` 配 `line-height < 1.0` |
| `gradient-text` | P1 | 渐变文字（`background-clip:text` 附近确有渐变） |
| `side-stripe` | P1 | 侧边色条（`border-left/right ≥ 2px` 的强调条） |
| `overflow-x-hidden` | P1 | `html/body` 用 `overflow-x:hidden` 且页面有 `sticky`（应为 `clip`，M1） |
| `dual-sticky-top0` | P1 | 两个以上 `sticky` 都在 `top:0`（会互相重叠，M5） |
| `transition-all` | P2 | `transition: all`（含 Tailwind `transition-all`）；放过 reduced-motion 兜底 |
| `pure-bw` | P2 | 纯 `#fff`/`#000` 或颜色属性上的 `white`/`black` 关键字（`rgba()` 玻璃填充、Canvas 擦除色、theme 文件豁免） |
| `bare-1fr-track` | P2 | 内在尺寸无界的图 + 裸 `1fr` grid 轨道、且无 `img{max-width:100%}`（M2） |

**退出码**：默认恒为 0——发现项是报告里的**数据**（JSON 的 `p0` 字段），不是工具失败；别因为 exit 0 就当通过，**读报告**。需要硬门时传 `--strict`。

---

## 质量验证（`scripts/test-false-positives.mjs`）

门禁的价值不止于「跑分干净」，而在**每条规则该响的响、不该响的不响**。本仓库的检测逻辑经过两层验证：

```bash
node scripts/test-false-positives.mjs          # 全部 12 条规则的 POS/NEG 回归（断言式，全过 exit 0）
```

- **POS**：每条规则都有一个真缺陷 fixture，确认能命中。
- **NEG（防误报）**：每条都配「近似但不该报」的陷阱——如 `pure-bw` 放过 `mask: radial-gradient(…, black 45%)`（mask 走亮度语义）与 `white-space`/`whitesmoke`；`bare-1fr-track` 放过带 `width`/`srcset`、小 `data:` URI、`${模板}` 绑定的图；`dead-local-ref` 放过解码后为 `#n` 的内联 SVG 片段。
- **真实语料回归**：检测规则在液态玻璃等参考实现的真实示例页上逐条回判过，确认既不误报也能抓（阳性对照证明规则「是活的」）。

---

## 溯源

本技能是从多套公开设计/材质参考中**蒸馏**而来（非照搬）：`finesse-skill`（四场景设计规则体系与检测器思路）、`apple-liquid-glass-ui-skill`（Apple HIG 的 Web 落地与可访问性降级）、`liquid-glass-react`（SVG 位移折射滤镜）、`liKeYun-Liquid-Glass-UI`（纯 CSS 液态玻璃令牌与组件配方）、`AndroidLiquidGlass`/`skill-liquid-glass`（AGSL 着色器 / SDF 折射 / 自适应亮度 / 平台门槛）。蒸馏目标是把**带数值、能一票否决的硬规则**压进四场景 + 一条材质专线，并用 `check.mjs` 把其中可机械检出的部分兜成门禁。

第三方实现各自的 LICENSE 归其原作者；本仓库以 MIT 发布。

---

## 已知边界

- `check.mjs` 只能抓**正则可检**的缺陷；脚本末尾会输出「正则层未覆盖」清单（12 条，如「默认审美的味儿」「引擎是否真渲染出像素」「320px 下的折行溢出」）。**干净结果 ≠ 页面是好的，仍需人眼看页面。**
- 收紧为「零误报优先」的少数取舍：`pure-bw` 放过 `border: 1px solid black` 这类 shorthand 尾随色与 Tailwind `bg-white`；`bare-1fr-track` 放过模板绑定 `src="${…}"`（扫描期不可判，交人复核）。
- 海报/印刷、品牌 VI/Logo、后端与数据建模、AIGC 生成、PPT 排版不在覆盖范围内。

---

## License

MIT

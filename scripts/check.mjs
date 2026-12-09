#!/usr/bin/env node
// WOSAI-Design — 交付前本地自检器
// 零依赖、零网络。扫描 HTML/CSS/JS，报告可被机械检出的设计缺陷。
//
// 用法:
//   node check.mjs [--json] [--strict] <file|dir ...>     (dir = 递归)
//   node check.mjs --json ./index.html ./styles.css
//
// 退出码: 默认恒为 0 —— 即使存在 P0。发现项是报告里携带的**数据**（JSON 的 p0
// 字段），不是工具失败。非零退出会被执行者读成"这个工具坏了"，于是弃用工具退回
// 肉眼判断，门禁就此失效。传 --strict（CI / git hook / 想要硬门的人）才让 P0
// 以 exit 1 阻断。
//
// 组件项目范围: 目录扫描会跳过测试/声明文件，并对 reduced-motion 应用"全项目
// 只接一次"的豁免（见该规则注释）。显式传入的文件参数不受这些过滤影响。

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const strict = args.includes('--strict');
const inputs = args.filter((a) => a !== '--json' && a !== '--strict');

// `.md` 被排除: 文档里的围栏代码块会被页面规则误判（例如一段 ```css 里的
// @keyframes 触发 reduced-motion P0）。`.min.*` / `.bundle.*` / `.vendor.*` 是
// 第三方构建产物，不是作者撰写的界面，反廉价规则对它们不适用，也不能让它们卡住 CI。
const SCAN_EXTS = new Set(['.html', '.htm', '.css', '.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.vue']);
const isVendorBuild = (name) => /\.(?:min|bundle|vendor)\.(?:js|css)$/i.test(name);
const isTestOrDeclaration = (name) =>
  /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(name) ||
  /\.d\.ts$/i.test(name) ||
  /(?:^|[.-])setup\.[cm]?[jt]sx?$/.test(name);
const SKIP_DIRS = new Set([
  'node_modules', '.git', '.wosai', '.finesse', '.claude', '.codex', '.agents',
  'dist', 'build', 'out', 'coverage', 'vendor', '.next', '.nuxt',
]);
const MAX_FILES = 2000; // 防止误扫整块磁盘

function expandInputs(list) {
  const out = [];
  for (const input of list) {
    let st;
    try {
      st = statSync(input);
    } catch {
      out.push(input); // 交给后面的读取错误分支报告
      continue;
    }
    if (!st.isDirectory()) {
      out.push(input);
      continue;
    }
    const stack = [input];
    while (stack.length && out.length < MAX_FILES) {
      const dir = stack.pop();
      let entries;
      try {
        entries = readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      // 确定性顺序: 文件先于目录，各自按名排序。
      entries.sort((a, b) => {
        if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? 1 : -1;
        return a.name.localeCompare(b.name);
      });
      for (const e of entries) {
        if (out.length >= MAX_FILES) break;
        const full = join(dir, e.name);
        if (e.isDirectory()) {
          if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) stack.push(full);
        } else if (
          e.isFile() &&
          SCAN_EXTS.has(extname(e.name).toLowerCase()) &&
          !isVendorBuild(e.name) &&
          !isTestOrDeclaration(e.name)
        ) {
          out.push(full);
        }
      }
    }
  }
  return out;
}

const files = expandInputs(inputs);

// 正则层**看不见**的东西。一次干净的结果意味着"没有可被正则检出的廉价感"，
// 而不是"这个页面是好的"。以下判断需要人眼或真实渲染，随每份报告输出，
// 免得绿色结果被读成免检许可。
const NOT_COVERED = [
  '默认审美（那种"味儿"，不只是 token 名——米色+黄铜的手作风、AI 紫光辉）',
  '用 div 拼的假截图 / 假仪表盘',
  '同构卡片墙（图标 + 标题 + 正文 × N）',
  '明明暗示图片的 brief（餐饮 / 酒店 / 服饰 / 旅行）却零图片',
  '玻璃拟态 / AI 紫光被当装饰滥用，而非承载层级',
  '布局家族重复，以及"灵魂"是否真的与众不同',
  '视觉引擎是否真渲染出像素（需要浏览器实跑，grep 看不见）',
  '320px 下可点文字折成两行、长单词溢出（需要真实渲染，不是 grep）',
  'JavaScript 里拼出的 HTML 片段：URL 相对消费文档解析，请在浏览器里验',
  '根相对路径（`/img/x.png`）——dead-ref 只解析文件相对路径，坏的 `/…` 链接需要真实服务根',
  '玻璃材质在真实内容背景下的对比度（需在多种内容状态上实测）',
  '文案里的 AI 腔（em-dash 排比、没来源的精确数字、硬套的 01·02·03、残留 lorem / Jane Doe）',
];

if (files.length === 0) {
  const note = 'usage: node check.mjs [--json] [--strict] <file|dir ...>  (dir = 递归)';
  if (asJson) console.log(JSON.stringify({ p0: 0, p1: 0, p2: 0, files: [], notCovered: NOT_COVERED, note }, null, 2));
  else console.log(note);
  process.exit(0);
}

// ---- 辅助 ------------------------------------------------------------------

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === '\n') line++;
  return line;
}

function matches(text, re) {
  const out = [];
  const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  let m;
  while ((m = r.exec(text)) !== null) {
    out.push({ line: lineOf(text, m.index), text: m[0].slice(0, 80).replace(/\s+/g, ' ').trim() });
    if (m.index === r.lastIndex) r.lastIndex++; // 零宽匹配保护
  }
  return out;
}

// 去掉注释正文（HTML / CSS 块 / JS 行），让文案类规则不会命中注释里的笔记。
// 用等长空白替换以保持行号稳定。
function stripComments(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + m.slice(p1.length).replace(/./g, ' '));
}

// 最内层 `{ ... }` 块 —— 即 CSS 声明块，不是 @media 外壳。
// 有几条规则说的是"两个声明在同一个块内共现"，扁平正则表达不了。
function ruleBlocks(text) {
  const out = [];
  const re = /\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(text)) !== null) out.push({ index: m.index, body: m[1] });
  return out;
}

// ---- 规则 1: dead-local-ref (P0) -------------------------------------------
// 截断构建唯一的机械信号。本地引用指向磁盘上不存在的文件，页面就会缺样式、
// 缺图、缺脚本 —— 而执行者在浏览器打开前往往看不出来。
const SKIP_REF = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

function deadLocalRefCheck(text, file) {
  // JS/TS 模板片段里的 URL 相对其消费文档解析，不是相对本脚本目录。
  if (/\.(?:[cm]?[jt]sx?|vue)$/i.test(file)) return null;
  const base = dirname(resolve(file));
  const hits = [];
  const seen = new Set();
  const re = /(?:\b(?:href|src|poster)\s*=\s*["']([^"']+)["'])|(?:\burl\(\s*["']?([^"')]+)["']?\s*\))/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = (m[1] ?? m[2] ?? '').trim();
    if (!raw) continue;
    // 先解码再判断。颗粒噪点层常是内联
    // `url("data:image/svg+xml,…filter='url(%23n)'…")` —— 外层作为 data: URI
    // 被跳过，但正则也会命中内层的 `url(%23n)`，而 `%23n` 就是 `#n`，
    // 是 SVG 片段不是文件。用原始形态判断会漏掉这一点。
    let ref = raw;
    try {
      ref = decodeURIComponent(raw);
    } catch {
      /* 畸形转义 —— 按原始形态继续 */
    }
    if (SKIP_REF.test(ref)) continue;
    if (ref.startsWith('/')) continue; // 根相对 —— 见 NOT_COVERED
    if (/[{}$<>]/.test(ref)) continue; // {{tpl}} / ${expr} / <placeholder>
    const path = ref.split(/[?#]/)[0];
    if (!path) continue;
    if (existsSync(resolve(base, path))) continue;
    if (seen.has(path)) continue;
    seen.add(path);
    hits.push({ line: lineOf(text, m.index), text: path });
  }
  if (!hits.length) return null;
  const css = hits.some((h) => /\.css($|[?#])/i.test(h.text));
  return {
    id: 'dead-local-ref',
    severity: 'P0',
    label:
      `${hits.length} 处本地文件引用在磁盘上不存在` +
      (css ? ' —— 其中包含样式表，页面将无样式渲染' : '') +
      ': ' + hits.slice(0, 4).map((h) => h.text).join(', '),
    fix: '交付前补齐缺失文件，或修正路径',
    total: hits.length,
    hits: hits.slice(0, 8),
  };
}

// ---- 规则 2: no-reduced-motion (P0) ----------------------------------------
// 只有连续/滚动驱动的动效才构成 P0 —— rAF 循环、gsap/ScrollTrigger、
// @keyframes（常常无限运行）。裸的 hover `transition:` 或一次性 `animation:`
// **不**需要该媒体查询，因此绝不能触发假 P0。
//
// `projectHasFallback` 在整个扫描集上只算一次: 在组件项目里，该偏好在 shell
// 层接一次（全局 CSS @media、ConfigProvider `motion:false`、useReducedMotion
// hook），不会在每个组件里重复。逐文件 grep 曾在这类项目上报出 41 个假 P0，
// 直接让门禁失去意义。单文件扫描仍按自身判定，所以独立落地页无法借此藏身。
function reducedMotionCheck(text, projectHasFallback = false) {
  const hasContinuousMotion =
    /requestAnimationFrame|gsap|ScrollTrigger|@keyframes|animation-timeline\s*:/.test(text);
  const hasFallback = /prefers-reduced-motion/.test(text) || projectHasFallback;
  if (hasContinuousMotion && !hasFallback) {
    return {
      id: 'no-reduced-motion',
      severity: 'P0',
      label: '存在连续动效（rAF/gsap/@keyframes）但没有 prefers-reduced-motion 降级',
      fix: '补 @media (prefers-reduced-motion: reduce)，把动效冻在终态而非删掉内容',
      hits: [{ line: 0, text: '缺少 @media (prefers-reduced-motion)' }],
    };
  }
  return null;
}

// ---- 规则 3: spectacle-not-shown (P0) --------------------------------------
// 声明了高视觉强度，却没有真引擎支撑。这是"承诺兑现"门禁里唯一可机械化的一项:
// 强度值是写给用户看的承诺，没有引擎就是空头承诺。
function spectacleCheck(text) {
  const claim = text.match(/(?:SPECTACLE|VISUAL[-_ ]?INTENSITY|视觉强度)\s*[=:：]\s*(\d{1,2})/i);
  if (!claim) return null;
  const value = parseInt(claim[1], 10);
  const line = lineOf(text, claim.index);
  const enginePatterns = [
    /\bthree(?:\.min)?\.js\b|\bTHREE\b|from\s+['"]three['"]/,
    /\bgetContext\(\s*['"](?:webgl2?|2d)['"]/,
    /\bgsap\b|ScrollTrigger/,
    /requestAnimationFrame/,
    /\bnew\s+OffscreenCanvas\b/,
    /animation-timeline\s*:/i,
  ];
  const hasEngine = enginePatterns.some((re) => re.test(text));
  if (value >= 7 && !hasEngine) {
    return {
      id: 'spectacle-not-shown',
      severity: 'P0',
      label: `声明视觉强度 ${value}，但找不到任何引擎（three/canvas/gsap/rAF/CSS-timeline）`,
      fix: '要么真加引擎，要么把声明降到 4 以下',
      hits: [{ line, text: `声明值 = ${value}` }],
    };
  }
  return null;
}

// ---- 规则 4: eyebrow-overuse (P1) ------------------------------------------
// eyebrow 密度: 数**标记里的实例**，不是数 CSS 里的大写规则。
//
// eyebrow 是一个"实例": 紧贴在标题上方的短标签元素。旧启发式数的是 CSS 规则
// （letter-spacing × uppercase），在任何元数据丰富的页面上都严重误报 —— 规格
// 标签、表盘刻度、导航胶囊、数据说明、表头全都带大写+字距，但它们都不是
// eyebrow。一个腕表或硬件页会满屏报红，而一个把六个 section 共用同一个
// `.eyebrow` 类的页面却顺利通过。误报代价很高: 它会训练你忽略这项检查。
//
// 所以: 找到每个 <h1>/<h2>，看它前面的标记，若那里坐着一个短标签元素就计一个。
// 不在标题上方的带字距标签是元数据（或本身就是该节标题）—— 不是 eyebrow。
function eyebrowCheck(text) {
  const sections = (text.match(/<section\b/gi) || []).length || 1;
  const cap = Math.ceil(sections / 3);

  const headings = [...text.matchAll(/<h[12]\b/gi)].map((m) => m.index);
  let count = 0;
  for (const at of headings) {
    // 标题前约 240 字符的标记，注释已剥离
    const before = text.slice(Math.max(0, at - 240), at).replace(/<!--[\s\S]*?-->/g, '');
    // ……且以一个短的、自包含的标签元素结尾（内文 ≤ 40 字符）
    const label = /<(div|span|p|small)\b[^>]*>(?:(?!<\/?(?:div|span|p|small|h[12])\b)[\s\S]){1,40}<\/\1>\s*$/i;
    if (label.test(before.trimEnd())) count++;
  }

  if (count > cap && count >= 3) {
    return {
      id: 'eyebrow-overuse',
      severity: 'P1',
      label: `${sections} 个 section 中有 ${count} 个带 eyebrow（上限 ${cap} = ceil(sections/3)）`,
      fix: '删掉多余的 eyebrow，让标题自己承担层级',
      hits: [{ line: 0, text: `${count} 处"标题上方的短标签"实例` }],
    };
  }
  return null;
}

// ---- 规则 5: uppercase-tight-leading (P1) ----------------------------------
// 全大写 + line-height < 1.0: 一旦换行，大写字符的上下沿会撞在一起。
// 桌面单行看着很酷，320px 手机上折行就糊成一坨。
function uppercaseTightLeadingCheck(text) {
  const out = [];
  for (const b of ruleBlocks(text)) {
    if (!/text-transform\s*:\s*uppercase/i.test(b.body)) continue;
    const lh = b.body.match(/line-height\s*:\s*(0?\.\d+|\d(?:\.\d+)?)\s*(?:;|$)/i);
    if (lh && parseFloat(lh[1]) < 1) {
      out.push({ line: lineOf(text, b.index), text: `uppercase + line-height:${lh[1]}` });
    }
  }
  if (!out.length) return null;
  return {
    id: 'uppercase-tight-leading',
    severity: 'P1',
    label: 'text-transform:uppercase 配 line-height < 1.0（换行时大写字符会相撞）',
    fix: '全大写 display 的 line-height 下限设为 1.0，推荐 1.02–1.08',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// ---- 规则 6–12：跨场景硬禁令的机械层 ---------------------------------------
// `SKILL.md §四` 把这些列为"不可协商、是地板不是建议"。地板就该被门禁机械兜住，
// 而不是只写在文档里靠自觉。以下每条都对应 §四 的一条硬约束，误报代价已被刻意压低。

// theme 定义文件（…theme/、…palette.ts、tokens.js…）是"颜色按契约被声明"的地方，
// 在那里报纯白/密集字面量是在报令牌系统本身，不是在报即兴。仅对 .js/.ts 生效。
const THEME_SEGMENT =
  /(?:^|[/\\])[^/\\]*(?:theme|palette|token|color|brand)[^/\\]*(?:$|[/\\])/i;
const isThemeSourceFile = (file) => THEME_SEGMENT.test(file) && /\.[cm]?[jt]sx?$/i.test(file);

// 规则 6: gradient-text (P1)。AI 生成页最典型的签名。只在 background-clip:text
// 附近（±240 字符窗口）确有渐变时才算——普通 background 渐变是合法的分层遮罩。
function gradientTextCheck(clean) {
  const out = [];
  const re = /-webkit-background-clip\s*:\s*text|background-clip\s*:\s*text/gi;
  let m;
  while ((m = re.exec(clean)) !== null) {
    const win = clean.slice(Math.max(0, m.index - 240), m.index + 240);
    if (/(linear|radial|conic)-gradient/i.test(win)) {
      out.push({ line: lineOf(clean, m.index), text: m[0] });
    }
  }
  if (!out.length) return null;
  return {
    id: 'gradient-text',
    severity: 'P1',
    label: '渐变文字（background-clip:text + 渐变）',
    fix: '用纯色 display，靠字重与字号建立层级（anti-cheap §一）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// 规则 7: side-stripe (P1)。Bootstrap 时代的卡片遗物。只算 border-left/right ≥2px
// 且非透明的强调条；1px 发丝分隔线不算。
function sideStripeCheck(clean) {
  const out = matches(clean, /border-(left|right)\s*:\s*(?:[2-9]|\d{2,})px[^;]*/gi).filter(
    (h) => !/transparent/i.test(h.text)
  );
  if (!out.length) return null;
  return {
    id: 'side-stripe',
    severity: 'P1',
    label: '侧边色条（border-left/right > 1px 作强调）',
    fix: '改用底色微差、间距或整卡描边（anti-cheap §一）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// 规则 8: overflow-x-hidden (P1, M1)。hidden 让元素变成滚动容器，斩断所有后代
// 的 position:sticky——症状像"sticky 写错了"，极难排查。仅在页面确有 sticky 时才报，
// 否则会在约 3/4 的页面上误报。fixed 不受 overflow 影响，故不以 fixed 作门。
function overflowXHiddenCheck(clean) {
  if (!/position\s*:\s*sticky/i.test(clean)) return null;
  const out = [];
  for (const b of ruleBlocks(clean)) {
    if (!/overflow(-x)?\s*:\s*hidden/i.test(b.body)) continue;
    const sel = clean.slice(Math.max(0, b.index - 120), b.index);
    if (/(^|[\s,}>])(html|body)\s*(,[^{]*)?$/i.test(sel)) {
      out.push({ line: lineOf(clean, b.index), text: 'html/body overflow-x:hidden + 页面有 sticky' });
    }
  }
  if (!out.length) return null;
  return {
    id: 'overflow-x-hidden',
    severity: 'P1',
    label: 'html/body 用 overflow-x:hidden，但页面有 position:sticky（hidden 会杀死 sticky）',
    fix: '改用 overflow-x: clip——同样裁剪溢出不破坏 sticky（mobile-interaction M1）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// 规则 9: dual-sticky-top0 (P1, M5)。两个 top:0 的 sticky 占同一条带，深在 DOM 里的
// 那个会盖住导航，文字糊成一团。要 2 个以上才算。
function dualStickyCheck(clean) {
  const out = [];
  for (const b of ruleBlocks(clean)) {
    if (!/position\s*:\s*sticky/i.test(b.body)) continue;
    if (/(?:^|[;\s])top\s*:\s*0(?:px|rem|em|%)?\s*(?:;|$)/i.test(b.body)) {
      out.push({ line: lineOf(clean, b.index), text: 'sticky + top:0' });
    }
  }
  if (out.length < 2) return null;
  return {
    id: 'dual-sticky-top0',
    severity: 'P1',
    label: `${out.length} 个 sticky 元素都在 top:0（会互相重叠）`,
    fix: '除导航外，每个都偏移到前一个的高度（mobile-interaction M5）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// 规则 10: transition-all (P2)。会连带过渡布局属性，触发重排与抖动。含 Tailwind 的
// transition-all 类。**放过 reduced-motion 兜底**里 `transition: all .001ms !important` 这种
// 刻意禁用动效的写法（带 !important 且时长≈0），那不是 slop 是修复。
function transitionAllCheck(clean) {
  const out = matches(clean, /transition\s*:\s*all\b(?![^;]*!important)[^;]*|\btransition-all\b/gi);
  if (!out.length) return null;
  return {
    id: 'transition-all',
    severity: 'P2',
    label: 'transition: all（会连带过渡布局属性，触发重排）',
    fix: '点名属性：transform / opacity / color（anti-cheap §一）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// 规则 11: pure-bw (P2)。纯 #fff / #000，或 CSS 命名色 white / black 用作界面色——
// 刺眼、显廉价、失去色温。
// 不误伤：rgba(255,255,255,…) 是玻璃的合法填充；Canvas 的 fillStyle/strokeStyle/shadowColor
// 擦除色是像素绘制；theme 定义文件按契约声明颜色，整文件豁免。
// white/black 只在"颜色属性的值起点"匹配 —— 属性名必须在 COLOR_PROPS 白名单里
// （含 --自定义属性），且关键字紧跟 `:`。这样精准抓到 `color: white` / `background: black` /
// `--paper: white`，同时把 mask:radial-gradient(…, black 45%, …)、
// -webkit-mask-image:linear-gradient(black, white)、var(--accent, black)、
// linear-gradient(white, #eee)、white-space、whitesmoke、ghostwhite、url(white.png)、
// `class="bg-black"`、`data-theme="white"`、`'white'` 字符串、注释里的 white 全部排除。
// 已知会漏（可接受）：shorthand 尾随色（`border: 1px solid black`）、列表/函数里的裸色（`rgba(x)… , black`）
// —— 用严格换 0 误报。
const COLOR_PROPS = new Set([
  'color', 'background', 'background-color',
  'border', 'border-color', 'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'outline', 'outline-color', 'fill', 'stroke',
  'box-shadow', 'text-shadow', 'caret-color', 'accent-color', 'column-rule-color',
  'text-emphasis-color', 'text-decoration-color',
  '-webkit-text-fill-color', '-webkit-text-stroke-color', 'text-fill-color',
]);
function isColorPropName(p) {
  if (!p) return false;
  const q = p.toLowerCase();
  return COLOR_PROPS.has(q) || q.startsWith('--');
}
function pureBwCheck(clean, file) {
  if (isThemeSourceFile(file)) return null;
  const scan = clean.replace(
    /\b(?:fillStyle|strokeStyle|shadowColor)\s*=\s*["'`]?#(?:fff(?:fff)?|000(?:000)?)\b[^;"'`]*/gi,
    (m) => m.replace(/[^\n]/g, ' ')
  );
  const out = matches(scan, /#fff(?:fff)?\b|#000(?:000)?\b/gi);
  // white/black 关键字 —— 锚定颜色属性
  const kwRe = /:\s*(?:white|black)(?![\w.-])/gi;
  let m;
  while ((m = kwRe.exec(scan)) !== null) {
    const before = scan.slice(Math.max(0, m.index - 80), m.index);
    const prop = (before.match(/([a-zA-Z][-\w]*|--[\w-]+)\s*$/i) || [])[1] || '';
    if (!isColorPropName(prop)) {
      if (m.index === kwRe.lastIndex) kwRe.lastIndex++;
      continue;
    }
    out.push({ line: lineOf(scan, m.index), text: (prop + m[0]).slice(0, 80) });
    if (m.index === kwRe.lastIndex) kwRe.lastIndex++;
  }
  if (!out.length) return null;
  return {
    id: 'pure-bw',
    severity: 'P2',
    label: '纯 #fff / #000（或颜色属性上的 white / black 关键字）作为界面色（刺眼、显廉价、失去色温）',
    fix: '白用 #fbfbfd/#f7f8fa，黑用 #1b1f27/#12151c，带一点色相偏移（anti-cheap §一）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// 规则 12: bare-1fr-track (P2, M2)。裸 1fr = minmax(auto,1fr)，auto 把轨道下限钉在
// 内容的 max-content——只有 intrinsic 宽度**有界之外**的图才真会撑破轨道。
// 因此触发门槛收紧为：页面存在"无界内在宽度"的替换元素，才继续数裸 1fr 轨道。
// "有界"信号（任一即视为安全、不触发）：img/video 带 width 属性、带 srcset（响应式已约束）、
// 或 src 是 data: URI（自绘小图 / 占位，intrinsic 就是内部那张小图）。
// 再叠加"无 img{max-width:100%} 兜底"。这样 8 个只有小头像/CSS mock 的仪表盘不再误报，
// 而 offscreen 那种远程大尺寸照片（无 width 属性、src 非 data:）仍被抓到。
// background-image 不撑破尺寸，故不作门。
function bareFrTrackCheck(clean) {
  if (!/<img\b|<picture\b|<video\b/i.test(clean)) return null;
  // 全局/选择器级的 img max-width:100% 兜底 → 安全
  if (/(?:^|[\s,}])(?:img|picture|video)[^{]*\{[^}]*max-width\s*:\s*100%/i.test(clean)) return null;
  // 是否存在"内在宽度无界"的 img/video（有具体外部 src、且无 width 属性、无 srcset）
  const hasUnbounded = [...clean.matchAll(/<(?:img|video)\b((?:\s+[\w-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)/gi)]
    .some((m) => {
      const attrs = m[1] || '';
      if (/\bwidth\s*=/i.test(attrs) || /\bsrcset\s*=/i.test(attrs)) return false; // 已约束内在/显示尺寸
      const src = (attrs.match(/\bsrc\s*=\s*["']?([^\s"'>]+)/i) || [])[1] || '';
      if (!src) return false;                 // 无 src 的占位 img：零 intrinsic，撑不破
      if (/^data:/i.test(src)) return false;   // 自绘小图 / 占位
      if (/[${<]/.test(src)) return false;     // 模板绑定 ${img}/{{x}}/<%= %>：扫描期不可判，交由人复核
      return true;                             // 具体外部源（http/https//、相对路径）且无尺寸 → M2 真风险
    });
  if (!hasUnbounded) return null;
  const out = matches(clean, /grid-template-(?:columns|rows)\s*:\s*[^;}]+/gi).filter((h) => {
    const stripped = h.text.replace(/minmax\s*\([^)]*\)/gi, 'MM'); // 显式下限都安全
    return /(?:^|[\s(,:])1fr\b/.test(stripped);
  });
  if (!out.length) return null;
  return {
    id: 'bare-1fr-track',
    severity: 'P2',
    label: '页面有内在尺寸无界的图片 + grid 用了裸 1fr 轨道（大尺寸图会撑破容器）',
    fix: '确认该轨道里确有图片，改成 minmax(0,1fr) 或给 img 加 max-width:100%（mobile-interaction M2）',
    hits: out.slice(0, 8),
    total: out.length,
  };
}

// ---- 执行 ------------------------------------------------------------------

const results = [];
let readErrors = 0;
const texts = new Map();

for (const f of files) {
  let text;
  try {
    text = readFileSync(f, 'utf8');
  } catch {
    results.push({ file: f, findings: [{ id: 'unreadable', severity: 'P0', label: '文件无法读取', hits: [] }] });
    readErrors++;
    continue;
  }
  texts.set(f, text);
}

// reduced-motion 的项目级豁免: 在整个扫描集上算一次。
const projectHasFallback = [...texts.values()].some((t) => /prefers-reduced-motion/.test(t));
const isProjectScan = files.length > 1;

for (const f of files) {
  const text = texts.get(f);
  if (text === undefined) continue;
  const clean = stripComments(text);
  const findings = [];

  const push = (r) => { if (r) findings.push(r); };

  push(deadLocalRefCheck(clean, f));
  push(reducedMotionCheck(clean, isProjectScan ? projectHasFallback : false));
  push(spectacleCheck(text)); // 强度声明常写在注释里，用原文
  push(eyebrowCheck(clean));
  push(uppercaseTightLeadingCheck(clean));
  push(gradientTextCheck(clean));
  push(sideStripeCheck(clean));
  push(overflowXHiddenCheck(clean));
  push(dualStickyCheck(clean));
  push(transitionAllCheck(clean));
  push(pureBwCheck(clean, f));
  push(bareFrTrackCheck(clean));

  if (findings.length) results.push({ file: f, findings });
}

const allFindings = results.flatMap((r) => r.findings);
const p0 = allFindings.filter((x) => x.severity === 'P0').length;
const p1 = allFindings.filter((x) => x.severity === 'P1').length;
const p2 = allFindings.filter((x) => x.severity === 'P2').length;

if (asJson) {
  console.log(
    JSON.stringify(
      {
        p0,
        p1,
        p2,
        scanned: files.length,
        files: results.map((r) => ({
          file: r.file,
          findings: r.findings.map((x) => ({
            id: x.id,
            severity: x.severity,
            label: x.label,
            fix: x.fix,
            // total = 全部命中数（hits 只截前 8 条）；没带 total 的规则用 hits.length 兜底，
            // 让 --json 消费方能区分"截断显示"与"真实数量"。
            total: x.total ?? x.hits.length,
            hits: x.hits,
          })),
        })),
        notCovered: NOT_COVERED,
      },
      null,
      2
    )
  );
} else {
  console.log(`WOSAI-Design 自检 · 扫描 ${files.length} 个文件 · P0 ${p0} · P1 ${p1} · P2 ${p2}`);
  if (!results.length) {
    console.log('未发现可机械检出的问题。');
  }
  for (const r of results) {
    console.log(`\n${r.file}`);
    for (const x of r.findings) {
      console.log(`  [${x.severity}] ${x.id} — ${x.label}`);
      if (x.fix) console.log(`         修法: ${x.fix}`);
      for (const h of (x.hits || []).slice(0, 4)) {
        console.log(`         ${h.line ? 'L' + h.line + ': ' : ''}${h.text}`);
      }
    }
  }
  console.log('\n正则层未覆盖（需人眼或真实渲染）:');
  for (const n of NOT_COVERED) console.log(`  · ${n}`);
  console.log('\n干净的结果只说明"没有可被正则检出的廉价感"，不代表页面是好的。去看页面。');
}

if (strict && p0 > 0) process.exit(1);
process.exit(0);

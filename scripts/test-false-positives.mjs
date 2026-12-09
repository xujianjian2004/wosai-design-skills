#!/usr/bin/env node
// pure-bw 防误报回归测试 —— 零依赖，自包含。
// 用真实的 check.mjs 跑两段内联 fixture：
//   NEG：所有"看起来像 white/black 但不是界面色"的写法，pure-bw 必须 =0（防误报护栏）；
//   POS：真正的纯白/纯黑（hex + 值位置关键字），pure-bw 必须命中。
// 退出码：全过 exit 0，任一失败 exit 1（供 CI / git hook）。

import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHECK = join(HERE, 'check.mjs');

// 只含会误伤 white/black 字面的写法，以及**故意不作为颜色**的 mask/gradient 停靠点；
// 不含 <img>/transition:all 等其它规则触发点，以便把断言聚焦在 pure-bw 上。
const NEG = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><style>
  .a { white-space: nowrap; -webkit-backdrop-filter: blur(10px); }
  .b { background: whitesmoke; color: ghostwhite; }
  .c::after { content: "white"; }
  /* 注释里的 white / black 不该算，且注释已被脚本剥离 */
  .d { background: url(white-bg.png); border: 1px solid rgba(0,0,0,.1); }
  /* mask 用亮度/alpha 语义，black/white 是刻意的透明端，不是界面色 —— 这是曾误报的真实案例 */
  .e { mask: radial-gradient(circle 200px at 10px 20px, black 45%, rgba(0,0,0,.7) 68%);
       -webkit-mask-image: linear-gradient(black, white); }
  /* 渐变列表里 / var 回退里的裸色：为 0 误报，有意不抓 */
  .f { background: linear-gradient(white, #f4f1ec); }
  .g { border-color: var(--accent, black); }
</style></head><body>
  <div data-theme="white" class="bg-black text-white">x</div>
  <script>var mode='white'; if(location.hash==='black'){document.title='white';}</script>
</body></html>`;

// 真正该抓的：颜色属性值起点 = white/black，或 hex。共 5 处。
const POS = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><style>
  :root { --paper: white; }
  .a { color: white; }
  .b { background: black; }
  .e { background: #fff; }
  .f { color: #000000; }
</style></head><body>y</body></html>`;

function pureBwTotal(label, src) {
  const path = join(tmpdir(), `wosai-purebw-${label}.html`);
  writeFileSync(path, src, 'utf8');
  try {
    const o = JSON.parse(execFileSync('node', [CHECK, '--json', path]).toString('utf8'));
    const f = o.files.flatMap((x) => x.findings).find((x) => x.id === 'pure-bw');
    return { total: f ? f.total : 0, hits: f ? f.hits : [] };
  } finally {
    rmSync(path, { force: true });
  }
}

let fail = 0;

const neg = pureBwTotal('neg', NEG);
if (neg.total === 0) {
  console.log('PASS  防误报：white-space / -webkit- / whitesmoke / ghostwhite / url(white-bg.png) / content:"white" / class="bg-black" / JS 字符串 —— pure-bw = 0');
} else {
  console.log(`FAIL  防误报被击穿：pure-bw 误报了 ${neg.total} 处 ->`, neg.hits.map((h) => `L${h.line}:${h.text}`).join(' | '));
  fail++;
}

// POS 预期：颜色属性值起点 3（--paper/white · color:white · background:black）+ hex 2 = 5
const pos = pureBwTotal('pos', POS);
if (pos.total === 5) {
  console.log(`PASS  捕获生效：pure-bw 命中 ${pos.total} 处（预期 5 —— 3 关键字 + 2 hex）`);
} else if (pos.total >= 4) {
  console.log(`WARN  捕获略偏：${pos.total}（预期 5）`);
} else {
  console.log(`FAIL  漏报：pure-bw 只报了 ${pos.total} 处（应 5），hits ->`, pos.hits.map((h) => h.text).join(' | '));
  fail++;
}

// ---- bare-1fr-track：只有"内在尺寸无界的图 + 裸 1fr 轨道"才算真 M2 风险 ----
function frTotal(label, src) {
  const path = join(tmpdir(), `wosai-fr-${label}.html`);
  writeFileSync(path, src, 'utf8');
  try {
    const o = JSON.parse(execFileSync('node', [CHECK, '--json', path]).toString('utf8'));
    const f = o.files.flatMap((x) => x.findings).find((x) => x.id === 'bare-1fr-track');
    return f ? f.total : 0;
  } finally {
    rmSync(path, { force: true });
  }
}

const frCases = [
  ['远程无界图 + 裸 1fr（应命中）', '<!doctype html><style>.g{display:grid;grid-template-columns:1fr 1fr}</style><div class="g"><img src="https://cdn/x/large.jpg" alt="p"></div>', (t) => t > 0],
  ['img 带 width 属性（应放过）', '<!doctype html><style>.g{display:grid;grid-template-columns:1fr 1fr}</style><div class="g"><img src="https://cdn/x/a.jpg" width="40" height="40" alt="a"></div>', (t) => t === 0],
  ['小 data-URI 头像（应放过）', '<!doctype html><style>.g{display:grid;grid-template-columns:repeat(4,1fr)}</style><div class="g"><img class="avatar" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2780%27/%3E" alt=""></div>', (t) => t === 0],
  ['无 src 占位 + 模板绑定 src（应放过，扫描期不可判）', '<!doctype html><style>.g{display:grid;grid-template-columns:1fr 1fr}</style><div class="g"><img alt="占位"><img src="${img}" alt="t"></div>', (t) => t === 0],
  ['轨道已是 minmax(0,1fr)（应放过）', '<!doctype html><style>.g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}</style><div class="g"><img src="https://cdn/x/big.jpg" alt=""></div>', (t) => t === 0],
];
for (const [name, src, ok] of frCases) {
  const t = frTotal(name, src);
  console.log((ok(t) ? 'PASS  ' : 'FAIL  ') + 'bare-1fr: ' + name + ' -> 命中=' + t);
  if (!ok(t)) fail++;
}

// ---- transition-all：普通 all 命中；reduced-motion 兜底的 `transition: all ~0 !important` 放过 ----
function tallTotal(label, src) {
  const path = join(tmpdir(), `wosai-tall-${label}.html`);
  writeFileSync(path, src, 'utf8');
  try {
    const o = JSON.parse(execFileSync('node', [CHECK, '--json', path]).toString('utf8'));
    const f = o.files.flatMap((x) => x.findings).find((x) => x.id === 'transition-all');
    return f ? f.total : 0;
  } finally {
    rmSync(path, { force: true });
  }
}
const tallCases = [
  ['.btn{transition: all .3s ease}（应命中）', '<!doctype html><style>.btn{transition: all .3s ease}</style>', (t) => t > 0],
  ['reduced-motion 兜底 transition:all .001ms !important（应放过）', '<!doctype html><style>@media (prefers-reduced-motion: reduce){*{transition: all .001ms !important}}</style>', (t) => t === 0],
];
for (const [name, src, ok] of tallCases) {
  const t = tallTotal(name, src);
  console.log((ok(t) ? 'PASS  ' : 'FAIL  ') + 'transition-all: ' + name + ' -> 命中=' + t);
  if (!ok(t)) fail++;
}

// ---- 其余 9 条 P0/P1 规则的 POS/NEG 矩阵：每条 1 个真命中 + 若干"近似但不该报"陷阱 ----
// 用一个通用扫描器：把 case 写进独立子目录（dead-local-ref 需相对磁盘判断），跑 check.mjs，看目标规则是否出现。
const BASE = join(tmpdir(), 'wosai-rule-tests');
if (existsSync(BASE)) rmSync(BASE, { recursive: true, force: true });
mkdirSync(BASE, { recursive: true });
let seq = 0;
function ruleFired(rule, html, companions = {}) {
  const d = join(BASE, 'c' + seq++);
  mkdirSync(d, { recursive: true });
  for (const [name, content] of Object.entries(companions)) writeFileSync(join(d, name), content);
  const file = join(d, 'page.html');
  writeFileSync(file, html, 'utf8');
  const o = JSON.parse(execFileSync('node', [CHECK, '--json', file]).toString('utf8'));
  rmSync(d, { recursive: true, force: true });
  return o.files.flatMap((x) => x.findings).some((x) => x.id === rule);
}
const MATRIX = [
  ['dead-local-ref', [
    [true, '<img src="./gone.png">'],
    [false, '<img src="./here.png">', { 'here.png': 'x' }],
    [false, '<script src="https://cdn/x.js"></script><a href="#top">t</a>'],
    [false, `<style>.g{background-image:url("data:image/svg+xml,%3Csvg%3E%3Crect filter=%27url(%23n)%27/%3E%3C/svg%3E")}</style>`],
  ]],
  ['no-reduced-motion', [
    [true, '<style>@keyframes a{to{opacity:1}}</style>'],
    [false, '<style>@keyframes a{to{opacity:1}}@media (prefers-reduced-motion: reduce){*{transition-duration:.01ms}}</style>'],
    [false, '<style>.b{transition: transform .2s}</style>'],
  ]],
  ['spectacle-not-shown', [
    [true, '/* SPECTACLE: 9 */ <div>x</div>'],
    [false, '/* SPECTACLE: 9 */ <script>requestAnimationFrame(function f(){requestAnimationFrame(f)})</script>'],
    [false, '/* SPECTACLE: 4 */ <div>x</div>'],
  ]],
  ['eyebrow-overuse', [
    [true, '<section><span>EY</span><h2>A</h2></section><section><span>EY</span><h2>B</h2></section><section><span>EY</span><h2>C</h2></section>'],
    [false, '<section><span>EY</span><h2>A</h2></section><section><span>EY</span><h2>B</h2></section><section><h2>C</h2></section><section><h2>D</h2></section><section><h2>E</h2></section><section><h2>F</h2></section>'],
    [false, '<style>.m{text-transform:uppercase;letter-spacing:.2em}</style><section><h2>A</h2></section><section><h2>B</h2></section><section><h2>C</h2></section>'],
  ]],
  ['uppercase-tight-leading', [
    [true, '<style>.h{text-transform:uppercase;line-height:.85}</style>'],
    [false, '<style>.h{text-transform:uppercase;line-height:1.05}</style>'],
    [false, '<style>.h{line-height:.85}</style>'],
  ]],
  ['gradient-text', [
    [true, '<style>.t{background:linear-gradient(90deg,#f0f,#0ff);-webkit-background-clip:text;background-clip:text;color:transparent}</style>'],
    [false, '<style>.t{background:linear-gradient(90deg,#f0f,#0ff)}</style>'],
    [false, '<style>.t{background:#333;background-clip:text}</style>'],
  ]],
  ['side-stripe', [
    [true, '<style>.c{border-left:4px solid #c00}</style>'],
    [false, '<style>.c{border-left:1px solid #ccc}</style>'],
    [false, '<style>.c{border-left:4px solid transparent}</style>'],
    [false, '<style>.c{border-top:4px solid #c00}</style>'],
  ]],
  ['overflow-x-hidden', [
    [true, '<style>html{overflow-x:hidden}.n{position:sticky;top:0}</style>'],
    [false, '<style>html{overflow-x:hidden}</style>'],
    [false, '<style>html{overflow-x:clip}.n{position:sticky;top:0}</style>'],
    [false, '<style>.wrap{overflow-x:hidden}.n{position:sticky;top:0}</style>'],
  ]],
  ['dual-sticky-top0', [
    [true, '<style>.a{position:sticky;top:0}.b{position:sticky;top:0}</style>'],
    [false, '<style>.a{position:sticky;top:0}</style>'],
    [false, '<style>.a{position:sticky;top:0}.b{position:sticky;top:64px}</style>'],
  ]],
];
for (const [rule, list] of MATRIX) {
  for (const [shouldFire, html, companions] of list) {
    const fired = ruleFired(rule, html, companions);
    const ok = fired === shouldFire;
    if (!ok) fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${rule} · 期望${shouldFire ? '命中' : '放过'} / 实际${fired ? '命中' : '放过'}  「${html.replace(/\s+/g, ' ').slice(0, 54)}…」`);
  }
}
rmSync(BASE, { recursive: true, force: true });

console.log(fail ? `\n✗ ${fail} 项失败` : '\n✓ check.mjs 全部 12 条规则的 POS/NEG 回归通过');
process.exit(fail ? 1 : 0);

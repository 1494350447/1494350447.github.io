import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const passed = [];

function assert(condition, okMessage, errorMessage) {
  if (condition) passed.push(okMessage);
  else errors.push(errorMessage);
}

const requiredFiles = [
  "index.html",
  "assets/styles.css",
  "assets/app.js",
  "assets/exhibits.js",
  "assets/favicon.svg",
  "README.md"
];

for (const file of requiredFiles) {
  assert(
    fs.existsSync(path.join(root, file)),
    `文件存在：${file}`,
    `缺少必需文件：${file}`
  );
}

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "assets/styles.css"), "utf8");
const js = fs.readFileSync(path.join(root, "assets/app.js"), "utf8");
const exhibitJs = fs.readFileSync(path.join(root, "assets/exhibits.js"), "utf8");

const cardCount = (html.match(/class="project-card /g) || []).length;
assert(cardCount === 8, "项目卡片数量为 8", `项目卡片数量应为 8，实际为 ${cardCount}`);

const filterCount = (html.match(/data-filter="/g) || []).length;
assert(filterCount === 5, "方向筛选按钮数量为 5", `方向筛选按钮数量应为 5，实际为 ${filterCount}`);

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
assert(duplicateIds.length === 0, "页面标识均唯一", `发现重复标识：${duplicateIds.join("、")}`);

const assetRefs = new Set(
  [...html.matchAll(/(?:src|href)="(assets\/[^"#?]+)"/g)].map((match) => match[1])
);
for (const ref of assetRefs) {
  assert(fs.existsSync(path.join(root, ref)), `资源存在：${ref}`, `资源引用无效：${ref}`);
}

const openBraces = (css.match(/\{/g) || []).length;
const closeBraces = (css.match(/\}/g) || []).length;
assert(openBraces === closeBraces, "样式表花括号配对正常", `样式表花括号不匹配：${openBraces} / ${closeBraces}`);

assert(js.includes("openPalette"), "快速导航脚本已包含", "快速导航脚本缺少关键实现");
assert(
  ["setupDesktophelper", "setupTerminal", "setupFlow", "setupFusion", "setupNacos"].every((name) => exhibitJs.includes(name)),
  "五个微型展品脚本均已包含",
  "微型展品脚本缺少关键实现"
);
assert(!/TODO|FIXME/.test(html + css + js), "页面无待办占位标记", "页面中仍有待办占位标记");

const syntaxResult = spawnSync(process.execPath, ["--check", path.join(root, "assets/app.js")], {
  stdio: "inherit"
});
assert(syntaxResult.status === 0, "JavaScript 语法检查通过", "JavaScript 语法检查失败");

const exhibitSyntaxResult = spawnSync(process.execPath, ["--check", path.join(root, "assets/exhibits.js")], {
  stdio: "inherit"
});
assert(exhibitSyntaxResult.status === 0, "微型展品脚本语法检查通过", "微型展品脚本语法检查失败");

if (errors.length) {
  console.error("\n校验失败：");
  for (const error of errors) console.error(`✗ ${error}`);
  process.exit(1);
}

for (const message of passed) console.log(`✓ ${message}`);
console.log(`\n全部校验通过：共检查 ${passed.length} 项。`);

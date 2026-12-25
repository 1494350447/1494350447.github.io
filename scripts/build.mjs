import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "dist");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const entries = ["index.html", "assets"];

for (const entry of entries) {
  const source = path.join(root, entry);
  const target = path.join(outDir, entry);
  fs.cpSync(source, target, { recursive: true });
}

function collectFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? collectFiles(target) : [target];
  });
}

const files = collectFiles(outDir);
const bytes = files.reduce((total, file) => total + fs.statSync(file).size, 0);

const requiredOutputs = [
  "index.html",
  "assets/styles.css",
  "assets/app.js",
  "assets/favicon.svg"
];

const missing = requiredOutputs.filter((file) => !fs.existsSync(path.join(outDir, file)));
if (missing.length) {
  console.error(`构建产物缺少文件：${missing.join("、")}`);
  process.exit(1);
}

console.log("构建完成：静态站点已输出到 dist/");
console.log(`共 ${files.length} 个文件，${(bytes / 1024).toFixed(1)} KB。`);
for (const file of files) {
  console.log(`  + ${path.relative(outDir, file).replaceAll("\\", "/")}`);
}

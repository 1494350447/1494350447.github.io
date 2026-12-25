# Lina · Project Atlas

[1494350447.github.io](https://1494350447.github.io) 是 Lina 的个人项目导航与作品集首页，使用纯 HTML、CSS 和 JavaScript 构建，无框架、无构建步骤，由 GitHub Pages 直接托管。

## 页面内容

- **Hero × Orbital Core**：Canvas 粒子星图、轨道核心与浮动的技术栈芯片。
- **项目矩阵**：8 个代表项目的非对称 Bento 卡片，每张卡片都有独立的 CSS / SVG 视觉。
- **方向筛选**：全部 / AI & Agent / Dev Tools / Cloud / Research，带实时项目计数。
- **研究轨道**：7 个 fork 的研究仓库与算法练习入口。
- **构建方式**：个人宣言、技术栈标签与 2024 → 2026 的 shipping log。
- **快速导航 Command Palette**：`Ctrl / ⌘ + K` 或 `/` 打开，可搜索项目、技术栈与章节，支持方向键与回车。
- **细节交互**：鼠标跟随光晕、卡片聚光、滚动进度条、滚动揭示、响应式布局和 `prefers-reduced-motion` 降级。

## 本地预览

直接打开 `index.html` 即可，或在仓库根目录运行：

```bash
python -m http.server 8080
```

然后访问 `http://localhost:8080`。

## 更新项目卡片

打开 `index.html`，复制任意一个 `<a class="project-card ...">` 块并修改：

- `href`：仓库链接
- `data-title` / `data-subtitle` / `data-tech`：快速导航的搜索与展示数据
- `data-categories`：可组合的筛选类别，如 `ai dev`
- `--accent` / `--accent2`：该卡片的主题色

筛选按钮上的计数由 `assets/app.js` 根据卡片的 `data-categories` 自动计算。

## 部署

仓库 `main` 分支根目录直接通过 GitHub Pages 发布，无需 GitHub Actions。推送后稍等片刻即可在 [1494350447.github.io](https://1494350447.github.io) 查看。

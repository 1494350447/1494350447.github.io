# Lina · 项目图鉴

[1494350447.github.io](https://1494350447.github.io) 是 Lina 的个人项目导航与作品集首页。页面使用纯 HTML、CSS 和 JavaScript 手工编写，没有运行时依赖；由 GitHub Actions 完成校验、构建并自动部署到 GitHub Pages。

## 页面内容

- **首屏与轨道核心**：画布粒子星图、渐变轨道核心与悬浮的技术栈标签。
- **项目矩阵**：8 张非对称便当盒式项目卡片，每张卡片都有独立的 CSS 或 SVG 动态视觉。
- **五件可动手的微型展品**：
  - **Desktophelper**：点击播放，18 根波形柱随模拟语速起伏，转写文字逐字出现并自动滚动，四行回答随后逐行生成；可切换 1×、1.5×、2×、3× 语速并重新播放。
  - **install-ai-cli**：可输入 `doctor`、`help`、`install all`、`install codex`、`version`、`clear` 的模拟终端，也可以点击快捷命令；安装过程逐行输出，并明确说明不会改动本机环境。
  - **Next AI Draw.io**：点击选中任意节点，拖动或用方向键移动节点，连线会实时重算；点击色块立即改色，也可以一键复原布局与颜色。
  - **SCFusion**：拖动可见光与红外融合滑杆，背景图层实时混合，建筑、灯源、行人检测框会根据模态与置信度出现、隐藏或变色。
  - **Nacos Demo**：点击消费者节点，带光晕的请求粒子沿服务链路飞向 NACOS 与目标 provider，并在 `:8082` 和 `:8083` 之间轮流切换，HUD 同步显示请求次数与目标。
- **方向筛选**：全部、AI 与智能体、开发工具、云端系统、研究探索，实时显示项目数量。
- **研究轨道**：7 个研究派生仓库与算法练习入口。
- **构建方式**：个人构建宣言、工具箱标签与 2024 至 2026 年的交付日志。
- **快速导航命令面板**：按 `Ctrl` 或 `⌘` 加 `K`，或者按 `/` 打开；可搜索项目、技术栈和章节，支持方向键与回车。
- **细节交互**：鼠标跟随光晕、卡片聚光、滚动进度条、滚动揭示、响应式布局，以及减少动态效果偏好适配。

除项目名称、仓库名称、技术栈名称、命令与代码标识等原有英文外，页面介绍与界面文案均使用中文。

## 本地预览与构建

直接打开 `index.html` 即可预览。需要执行与持续集成相同的校验和构建时，在仓库根目录运行：

```bash
npm run check
npm run build
```

构建脚本会把 `index.html` 与 `assets/` 复制到 `dist/`，该目录不会提交进版本库。

## 更新项目卡片

打开 `index.html`。普通项目卡片是 `<a class="project-card ...">`，可直接修改 `href`；五张可交互项目卡片是 `<article class="project-card ...">`，其仓库地址位于卡片底部 `.project-repo` 链接中。修改以下数据属性即可同步更新筛选与快速导航：

- `href`：项目仓库链接。
- `data-title`、`data-subtitle`、`data-tech`：快速导航使用的名称、简介、技术栈与搜索关键词。
- `data-categories`：可组合的筛选类别，例如 `ai dev`。
- `--accent`、`--accent2`：该卡片的主题色。

筛选按钮上的数量由 `assets/app.js` 根据项目卡片的 `data-categories` 自动计算。

## 自动构建与部署

仓库的 GitHub Pages 发布源已配置为 **GitHub Actions**，工作流位于 `.github/workflows/pages.yml`。

- **合并或推送到 `main`**：自动运行校验、构建静态产物、上传构建包并部署到 GitHub Pages。
- **提交或更新拉取请求**：自动运行校验与构建，提前发现页面或脚本问题，但不会部署预览环境。
- **手动触发**：可在 GitHub 的 Actions 页面通过“运行工作流”手动执行。

工作流使用 Node.js 24，不需要安装任何第三方依赖：

1. `npm run check`：检查必需文件、卡片与筛选数量、页面标识唯一性、静态资源引用、样式表括号配对、交互脚本完整性，以及两份 JavaScript 的语法。
2. `npm run build`：把站点文件复制到独立的 `dist/` 构建目录。
3. 上传 Pages 构建产物：仅对 `main` 分支的推送或合并执行。
4. 部署到 GitHub Pages：仅在校验与构建成功后执行。

## 目录结构

```text
.
├── .github/workflows/pages.yml   # 持续集成与 Pages 部署工作流
├── assets/
│   ├── app.js                    # 筛选、快速导航、星图与滚动交互
│   ├── exhibits.js               # 五个项目微型展品的交互逻辑
│   ├── favicon.svg               # 站点图标
│   └── styles.css                # 全部视觉样式与响应式规则
├── scripts/
│   ├── build.mjs                 # 静态站点构建脚本
│   └── check.mjs                 # 合并前自动校验脚本
├── index.html                    # 首页
├── package.json                  # 校验与构建命令入口
└── README.md
```

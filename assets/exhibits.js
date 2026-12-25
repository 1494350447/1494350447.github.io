/* 五个项目微型展品：转写演示、模拟终端、画布编辑、融合滑杆、轮询粒子。 */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  /* ───────────────────── 01 · Desktophelper 实时转写演示 ───────────────────── */

  function setupDesktophelper() {
    const demo = document.querySelector("[data-dh-demo]");
    if (!demo) return;

    const feed = demo.querySelector("[data-dh-feed]");
    const bars = [...demo.querySelectorAll("[data-dh-wave] i")];
    const answerLines = [...demo.querySelectorAll(".dh-answer span")];
    const timeEl = demo.querySelector("[data-dh-time]");
    const statusEl = demo.querySelector("[data-dh-status]");
    const answerStatus = demo.querySelector("[data-dh-answer-status]");
    const toggleButton = demo.querySelector("[data-dh-toggle]");
    const speedButton = demo.querySelector("[data-dh-speed]");
    if (!feed || !statusEl || !answerStatus || !toggleButton || !speedButton) return;

    const utterances = [
      "请设计一个本地优先的 AI 助手。",
      "转写、回答和知识库要怎么协作？",
      "数据应该保存在哪里？"
    ];
    const speedOptions = [1, 1.5, 2, 3];
    let speedIndex = 0;
    let speed = speedOptions[speedIndex];
    let runToken = 0;
    let running = false;
    let elapsed = 0;
    let timerId = 0;
    let waveFrame = 0;

    function formatTime(totalSeconds) {
      const seconds = Math.max(0, Math.min(99, Math.floor(totalSeconds)));
      return `00:${String(seconds).padStart(2, "0")}`;
    }

    function setTime(totalSeconds) {
      if (timeEl) timeEl.textContent = formatTime(totalSeconds);
    }

    function setBarsIdle() {
      bars.forEach((bar, index) => {
        const level = 0.24 + 0.1 * Math.sin(index * 1.31);
        bar.style.setProperty("--dh-level", level.toFixed(3));
      });
    }

    function showPlaceholder() {
      feed.replaceChildren();
      const placeholder = document.createElement("div");
      placeholder.className = "dh-transcript-placeholder";
      placeholder.textContent = "点击播放，看本地副驾如何边听边答。";
      feed.appendChild(placeholder);
    }

    function resetAnswer() {
      answerLines.forEach((line) => line.classList.remove("is-generated"));
    }

    function setToggle(label, ariaLabel) {
      toggleButton.textContent = label;
      toggleButton.setAttribute("aria-label", ariaLabel);
    }

    function appendTranscriptLine(text) {
      const line = document.createElement("div");
      line.className = "dh-transcript-line";
      const speaker = document.createElement("span");
      speaker.className = "dh-speaker";
      speaker.textContent = "面试官";
      const content = document.createElement("span");
      content.className = "dh-transcript-text";
      content.textContent = text;
      line.append(speaker, content);
      feed.appendChild(line);
      feed.scrollTop = feed.scrollHeight;
      return { line, content };
    }

    function animateWave(token) {
      const started = performance.now();
      const frame = (now) => {
        if (token !== runToken) return;
        const phase = demo.dataset.dhPhase;
        const t = (now - started) / 1000;
        const speaking = phase === "transcribing";

        bars.forEach((bar, index) => {
          let level;
          if (speaking) {
            const envelope = 0.58 + 0.42 * Math.abs(Math.sin(t * 5.2 + index * 0.19));
            const motion = 0.5 + 0.5 * Math.sin(t * (9.5 + index * 0.16) + index * 0.78);
            const flutter = 0.74 + 0.26 * Math.sin(t * 17 + index * 0.9);
            level = 0.15 + 0.86 * envelope * motion * flutter;
          } else if (phase === "generating") {
            level = 0.18 + 0.1 * (0.5 + 0.5 * Math.sin(t * 4 + index * 0.7));
          } else {
            level = 0.22 + 0.08 * Math.sin(index * 1.2);
          }
          bar.style.setProperty("--dh-level", Math.max(0.12, Math.min(1, level)).toFixed(3));
        });

        if (phase !== "done" && token === runToken) {
          waveFrame = window.requestAnimationFrame(frame);
        }
      };
      waveFrame = window.requestAnimationFrame(frame);
    }

    function finishRun(token) {
      if (token !== runToken) return;
      running = false;
      window.clearInterval(timerId);
      demo.dataset.dhPhase = "done";
      statusEl.textContent = "回答完成 · 已留在本机";
      answerStatus.textContent = "回答完成 · 仅保存在本机";
      setToggle("↻ 重播演示", "重播转写与自动回答演示");
      setBarsIdle();
    }

    async function runDemo() {
      if (running) window.cancelAnimationFrame(waveFrame);
      running = true;
      const token = ++runToken;
      window.clearInterval(timerId);
      elapsed = 0;
      setTime(0);
      resetAnswer();
      feed.replaceChildren();
      setToggle("↻ 重新播放", "重新播放转写与自动回答演示");
      answerStatus.textContent = "等待转写完成";

      if (reduceMotion) {
        utterances.forEach((text) => {
          const { line, content } = appendTranscriptLine(text);
          content.textContent = text;
          line.classList.add("is-complete");
        });
        answerLines.forEach((line) => line.classList.add("is-generated"));
        if (timeEl) timeEl.textContent = "00:06";
        demo.dataset.dhPhase = "done";
        finishRun(token);
        return;
      }

      demo.dataset.dhPhase = "transcribing";
      statusEl.textContent = "正在聆听";
      timerId = window.setInterval(() => {
        if (token !== runToken) return;
        elapsed += 0.25 * speed;
        setTime(elapsed);
      }, 250);
      animateWave(token);

      for (const utterance of utterances) {
        if (token !== runToken) return;
        const { line, content } = appendTranscriptLine("");
        for (const character of Array.from(utterance)) {
          if (token !== runToken) return;
          content.textContent += character;
          feed.scrollTop = feed.scrollHeight;
          await wait(Math.max(14, 46 / speed));
        }
        line.classList.add("is-complete");
        await wait(260 / speed);
      }

      if (token !== runToken) return;
      demo.dataset.dhPhase = "generating";
      statusEl.textContent = "正在生成回答";
      answerStatus.textContent = "正在组织回答…";
      await wait(280 / speed);

      for (let index = 0; index < answerLines.length; index += 1) {
        if (token !== runToken) return;
        answerLines[index].classList.add("is-generated");
        answerStatus.textContent = `已生成 ${index + 1} / ${answerLines.length} 行`;
        await wait(360 / speed);
      }

      finishRun(token);
    }

    toggleButton.addEventListener("click", runDemo);
    speedButton.addEventListener("click", () => {
      speedIndex = (speedIndex + 1) % speedOptions.length;
      speed = speedOptions[speedIndex];
      speedButton.textContent = `${speed}× 语速`;
      speedButton.setAttribute("aria-label", `切换模拟语速，当前 ${speed} 倍速`);
    });

    demo.dataset.dhPhase = "idle";
    setBarsIdle();
  }

  /* ───────────────────── 02 · install-ai-cli 模拟终端 ───────────────────── */

  function setupTerminal() {
    const root = document.querySelector("[data-terminal-demo]");
    if (!root) return;
    const output = root.querySelector("[data-terminal-output]");
    const form = root.querySelector("[data-terminal-form]");
    const input = root.querySelector("[data-terminal-input]");
    const chips = [...root.querySelectorAll("[data-terminal-command]")];
    if (!output || !form || !input) return;

    const knownTools = ["codex", "claude", "opencode", "dsh", "openclaw"];
    let busy = false;

    function scrollToBottom() {
      output.scrollTop = output.scrollHeight;
    }

    function appendLine(html, className = "") {
      const line = document.createElement("div");
      if (className) line.className = className;
      line.innerHTML = html;
      output.appendChild(line);
      scrollToBottom();
      return line;
    }

    function appendCommand(command) {
      const line = document.createElement("div");
      const prompt = document.createElement("span");
      prompt.className = "t-prompt";
      prompt.textContent = "$";
      line.append(prompt, document.createTextNode(` ${command}`));
      output.appendChild(line);
      scrollToBottom();
    }

    function setBusy(nextBusy) {
      busy = nextBusy;
      root.classList.toggle("is-busy", nextBusy);
      input.setAttribute("aria-busy", String(nextBusy));
      chips.forEach((chip) => {
        chip.disabled = nextBusy;
      });
    }

    function helpOutput() {
      appendLine('<span class="t-muted">可用模拟命令：</span>');
      appendLine('  <span class="t-value">doctor</span>       检查 Node、工具与镜像连通性');
      appendLine('  <span class="t-value">help</span>         查看这份帮助');
      appendLine('  <span class="t-value">install all</span>  安装 Codex CLI、Claude Code、opencode');
      appendLine('  <span class="t-value">install codex</span> 安装单个工具（也支持 claude / opencode）');
      appendLine('  <span class="t-value">version</span>      查看脚本版本');
      appendLine('  <span class="t-value">clear</span>        清空终端');
      appendLine('<span class="t-muted">也可以点击下方快捷命令。以上均为模拟输出。</span>');
    }

    function doctorOutput() {
      appendLine('<span class="t-muted">── 环境预检 ─────────────</span>');
      appendLine('<span class="t-ok">✓</span> 系统 <span class="t-muted">Linux x86_64 · 受支持</span>');
      appendLine('<span class="t-ok">✓</span> Node <span class="t-value">v24.21.0</span> <span class="t-muted">就绪</span>');
      appendLine('<span class="t-ok">✓</span> npm <span class="t-muted">已找到 · 全局源保持不变</span>');
      appendLine('<span class="t-ok">✓</span> 镜像 <span class="t-muted">npmmirror → 腾讯云 → 官方</span>');
      appendLine('<span class="t-ok">✓</span> codex / claude / opencode <span class="t-muted">可用</span>');
      appendLine('<span class="t-success">✦ 环境体检通过，可以开始安装。</span>');
    }

    async function installAll() {
      setBusy(true);
      const steps = [
        '<span class="t-muted">◇ 预检环境 · 发现 3 个工具待安装</span>',
        '<span class="t-muted">◇ 选择镜像 · npmmirror → 腾讯云 → 官方</span>',
        '<span class="t-ok">✓</span> Codex CLI <span class="t-muted">已就绪</span>',
        '<span class="t-ok">✓</span> Claude Code <span class="t-muted">已就绪</span>',
        '<span class="t-ok">✓</span> opencode <span class="t-muted">已就绪</span>',
        '<span class="t-success">✦ 3 个工具安装完成 · 未改动全局 npm 配置</span>',
        '<span class="t-muted">模拟结束：本机环境没有发生任何改动。</span>'
      ];
      if (reduceMotion) {
        steps.forEach((step) => appendLine(step));
      } else {
        for (const step of steps) {
          appendLine(step);
          await wait(300);
        }
      }
      setBusy(false);
    }

    async function installOne(tool) {
      setBusy(true);
      appendLine('<span class="t-muted">◇ 正在通过国内镜像解析安装包…</span>');
      if (!reduceMotion) await wait(420);
      appendLine(`<span class="t-ok">✓</span> ${tool} <span class="t-muted">已就绪</span>`);
      appendLine('<span class="t-success">✦ 安装完成 · 未改动全局 npm 配置</span>');
      setBusy(false);
    }

    function unknownCommand(command) {
      const line = document.createElement("div");
      const warning = document.createElement("span");
      warning.className = "t-warn";
      warning.textContent = "未知命令：";
      const value = document.createElement("span");
      value.textContent = command;
      line.append(warning, value, document.createTextNode("  "));
      const hint = document.createElement("span");
      hint.className = "t-muted";
      hint.textContent = "输入 help 查看可用命令。";
      line.appendChild(hint);
      output.appendChild(line);
      scrollToBottom();
    }

    async function handleCommand(rawCommand) {
      if (busy) return;
      let command = rawCommand.trim().replace(/\s+/g, " ");
      if (!command) return;
      command = command.replace(/^(?:bash\s+)?install-ai-cli\.sh\s+/i, "").trim();
      const normalized = command.toLowerCase();
      appendCommand(command);

      if (normalized === "clear") {
        output.replaceChildren();
        return;
      }
      if (normalized === "help" || normalized === "--help" || normalized === "-h") {
        helpOutput();
        return;
      }
      if (normalized === "doctor") {
        doctorOutput();
        return;
      }
      if (normalized === "version" || normalized === "--version" || normalized === "-v") {
        appendLine('<span class="t-ok">install-ai-cli</span> <span class="t-value">交互演示版 1.0</span>');
        appendLine('<span class="t-muted">真实项目命令与参数请查看 README。</span>');
        return;
      }
      if (normalized === "install all" || normalized === "all") {
        await installAll();
        return;
      }
      if (normalized.startsWith("install ")) {
        const tool = normalized.slice("install ".length).trim();
        if (knownTools.includes(tool)) {
          await installOne(tool);
        } else {
          unknownCommand(command);
        }
        return;
      }
      unknownCommand(command);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value;
      if (busy) return;
      input.value = "";
      handleCommand(value);
    });

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        if (busy) return;
        handleCommand(chip.dataset.terminalCommand || "");
      });
    });
  }

  /* ───────────────────── 03 · Next AI Draw.io 节点选区编辑 ───────────────────── */

  function setupFlow() {
    const demo = document.querySelector("[data-flow-demo]");
    if (!demo) return;
    const svg = demo.querySelector(".flow-canvas");
    if (!svg) return;
    const nodes = [...svg.querySelectorAll("[data-flow-node]")];
    const wires = [...svg.querySelectorAll("[data-flow-wire]")];
    const selection = svg.querySelector("[data-flow-selection]");
    const ring = selection?.querySelector(".flow-select-ring");
    const handles = selection ? [...selection.querySelectorAll(".flow-handle")] : [];
    const hint = demo.querySelector("[data-flow-hint]");
    const swatches = [...demo.querySelectorAll("[data-flow-color]")];
    const resetButton = demo.querySelector("[data-flow-reset]");
    if (!nodes.length || !selection || !ring || !hint) return;

    const DEFAULT_COLOR = "#ffb187";
    const byId = new Map(nodes.map((node) => [node.dataset.flowNode, node]));
    const state = new Map(
      nodes.map((node) => [
        node,
        { dx: 0, dy: 0, color: (node.style.getPropertyValue("--node-color") || DEFAULT_COLOR).trim().toLowerCase() }
      ])
    );
    const wirePairs = {
      "input-core": ["input", "core"],
      "core-output": ["core", "output"],
      "core-helper": ["core", "helper"]
    };
    let selected = svg.querySelector(".flow-node.is-selected") || nodes[0];
    let drag = null;

    function toSvgPoint(event) {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const matrix = svg.getScreenCTM();
      return matrix ? point.matrixTransform(matrix.inverse()) : { x: 0, y: 0 };
    }

    function bounds(node) {
      const box = node.getBBox();
      const position = state.get(node);
      return {
        x: box.x + position.dx,
        y: box.y + position.dy,
        width: box.width,
        height: box.height,
        cx: box.x + position.dx + box.width / 2,
        cy: box.y + position.dy + box.height / 2
      };
    }

    function curve(from, to) {
      const dx = to.cx - from.cx;
      const dy = to.cy - from.cy;
      if (Math.abs(dx) >= Math.abs(dy) * 0.65) {
        const sign = dx >= 0 ? 1 : -1;
        const bend = Math.max(22, Math.abs(dx) * 0.42);
        return `M ${from.cx} ${from.cy} C ${from.cx + sign * bend} ${from.cy}, ${to.cx - sign * bend} ${to.cy}, ${to.cx} ${to.cy}`;
      }
      const sign = dy >= 0 ? 1 : -1;
      const bend = Math.max(20, Math.abs(dy) * 0.38);
      return `M ${from.cx} ${from.cy} C ${from.cx} ${from.cy + sign * bend}, ${to.cx} ${to.cy - sign * bend}, ${to.cx} ${to.cy}`;
    }

    function updateWires() {
      wires.forEach((wire) => {
        const pair = wirePairs[wire.dataset.flowWire];
        if (!pair) return;
        const from = byId.get(pair[0]);
        const to = byId.get(pair[1]);
        if (!from || !to) return;
        wire.setAttribute("d", curve(bounds(from), bounds(to)));
      });
    }

    function updateSwatches() {
      const currentColor = state.get(selected).color;
      swatches.forEach((swatch) => {
        const active = (swatch.dataset.flowColor || "").toLowerCase() === currentColor;
        swatch.classList.toggle("is-active", active);
        swatch.setAttribute("aria-pressed", String(active));
      });
    }

    function updateSelection() {
      const box = bounds(selected);
      const pad = 5;
      const x = box.x - pad;
      const y = box.y - pad;
      const right = box.x + box.width + pad;
      const bottom = box.y + box.height + pad;
      ring.setAttribute("x", x.toFixed(2));
      ring.setAttribute("y", y.toFixed(2));
      ring.setAttribute("width", (box.width + pad * 2).toFixed(2));
      ring.setAttribute("height", (box.height + pad * 2).toFixed(2));
      ring.setAttribute("rx", Math.min(18, box.height / 2 + 4).toFixed(2));
      const corners = [
        [x, y],
        [right, y],
        [x, bottom],
        [right, bottom]
      ];
      handles.forEach((handle, index) => {
        handle.setAttribute("cx", corners[index][0].toFixed(2));
        handle.setAttribute("cy", corners[index][1].toFixed(2));
      });
      selection.style.setProperty("--selection-color", state.get(selected).color);
      updateWires();
    }

    function selectNode(node, customHint) {
      selected = node;
      nodes.forEach((item) => {
        const active = item === node;
        item.classList.toggle("is-selected", active);
        item.setAttribute("aria-pressed", String(active));
      });
      hint.textContent = customHint || `已选中「${node.dataset.label}」· 拖动移动`;
      hint.title = hint.textContent;
      updateSelection();
      updateSwatches();
    }

    function clampPosition(node, nextDx, nextDy) {
      const box = node.getBBox();
      const minDx = 8 - box.x;
      const maxDx = 412 - (box.x + box.width);
      const minDy = 8 - box.y;
      const maxDy = 181 - (box.y + box.height);
      return {
        dx: Math.max(minDx, Math.min(maxDx, nextDx)),
        dy: Math.max(minDy, Math.min(maxDy, nextDy))
      };
    }

    function applyPosition(node, dx, dy) {
      const position = state.get(node);
      position.dx = dx;
      position.dy = dy;
      node.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
      updateSelection();
    }

    function finishDrag() {
      if (!drag) return;
      const { node } = drag;
      drag = null;
      svg.classList.remove("is-dragging");
      hint.textContent = `已选中「${node.dataset.label}」· 拖动移动`;
      hint.title = hint.textContent;
    }

    nodes.forEach((node) => {
      node.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        selectNode(node, `正在移动「${node.dataset.label}」`);
        const position = state.get(node);
        const start = toSvgPoint(event);
        drag = {
          node,
          pointerId: event.pointerId,
          startX: start.x,
          startY: start.y,
          originDx: position.dx,
          originDy: position.dy
        };
        svg.classList.add("is-dragging");
      });

      node.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectNode(node);
          return;
        }
        const offsets = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1]
        };
        const offset = offsets[event.key];
        if (!offset) return;
        event.preventDefault();
        selectNode(node);
        const position = state.get(node);
        const step = event.shiftKey ? 12 : 4;
        const next = clampPosition(node, position.dx + offset[0] * step, position.dy + offset[1] * step);
        applyPosition(node, next.dx, next.dy);
        hint.textContent = `已选中「${node.dataset.label}」· 方向键移动`;
        hint.title = hint.textContent;
      });
    });

    window.addEventListener(
      "pointermove",
      (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const current = toSvgPoint(event);
        const next = clampPosition(
          drag.node,
          drag.originDx + (current.x - drag.startX),
          drag.originDy + (current.y - drag.startY)
        );
        applyPosition(drag.node, next.dx, next.dy);
      },
      { passive: true }
    );
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);

    swatches.forEach((swatch) => {
      swatch.addEventListener("click", () => {
        const color = (swatch.dataset.flowColor || DEFAULT_COLOR).toLowerCase();
        const position = state.get(selected);
        position.color = color;
        selected.style.setProperty("--node-color", color);
        const colorName = (swatch.getAttribute("aria-label") || "新颜色").replace(/^改为/, "");
        selectNode(selected, `已把「${selected.dataset.label}」改为${colorName}`);
      });
    });

    resetButton?.addEventListener("click", () => {
      nodes.forEach((node) => {
        const position = state.get(node);
        position.dx = 0;
        position.dy = 0;
        position.color = DEFAULT_COLOR;
        node.style.setProperty("--node-color", DEFAULT_COLOR);
        node.removeAttribute("transform");
      });
      selectNode(byId.get("core") || nodes[0], "画布已复原 · 再试一次");
    });

    selectNode(selected, "已选中「核心节点」· 拖动移动");
  }

  /* ───────────────────── 04 · SCFusion 可见光 / 红外融合滑杆 ───────────────────── */

  function setupFusion() {
    const root = document.querySelector("[data-fusion-demo]");
    if (!root) return;
    const range = root.querySelector("[data-fusion-range]");
    const valueEl = root.querySelector("[data-fusion-value]");
    const modeEl = root.querySelector("[data-fusion-mode]");
    const summaryEl = root.querySelector("[data-fusion-summary]");
    const boxes = new Map(
      [...root.querySelectorAll("[data-sc-box]")].map((element) => [
        element.dataset.scBox,
        { element, confidence: element.querySelector("[data-sc-conf]") }
      ])
    );
    if (!range || !valueEl || !modeEl || !summaryEl) return;

    function update(value) {
      const ir = value / 100;
      const rgb = 1 - ir;
      const roundTrip = 4 * rgb * ir;
      const synergy = Math.exp(-Math.pow((value - 50) / 26, 2));
      const confidences = {
        building: rgb * 0.84 + ir * 0.42 + synergy * 0.08,
        lamp: rgb * 0.82 + ir * 0.9 + roundTrip * 0.04,
        person: rgb * 0.3 + ir * 0.86 + synergy * 0.36
      };
      let visibleCount = 0;

      boxes.forEach((box, key) => {
        const raw = Math.max(0, Math.min(0.99, confidences[key] || 0));
        const visible = raw >= 0.48;
        if (visible) visibleCount += 1;
        box.element.classList.toggle("is-visible", visible);
        box.element.style.opacity = visible ? Math.min(1, 0.58 + (raw - 0.48) * 1.1).toFixed(2) : "0";
        box.element.style.transform = visible ? "scale(1)" : "scale(0.94)";
        if (box.confidence) box.confidence.textContent = raw.toFixed(2);
      });

      let mode = "fusion";
      let modeLabel = "双模态融合";
      let detail = "互补增强";
      if (value < 18) {
        mode = "rgb";
        modeLabel = "可见光主导";
        detail = "可见光细节";
      } else if (value > 82) {
        mode = "ir";
        modeLabel = "红外主导";
        detail = "热源轮廓";
      }

      root.dataset.mode = mode;
      root.style.setProperty("--ir", ir.toFixed(2));
      valueEl.textContent = `${value}%`;
      range.setAttribute("aria-valuetext", `融合比例 ${value}%`);
      modeEl.textContent = modeLabel;
      summaryEl.textContent = `${visibleCount} 个目标 · ${detail}`;
    }

    range.addEventListener("input", () => update(Number(range.value)));
    update(Number(range.value));
  }

  /* ───────────────────── 05 · Nacos Demo 轮询负载均衡粒子 ───────────────────── */

  function setupNacos() {
    const root = document.querySelector("[data-nacos-demo]");
    if (!root) return;
    const consumer = root.querySelector("[data-nacos-consumer]");
    const providers = [...root.querySelectorAll("[data-nacos-provider]")];
    const particleLayer = root.querySelector("[data-nacos-particles]");
    const statusEl = root.querySelector("[data-nacos-status]");
    const countEl = root.querySelector("[data-nacos-count]");
    if (!consumer || providers.length < 2 || !particleLayer || !statusEl || !countEl) return;

    const wireConsumer = root.querySelector('[data-nacos-wire="consumer"]');
    const wiresByProvider = [
      root.querySelector('[data-nacos-wire="p1"]'),
      root.querySelector('[data-nacos-wire="p2"]')
    ];
    const points = {
      consumer: { x: 94, y: 52 },
      hub: { x: 250, y: 92 },
      providers: [
        { x: 406, y: 50 },
        { x: 406, y: 142 }
      ]
    };
    const SVG_NS = "http://www.w3.org/2000/svg";
    let busy = false;
    let nextProvider = 0;
    let requestCount = 0;

    function lerp(from, to, amount) {
      return from + (to - from) * amount;
    }

    function logRequest(targetIndex) {
      requestCount += 1;
      countEl.textContent = `轮询 ${requestCount} 次`;
      statusEl.textContent = `第 ${requestCount} 次请求 → provider ${targetIndex === 0 ? ":8082" : ":8083"}`;
    }

    function finishRequest(target, wire) {
      wireConsumer?.classList.remove("is-active");
      wire?.classList.remove("is-active");
      consumer.classList.remove("is-sending");
      consumer.setAttribute("aria-pressed", "false");
      target.classList.remove("is-serving");
      target.classList.add("is-hit");
      window.setTimeout(() => target.classList.remove("is-hit"), 360);
      busy = false;
      root.classList.remove("is-busy");
    }

    function animateParticle(targetIndex, delay, duration, onDone) {
      const target = points.providers[targetIndex];
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("r", "3.4");
      circle.setAttribute("class", "nacos-particle");
      particleLayer.appendChild(circle);
      const startAt = performance.now() + delay;

      function frame(now) {
        if (now < startAt) {
          window.requestAnimationFrame(frame);
          return;
        }
        const progress = Math.min(1, (now - startAt) / duration);
        const eased = progress * progress * (3 - 2 * progress);
        let x;
        let y;
        if (eased < 0.42) {
          const local = eased / 0.42;
          x = lerp(points.consumer.x, points.hub.x, local);
          y = lerp(points.consumer.y, points.hub.y, local);
        } else {
          const local = (eased - 0.42) / 0.58;
          x = lerp(points.hub.x, target.x, local);
          y = lerp(points.hub.y, target.y, local);
        }
        circle.setAttribute("cx", x.toFixed(1));
        circle.setAttribute("cy", y.toFixed(1));
        const radius = 2.5 + Math.sin(progress * Math.PI) * 1.7;
        circle.setAttribute("r", radius.toFixed(2));
        if (progress < 1) {
          window.requestAnimationFrame(frame);
        } else {
          circle.remove();
          if (onDone) onDone();
        }
      }
      window.requestAnimationFrame(frame);
    }

    function triggerRequest() {
      if (busy) return;
      busy = true;
      root.classList.add("is-busy");
      const targetIndex = nextProvider;
      nextProvider = 1 - nextProvider;
      const target = providers[targetIndex];
      const providerWire = wiresByProvider[targetIndex];
      target.classList.add("is-serving");
      wireConsumer?.classList.add("is-active");
      providerWire?.classList.add("is-active");
      consumer.classList.add("is-sending");
      consumer.setAttribute("aria-pressed", "true");
      logRequest(targetIndex);

      if (reduceMotion) {
        window.setTimeout(() => finishRequest(target, providerWire), 500);
        return;
      }

      const delays = [0, 130, 260];
      let completed = 0;
      delays.forEach((delay) => {
        animateParticle(targetIndex, delay, 820, () => {
          completed += 1;
          if (completed === delays.length) finishRequest(target, providerWire);
        });
      });
    }

    consumer.addEventListener("click", triggerRequest);
    consumer.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerRequest();
      }
    });
  }

  setupDesktophelper();
  setupTerminal();
  setupFlow();
  setupFusion();
  setupNacos();
})();

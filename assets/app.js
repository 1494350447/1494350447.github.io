/* Lina · Project Atlas — interactions, zero dependencies. */
(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ───────────────────────── Header · progress · scroll spy ───────────────────────── */

  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress-bar");
  let scrollTicking = false;

  function paintScrollState() {
    const max = root.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.width = `${(progress * 100).toFixed(2)}%`;
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
    scrollTicking = false;
  }

  function requestScrollPaint() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(paintScrollState);
  }

  window.addEventListener("scroll", requestScrollPaint, { passive: true });
  window.addEventListener("resize", requestScrollPaint, { passive: true });
  paintScrollState();

  const navLinks = [...document.querySelectorAll(".main-nav a[data-nav]")];
  const spySections = navLinks
    .map((link) => document.getElementById(link.dataset.nav))
    .filter(Boolean);

  if ("IntersectionObserver" in window && spySections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.dataset.nav === entry.target.id);
          });
        }
      },
      { rootMargin: "-28% 0px -58% 0px", threshold: 0 }
    );
    spySections.forEach((section) => spy.observe(section));
  }

  /* ───────────────────────── Reveal on scroll ───────────────────────── */

  const revealItems = [...document.querySelectorAll(".reveal")];
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.06 }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ───────────────────────── Cursor glow + card spotlight ───────────────────────── */

  if (finePointer && !reduceMotion) {
    body.classList.add("has-pointer");
    let cursorX = window.innerWidth * 0.5;
    let cursorY = window.innerHeight * 0.25;
    let cursorFrame = 0;

    window.addEventListener(
      "pointermove",
      (event) => {
        cursorX = event.clientX;
        cursorY = event.clientY;
        if (cursorFrame) return;
        cursorFrame = window.requestAnimationFrame(() => {
          root.style.setProperty("--cursor-x", `${cursorX}px`);
          root.style.setProperty("--cursor-y", `${cursorY}px`);
          cursorFrame = 0;
        });
      },
      { passive: true }
    );
  }

  const projectCards = [...document.querySelectorAll(".project-card")];
  if (finePointer && !reduceMotion) {
    projectCards.forEach((card) => {
      card.addEventListener(
        "pointermove",
        (event) => {
          const rect = card.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          const y = ((event.clientY - rect.top) / rect.height) * 100;
          card.style.setProperty("--mx", `${x.toFixed(1)}%`);
          card.style.setProperty("--my", `${y.toFixed(1)}%`);
        },
        { passive: true }
      );
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "0%");
      });
    });
  }

  /* ───────────────────────── Hero constellation canvas ───────────────────────── */

  const canvas = document.getElementById("starfield");
  const hero = document.getElementById("hero");
  if (canvas && hero && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      let width = 0;
      let height = 0;
      let dpr = 1;
      let particles = [];
      let rafId = 0;
      let running = !reduceMotion;
      let lastFrame = 0;
      const pointer = { x: -9999, y: -9999 };

      function makeParticle(randomPosition) {
        return {
          x: Math.random() * width,
          y: randomPosition ? Math.random() * height : Math.random() * height,
          vx: (Math.random() - 0.5) * 0.27,
          vy: (Math.random() - 0.5) * 0.27,
          radius: 0.45 + Math.random() * 1.25,
          alpha: 0.24 + Math.random() * 0.46,
          hue: Math.random() < 0.26 ? 186 : Math.random() < 0.58 ? 222 : 263,
          phase: Math.random() * Math.PI * 2
        };
      }

      function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.max(24, Math.min(76, Math.round((width * height) / 22000)));
        particles = Array.from({ length: count }, () => makeParticle(true));
        if (reduceMotion) drawConstellation(0);
      }

      function drawConstellation(time) {
        if (!width || !height) return;
        const delta = reduceMotion ? 0 : Math.min(2.2, ((time - lastFrame) || 16.67) / 16.67);
        lastFrame = time;
        ctx.clearRect(0, 0, width, height);

        for (const particle of particles) {
          if (!reduceMotion) {
            particle.x += particle.vx * delta;
            particle.y += particle.vy * delta;

            const dx = particle.x - pointer.x;
            const dy = particle.y - pointer.y;
            const pointerDist = Math.hypot(dx, dy);
            if (pointerDist > 0.1 && pointerDist < 130) {
              const force = (1 - pointerDist / 130) * 0.034;
              particle.x += (dx / pointerDist) * force * delta;
              particle.y += (dy / pointerDist) * force * delta;
            }

            if (particle.x < -18) particle.x = width + 18;
            if (particle.x > width + 18) particle.x = -18;
            if (particle.y < -18) particle.y = height + 18;
            if (particle.y > height + 18) particle.y = -18;
          }
        }

        ctx.lineWidth = 0.72;
        for (let i = 0; i < particles.length; i += 1) {
          const a = particles[i];
          for (let j = i + 1; j < particles.length; j += 1) {
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distance = Math.hypot(dx, dy);
            if (distance > 126) continue;
            const strength = (1 - distance / 126) * 0.19;
            ctx.strokeStyle = `rgba(132, 168, 255, ${strength.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        for (const particle of particles) {
          const twinkle = 0.68 + 0.32 * Math.sin(time * 0.0011 + particle.phase);
          const glow = ctx.createRadialGradient(
            particle.x,
            particle.y,
            0,
            particle.x,
            particle.y,
            particle.radius * 4.2
          );
          glow.addColorStop(0, `hsla(${particle.hue}, 94%, 84%, ${particle.alpha * twinkle})`);
          glow.addColorStop(0.42, `hsla(${particle.hue}, 94%, 74%, ${particle.alpha * twinkle * 0.38})`);
          glow.addColorStop(1, `hsla(${particle.hue}, 94%, 74%, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.radius * 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `hsla(${particle.hue}, 100%, 91%, ${Math.min(1, particle.alpha * twinkle * 1.3)})`;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function animateConstellation(time) {
        if (!running) return;
        drawConstellation(time);
        rafId = window.requestAnimationFrame(animateConstellation);
      }

      resizeCanvas();
      if (!reduceMotion) rafId = window.requestAnimationFrame(animateConstellation);

      let resizeTimer = 0;
      window.addEventListener(
        "resize",
        () => {
          window.clearTimeout(resizeTimer);
          resizeTimer = window.setTimeout(resizeCanvas, 120);
        },
        { passive: true }
      );

      hero.addEventListener(
        "pointermove",
        (event) => {
          const rect = canvas.getBoundingClientRect();
          pointer.x = event.clientX - rect.left;
          pointer.y = event.clientY - rect.top;
        },
        { passive: true }
      );
      hero.addEventListener("pointerleave", () => {
        pointer.x = -9999;
        pointer.y = -9999;
      });

      if ("IntersectionObserver" in window && !reduceMotion) {
        const canvasObserver = new IntersectionObserver(
          (entries) => {
            const visible = entries[0].isIntersecting;
            if (visible && !running) {
              running = true;
              lastFrame = 0;
              rafId = window.requestAnimationFrame(animateConstellation);
            } else if (!visible && running) {
              running = false;
              window.cancelAnimationFrame(rafId);
            }
          },
          { threshold: 0.01 }
        );
        canvasObserver.observe(hero);
      }
    }
  }

  /* ───────────────────────── Project filters ───────────────────────── */

  const filterButtons = [...document.querySelectorAll(".filter[data-filter]")];
  const visibleCount = document.getElementById("visible-count");
  const filterEmpty = document.getElementById("filter-empty");
  const categoryCounts = { all: projectCards.length };

  projectCards.forEach((card) => {
    card.dataset.categories.split(/\s+/).forEach((category) => {
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });
    card.addEventListener("animationend", (event) => {
      if (event.target === card) card.classList.remove("is-entering");
    });
  });

  filterButtons.forEach((button) => {
    const amount = button.querySelector("span");
    const count = categoryCounts[button.dataset.filter] || 0;
    if (amount) amount.textContent = String(count).padStart(2, "0");

    button.addEventListener("click", () => {
      if (button.classList.contains("is-active")) return;
      const category = button.dataset.filter;

      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      let shown = 0;
      projectCards.forEach((card, index) => {
        const categories = card.dataset.categories.split(/\s+/);
        const matches = category === "all" || categories.includes(category);
        card.classList.toggle("is-hidden", !matches);
        card.classList.remove("is-entering");
        if (!matches) return;
        shown += 1;
        if (!reduceMotion) {
          void card.offsetWidth;
          card.style.setProperty("--delay", `${Math.min(index * 32, 150)}ms`);
          card.classList.add("is-entering");
        }
      });

      if (visibleCount) visibleCount.textContent = String(shown).padStart(2, "0");
      if (filterEmpty) filterEmpty.hidden = shown !== 0;
    });
  });

  /* ───────────────────────── Command palette ───────────────────────── */

  const palette = document.getElementById("palette");
  const paletteInput = document.getElementById("palette-input");
  const paletteList = document.getElementById("palette-list");
  const paletteEmpty = document.getElementById("palette-empty");
  const paletteTriggers = [
    document.getElementById("command-trigger"),
    document.getElementById("hero-palette-trigger")
  ].filter(Boolean);

  if (palette && paletteInput && paletteList) {
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
    if (isMac) {
      const triggerKbd = document.querySelector("#command-trigger kbd");
      if (triggerKbd) triggerKbd.textContent = "⌘ K";
      const shortcutGlyph = document.querySelector("#hero-palette-trigger .btn__shortcut");
      if (shortcutGlyph) shortcutGlyph.textContent = "⌘";
    }

    const sectionCommands = [
      {
        title: "项目矩阵",
        subtitle: "精选作品 · 项目矩阵",
        hint: "01",
        kind: "章节",
        accent: "#77a7ff",
        type: "section",
        target: "#projects",
        keywords: "projects project matrix 项目 作品 矩阵 首页 works"
      },
      {
        title: "研究轨道",
        subtitle: "多模态视觉与算法练习 · 研究轨道",
        hint: "02",
        kind: "章节",
        accent: "#ff72c8",
        type: "section",
        target: "#lab",
        keywords: "research lab orbit 研究 论文 视觉 算法 fork"
      },
      {
        title: "构建方式",
        subtitle: "关于 Lina · 工作方法",
        hint: "03",
        kind: "章节",
        accent: "#5ef2c2",
        type: "section",
        target: "#signal",
        keywords: "about signal stack toolbox timeline 关于 技术栈 经历 时间线"
      }
    ];

    const categoryLabels = {
      ai: "AI 与智能体",
      dev: "开发工具",
      cloud: "云端系统",
      research: "研究探索"
    };

    const projectCommands = projectCards.map((card, index) => ({
      title: card.dataset.title || `项目 ${index + 1}`,
      subtitle: `${card.dataset.subtitle || ""} · ${(card.dataset.tech || "").split(/\s+/).slice(0, 3).join(" / ")}`,
      hint: String(index + 1).padStart(2, "0"),
      kind: categoryLabels[(card.dataset.categories || "ai").split(/\s+/)[0]] || "项目",
      accent: (card.style.getPropertyValue("--accent") || "#77a7ff").trim(),
      type: "external",
      href: card.href || card.querySelector(".project-repo")?.href || "",
      keywords: [
        card.dataset.title,
        card.dataset.subtitle,
        card.dataset.tech,
        card.dataset.categories,
        card.querySelector("p.project-desc")?.textContent,
        card.querySelector(".project-repo")?.textContent
      ]
        .filter(Boolean)
        .join(" ")
    }));

    const commands = [
      ...sectionCommands,
      ...projectCommands,
      {
        title: "GitHub 主页",
        subtitle: "@1494350447 · 代码、仓库与更多实验",
        hint: "GH",
        kind: "外部链接",
        accent: "#cbd8ff",
        type: "external",
        href: "https://github.com/1494350447",
        keywords: "github profile repos repositories source code 仓库 主页 源码"
      }
    ];

    let isOpen = false;
    let lastFocused = null;
    let activeIndex = 0;
    let currentCommands = [];
    let paletteButtons = [];

    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function syncPaletteSelection() {
      paletteButtons.forEach((button, index) => {
        const active = index === activeIndex;
        button.classList.toggle("is-active", active);
        button.parentElement.setAttribute("aria-selected", String(active));
      });
      const activeButton = paletteButtons[activeIndex];
      if (activeButton) activeButton.scrollIntoView({ block: "nearest" });
      paletteInput.setAttribute(
        "aria-activedescendant",
        currentCommands.length ? `palette-item-${activeIndex}` : ""
      );
    }

    function executePaletteCommand(index) {
      const command = currentCommands[index];
      if (!command) return;
      closePalette();
      if (command.type === "external") {
        window.open(command.href, "_blank", "noopener,noreferrer");
        return;
      }
      const target = document.querySelector(command.target);
      if (!target) return;
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      if (history.replaceState) history.replaceState(null, "", command.target);
    }

    function renderPalette(query) {
      const needle = query.trim().toLowerCase();
      currentCommands = commands.filter((command) => {
        if (!needle) return true;
        return `${command.title} ${command.subtitle} ${command.keywords} ${command.kind}`
          .toLowerCase()
          .includes(needle);
      });
      activeIndex = 0;
      paletteList.innerHTML = "";

      if (!currentCommands.length) {
        paletteButtons = [];
        if (paletteEmpty) paletteEmpty.hidden = false;
        paletteInput.setAttribute("aria-activedescendant", "");
        return;
      }

      if (paletteEmpty) paletteEmpty.hidden = true;
      const fragment = document.createDocumentFragment();

      currentCommands.forEach((command, index) => {
        const item = document.createElement("li");
        item.id = `palette-item-${index}`;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", String(index === 0));

        const button = document.createElement("button");
        button.type = "button";
        button.className = "palette__item";
        button.tabIndex = -1;
        button.style.setProperty("--item-accent", command.accent);
        button.innerHTML =
          `<span class="palette__icon" aria-hidden="true">${escapeHtml(command.hint)}</span>` +
          `<span class="palette__text"><strong>${escapeHtml(command.title)}</strong><small>${escapeHtml(command.subtitle)}</small></span>` +
          `<span class="palette__kind">${escapeHtml(command.kind)}</span>` +
          `<span class="palette__go" aria-hidden="true">${command.type === "external" ? "↗" : "↵"}</span>`;

        button.addEventListener("pointermove", () => {
          if (activeIndex === index) return;
          activeIndex = index;
          syncPaletteSelection();
        });
        button.addEventListener("click", () => executePaletteCommand(index));

        item.appendChild(button);
        fragment.appendChild(item);
      });

      paletteList.appendChild(fragment);
      paletteButtons = [...paletteList.querySelectorAll(".palette__item")];
      paletteInput.setAttribute("aria-activedescendant", "palette-item-0");
    }

    function openPalette() {
      if (isOpen) return;
      isOpen = true;
      lastFocused = document.activeElement;
      paletteInput.value = "";
      renderPalette("");
      palette.classList.add("is-open");
      palette.setAttribute("aria-hidden", "false");
      body.classList.add("palette-open");
      window.setTimeout(() => paletteInput.focus(), 40);
    }

    function closePalette() {
      if (!isOpen) return;
      isOpen = false;
      palette.classList.remove("is-open");
      palette.setAttribute("aria-hidden", "true");
      body.classList.remove("palette-open");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus({ preventScroll: true });
      }
    }

    paletteTriggers.forEach((trigger) => trigger.addEventListener("click", openPalette));
    palette.querySelectorAll("[data-palette-close]").forEach((item) => {
      item.addEventListener("click", closePalette);
    });
    paletteInput.addEventListener("input", () => renderPalette(paletteInput.value));

    document.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      const target = event.target;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && key === "k") {
        event.preventDefault();
        if (isOpen) closePalette();
        else openPalette();
        return;
      }

      if (event.key === "/" && !isOpen && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        openPalette();
        return;
      }

      if (!isOpen) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closePalette();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        if (currentCommands.length) {
          activeIndex = (activeIndex + 1) % currentCommands.length;
          syncPaletteSelection();
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (currentCommands.length) {
          activeIndex = (activeIndex - 1 + currentCommands.length) % currentCommands.length;
          syncPaletteSelection();
        }
      } else if (event.key === "Enter") {
        if (currentCommands.length && document.activeElement === paletteInput) {
          event.preventDefault();
          executePaletteCommand(activeIndex);
        }
      } else if (event.key === "Tab") {
        const escButton = palette.querySelector(".palette__esc");
        if (!escButton) return;
        if (event.shiftKey && document.activeElement === paletteInput) {
          event.preventDefault();
          escButton.focus();
        } else if (!event.shiftKey && document.activeElement === escButton) {
          event.preventDefault();
          paletteInput.focus();
        }
      }
    });
  }
})();

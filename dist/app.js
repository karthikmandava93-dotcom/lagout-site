(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==================== 1. NAVBAR SCROLL & ACTIVE LINK ==================== */
  const siteNav = document.getElementById("siteNav");
  const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
  const trackedSections = navLinks
    .map((a) => {
      const id = a.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateNavOnScroll() {
    const y = window.scrollY;
    if (siteNav) {
      siteNav.classList.toggle("scrolled", y > 24);
    }

    let currentId = "home";
    const offset = y + 180;
    for (const sec of trackedSections) {
      if (sec.offsetTop <= offset) {
        currentId = sec.id;
      }
    }
    for (const link of navLinks) {
      const target = link.getAttribute("href");
      link.classList.toggle("active", target === "#" + currentId);
    }
  }

  window.addEventListener("scroll", updateNavOnScroll, { passive: true });
  updateNavOnScroll();

  /* ==================== 2. NAVIGATION OVERLAY DRAWER ==================== */
  const menuToggle = document.getElementById("menuToggle");
  const navDrawer = document.getElementById("navDrawer");

  function setDrawerOpen(open) {
    if (!menuToggle || !navDrawer) return;
    navDrawer.classList.toggle("open", open);
    navDrawer.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (menuToggle && navDrawer) {
    menuToggle.addEventListener("click", function () {
      const isOpen = navDrawer.classList.contains("open");
      setDrawerOpen(!isOpen);
    });

    navDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawerOpen(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navDrawer.classList.contains("open")) {
        setDrawerOpen(false);
        menuToggle.focus();
      }
    });
  }

  /* ==================== 3. TABBED CONTROLLERS (HUMAVELIOS & AUDIENCES) ==================== */
  function initTabs(tabSelector, panelAttr, tabAttr) {
    const tabs = Array.from(document.querySelectorAll(tabSelector));
    if (!tabs.length) return;

    function activate(tab) {
      const targetKey = tab.getAttribute(tabAttr);
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute("aria-selected", String(selected));
        t.tabIndex = selected ? 0 : -1;
      });
      document.querySelectorAll("[" + panelAttr + "]").forEach((panel) => {
        panel.hidden = panel.getAttribute(panelAttr) !== targetKey;
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = tabs[(idx + 1) % tabs.length];
          next.focus();
          activate(next);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          prev.focus();
          activate(prev);
        }
      });
    });
  }

  initTabs("[data-ws-tab]", "data-ws-panel", "data-ws-tab");
  initTabs("[data-audience-tab]", "data-audience-panel", "data-audience-tab");

  /* ==================== 4. ACCESSIBLE FAQ ACCORDION ==================== */
  document.querySelectorAll(".faq-btn").forEach((btn) => {
    btn.addEventListener("click", function () {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });

  /* ==================== 5. SCROLL REVEAL OBSERVER ==================== */
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
  }

  /* ==================== 6. ASYNC FORMS (/api/waitlist & /api/contact) ==================== */
  function wireAsyncForm(formId, statusId, btnId, defaultLabel, buildPayload) {
    const form = document.getElementById(formId);
    const statusEl = document.getElementById(statusId);
    const submitBtn = document.getElementById(btnId);
    if (!form || !statusEl || !submitBtn) return;

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      statusEl.className = "form-feedback";
      statusEl.textContent = "";

      const result = buildPayload(form);
      if (result.error) {
        statusEl.className = "form-feedback error";
        statusEl.textContent = result.error;
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";

      try {
        const res = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(result.payload)
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.error || "Submission failed. Please email contact.lagout@gmail.com.");
        }

        statusEl.className = "form-feedback success";
        statusEl.textContent = data.message || result.successMessage;
        form.reset();
      } catch (err) {
        statusEl.className = "form-feedback error";
        statusEl.textContent = err.message || "Network error. Please email contact.lagout@gmail.com.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultLabel;
      }
    });
  }

  wireAsyncForm("waitlistForm", "waitlistStatus", "waitlistBtn", "Join early access", function (form) {
    const email = form.email.value.trim();
    const consent = form.consent.checked;
    const honeypot = form.website.value;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "Please enter a valid work email address." };
    }
    if (!consent) {
      return { error: "Please check the consent box so we can send you launch updates." };
    }
    return {
      payload: { email, consent, website: honeypot },
      successMessage: "You are on the LagOut Labs early-access list."
    };
  });

  wireAsyncForm("contactForm", "contactStatus", "contactBtn", "Send message", function (form) {
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();
    const honeypot = form.company_url.value;
    if (!name) return { error: "Please enter your name." };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "Please enter a valid work email address." };
    }
    if (!message) return { error: "Please share a short note on your workflow or product inquiry." };
    return {
      payload: { name, email, message, company_url: honeypot },
      successMessage: "Request received. We will reply within one business day."
    };
  });

  /* ==================== 7. WHATSAPP CONTACT WIDGET ==================== */
  const WHATSAPP_CONFIG = {
    countryCode: "91",
    phoneNumber: "9505884612",
    displayPhone: "+91 9505884612",
    brandLabel: "LAGOUT DIRECT",
    headingLines: ["Let's build something", "meaningful."],
    supportingText: "Choose what you'd like to discuss.",
    defaultOptionId: "walkthrough",
    options: [
      {
        id: "walkthrough",
        icon: "laptop",
        label: "HumaveliOS walkthrough",
        message:
          "Hello LagOut Technologies! I'd like to know more about HumaveliOS and schedule a product walkthrough."
      },
      {
        id: "collaboration",
        icon: "handshake",
        label: "Product collaboration",
        message:
          "Hello LagOut Technologies! I'm interested in discussing a product collaboration. Let's connect."
      },
      {
        id: "project",
        icon: "lightbulb",
        label: "Discuss a project",
        message:
          "Hello LagOut Technologies! I have a project idea and would like to discuss it with your team."
      }
    ]
  };

  function getWidgetIconSvg(name, size) {
    const s = size || 20;
    const base = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    switch (name) {
      case "whatsapp":
        return `<svg ${base}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M9.5 8.8c.2-.4.4-.4.6-.4h.5c.2 0 .4.1.5.4l.6 1.5c.1.2 0 .5-.1.6l-.4.5c-.1.1-.2.3-.1.5.3.6.9 1.3 1.5 1.7.2.1.4.1.5 0l.6-.5c.2-.1.4-.2.6-.1l1.4.7c.2.1.4.3.3.6-.1.7-.7 1.3-1.4 1.4-.7.1-1.9-.1-3.3-1-1.4-.9-2.4-2.2-2.7-3.2-.3-.9-.1-1.7.4-2.3z" fill="currentColor" stroke="none"/></svg>`;
      case "laptop":
        return `<svg ${base}><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/></svg>`;
      case "handshake":
        return `<svg ${base}><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg>`;
      case "lightbulb":
        return `<svg ${base}><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`;
      case "chevron":
        return `<svg ${base}><polyline points="9 18 15 12 9 6"/></svg>`;
      case "arrow-up-right":
        return `<svg ${base}><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>`;
      case "copy":
        return `<svg ${base}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
      case "check":
        return `<svg ${base}><polyline points="20 6 9 17 4 12"/></svg>`;
      case "close":
        return `<svg ${base}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      default:
        return "";
    }
  }

  function WhatsAppContactWidget(rootEl, config) {
    if (!rootEl || !config || !Array.isArray(config.options) || !config.options.length) return null;

    const fullDigits = (String(config.countryCode || "") + String(config.phoneNumber || "")).replace(/\D/g, "");
    let selectedId = config.defaultOptionId || config.options[0].id;
    let isOpen = false;
    let copyTimer = null;

    const widget = document.createElement("div");
    widget.className = "wa-widget";
    widget.setAttribute("aria-live", "polite");

    const optionsMarkup = config.options
      .map((opt) => {
        const selected = opt.id === selectedId;
        return `
          <button
            type="button"
            class="wa-option${selected ? " is-selected" : ""}"
            role="radio"
            aria-checked="${selected ? "true" : "false"}"
            data-wa-option="${opt.id}"
            tabindex="${selected ? "0" : "-1"}"
          >
            <span class="wa-option-left">
              <span class="wa-option-icon">${getWidgetIconSvg(opt.icon, 20)}</span>
              <span class="wa-option-label">${opt.label}</span>
            </span>
            <span class="wa-option-chevron">${getWidgetIconSvg("chevron", 15)}</span>
          </button>
        `;
      })
      .join("");

    widget.innerHTML = `
      <div
        class="wa-panel"
        id="waContactPanel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="waWidgetTitle"
        aria-hidden="true"
      >
        <div class="wa-header">
          <div class="wa-brand">
            <span class="wa-dot" aria-hidden="true"></span>
            <span class="wa-brand-label">${config.brandLabel}</span>
          </div>
          <button type="button" class="wa-close" aria-label="Close WhatsApp contact panel">
            ${getWidgetIconSvg("close", 18)}
          </button>
        </div>

        <div class="wa-identity" aria-hidden="true">
          ${getWidgetIconSvg("whatsapp", 34)}
        </div>

        <h2 class="wa-title" id="waWidgetTitle">
          ${config.headingLines.join("<br />")}
        </h2>
        <p class="wa-subtitle">${config.supportingText}</p>

        <div class="wa-options" role="radiogroup" aria-label="Select enquiry topic">
          ${optionsMarkup}
        </div>

        <button type="button" class="wa-cta" id="waContinueBtn">
          ${getWidgetIconSvg("whatsapp", 17)}
          <span>CONTINUE ON WHATSAPP</span>
          ${getWidgetIconSvg("arrow-up-right", 14)}
        </button>

        <div class="wa-divider" aria-hidden="true"><span>or</span></div>

        <button type="button" class="wa-copy-btn" id="waCopyBtn">
          ${getWidgetIconSvg("copy", 15)}
          <span>COPY CONTACT</span>
        </button>
      </div>

      <button
        type="button"
        class="wa-launcher"
        id="waLauncherBtn"
        aria-label="Open WhatsApp contact widget"
        aria-expanded="false"
        aria-controls="waContactPanel"
      >
        ${getWidgetIconSvg("whatsapp", 24)}
      </button>
    `;

    rootEl.appendChild(widget);

    const panel = widget.querySelector("#waContactPanel");
    const launcher = widget.querySelector("#waLauncherBtn");
    const closeBtn = widget.querySelector(".wa-close");
    const optionButtons = Array.from(widget.querySelectorAll("[data-wa-option]"));
    const continueBtn = widget.querySelector("#waContinueBtn");
    const copyBtn = widget.querySelector("#waCopyBtn");

    function getSelectedOption() {
      return config.options.find((opt) => opt.id === selectedId) || null;
    }

    function selectOption(id) {
      selectedId = id;
      optionButtons.forEach((btn) => {
        const active = btn.getAttribute("data-wa-option") === id;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
        btn.tabIndex = active ? 0 : -1;
      });
      if (continueBtn) {
        continueBtn.disabled = !getSelectedOption() || !fullDigits;
      }
    }

    function setOpen(open, restoreFocus) {
      isOpen = open;
      widget.classList.toggle("is-open", open);
      launcher.setAttribute("aria-expanded", String(open));
      launcher.setAttribute("aria-label", open ? "Close WhatsApp contact widget" : "Open WhatsApp contact widget");
      panel.setAttribute("aria-hidden", String(!open));
      if (open) {
        const activeOpt = optionButtons.find((b) => b.getAttribute("data-wa-option") === selectedId) || optionButtons[0];
        if (activeOpt) activeOpt.focus({ preventScroll: true });
      } else if (restoreFocus) {
        launcher.focus({ preventScroll: true });
      }
    }

    launcher.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!isOpen, false);
    });

    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(false, true);
    });

    panel.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    optionButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        selectOption(btn.getAttribute("data-wa-option"));
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          const next = optionButtons[(idx + 1) % optionButtons.length];
          selectOption(next.getAttribute("data-wa-option"));
          next.focus();
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          const prev = optionButtons[(idx - 1 + optionButtons.length) % optionButtons.length];
          selectOption(prev.getAttribute("data-wa-option"));
          prev.focus();
        }
      });
    });

    continueBtn.addEventListener("click", () => {
      const selected = getSelectedOption();
      if (!selected || !fullDigits) return;
      const url = `https://wa.me/${fullDigits}?text=${encodeURIComponent(selected.message)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });

    async function copyContactText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    }

    copyBtn.addEventListener("click", async () => {
      const contactValue = config.displayPhone || fullDigits;
      if (!contactValue) return;
      try {
        await copyContactText(contactValue);
      } catch (_) {
        // Fallback already attempted
      }
      clearTimeout(copyTimer);
      copyBtn.classList.add("is-copied");
      copyBtn.innerHTML = `<span>COPIED &#10003;</span>`;
      copyTimer = setTimeout(() => {
        copyBtn.classList.remove("is-copied");
        copyBtn.innerHTML = `${getWidgetIconSvg("copy", 15)}<span>COPY CONTACT</span>`;
      }, 2200);
    });

    document.addEventListener("click", (e) => {
      if (isOpen && !widget.contains(e.target)) {
        setOpen(false, false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen) {
        setOpen(false, true);
      }
    });

    selectOption(selectedId);
    return { setOpen, selectOption };
  }

  const whatsappRoot = document.getElementById("whatsappWidgetRoot") || document.body;
  WhatsAppContactWidget(whatsappRoot, WHATSAPP_CONFIG);

  /* ==================== 8. INTERACTIVE 3D DARK-CHROME + LIME SCULPTURE ==================== */
  const canvas = document.getElementById("hero3dCanvas");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");

  let width = 460;
  let height = 460;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(260, Math.round(rect.width));
    height = Math.max(260, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // Build parametric (2,3) torus-knot ribbon mesh with high-density smooth normals
  const U_STEPS = 192;
  const V_STEPS = 22;
  const R_MAJOR = 1.15;
  const R_MINOR = 0.42;
  const TUBE_R = 0.24;

  function knotPoint(u) {
    const cu = Math.cos(u);
    const su = Math.sin(u);
    const c2 = Math.cos(2 * u);
    const s2 = Math.sin(2 * u);
    const c3 = Math.cos(3 * u);
    const s3 = Math.sin(3 * u);
    const r = R_MAJOR + R_MINOR * c3;
    return [r * c2, r * s2, R_MINOR * s3 * 1.35];
  }

  function norm3(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function sub3(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  const rings = [];
  for (let i = 0; i < U_STEPS; i++) {
    const u = (i / U_STEPS) * Math.PI * 2;
    const p = knotPoint(u);
    const pNext = knotPoint(u + 0.01);
    const T = norm3(sub3(pNext, p));
    const up = Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const N = norm3(cross3(T, up));
    const B = norm3(cross3(T, N));

    const ring = [];
    for (let j = 0; j < V_STEPS; j++) {
      const v = (j / V_STEPS) * Math.PI * 2;
      // Subtle sculpted bevel profile
      const profile = 1 + 0.16 * Math.cos(3 * v + u * 2);
      const cv = Math.cos(v) * TUBE_R * profile;
      const sv = Math.sin(v) * TUBE_R * 0.72 * profile;
      const vx = p[0] + N[0] * cv + B[0] * sv;
      const vy = p[1] + N[1] * cv + B[1] * sv;
      const vz = p[2] + N[2] * cv + B[2] * sv;
      const nx = N[0] * Math.cos(v) + B[0] * Math.sin(v);
      const ny = N[1] * Math.cos(v) + B[1] * Math.sin(v);
      const nz = N[2] * Math.cos(v) + B[2] * Math.sin(v);
      ring.push({ pos: [vx, vy, vz], norm: norm3([nx, ny, nz]) });
    }
    rings.push(ring);
  }

  // Orbiting subtle ambient motes (digvijaykadam.com hero inspiration)
  const motes = Array.from({ length: 14 }, (_, idx) => ({
    angle: (idx / 14) * Math.PI * 2,
    radius: 1.55 + (idx % 4) * 0.22,
    yOff: ((idx % 5) - 2) * 0.35,
    speed: 0.18 + (idx % 3) * 0.08,
    size: idx % 3 === 0 ? 2.2 : 1.3,
    lime: idx % 4 === 0
  }));

  let pointerX = 0;
  let pointerY = 0;
  let targetPX = 0;
  let targetPY = 0;

  const heroSection = document.getElementById("home");
  if (heroSection && !reducedMotion) {
    heroSection.addEventListener("pointermove", (e) => {
      const r = heroSection.getBoundingClientRect();
      targetPX = ((e.clientX - r.left) / r.width - 0.5) * 0.65;
      targetPY = ((e.clientY - r.top) / r.height - 0.5) * 0.5;
    });
  }

  let isVisible = true;
  if ("IntersectionObserver" in window) {
    const visObs = new IntersectionObserver(
      (entries) => { isVisible = entries[0].isIntersecting; },
      { threshold: 0.02 }
    );
    visObs.observe(canvas);
  }

  function rotateVec(v, rx, ry, rz) {
    let [x, y, z] = v;
    // Rotate X
    const cx = Math.cos(rx), sx = Math.sin(rx);
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    // Rotate Y
    const cy = Math.cos(ry), sy = Math.sin(ry);
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    // Rotate Z
    const cz = Math.cos(rz), sz = Math.sin(rz);
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    return [x, y, z];
  }

  const keyLight = norm3([-0.6, -0.75, 0.55]);
  const limeLight = norm3([0.85, 0.45, 0.25]);
  const viewDir = [0, 0, 1];

  function renderFrame(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    pointerX += (targetPX - pointerX) * 0.05;
    pointerY += (targetPY - pointerY) * 0.05;

    const rx = 0.58 + Math.sin(t * 0.35) * 0.12 + pointerY;
    const ry = t * 0.28 + pointerX;
    const rz = 0.25 + Math.cos(t * 0.22) * 0.08;

    const scale = Math.min(width, height) * 0.27;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const floatY = reducedMotion ? 0 : Math.sin(t * 1.1) * 5;

    // Transform vertices
    const proj = rings.map((ring) =>
      ring.map((vert) => {
        const p = rotateVec(vert.pos, rx, ry, rz);
        const n = rotateVec(vert.norm, rx, ry, rz);
        const persp = 4.6 / (4.6 - p[2]);
        return {
          sx: cx + p[0] * scale * persp,
          sy: cy + floatY + p[1] * scale * persp,
          z: p[2],
          n
        };
      })
    );

    // Collect visible quads
    const quads = [];
    for (let i = 0; i < U_STEPS; i++) {
      const iNext = (i + 1) % U_STEPS;
      for (let j = 0; j < V_STEPS; j++) {
        const jNext = (j + 1) % V_STEPS;
        const a = proj[i][j];
        const b = proj[iNext][j];
        const c = proj[iNext][jNext];
        const d = proj[i][jNext];

        // Average normal
        const nx = (a.n[0] + b.n[0] + c.n[0] + d.n[0]) * 0.25;
        const ny = (a.n[1] + b.n[1] + c.n[1] + d.n[1]) * 0.25;
        const nz = (a.n[2] + b.n[2] + c.n[2] + d.n[2]) * 0.25;

        if (nz < -0.15) continue;

        const zAvg = (a.z + b.z + c.z + d.z) * 0.25;
        quads.push({ a, b, c, d, n: [nx, ny, nz], z: zAvg });
      }
    }

    quads.sort((q1, q2) => q1.z - q2.z);

    for (let k = 0; k < quads.length; k++) {
      const { a, b, c, d, n } = quads[k];
      const ndlKey = Math.max(0, n[0] * keyLight[0] + n[1] * keyLight[1] + n[2] * keyLight[2]);
      const ndlLime = Math.max(0, n[0] * limeLight[0] + n[1] * limeLight[1] + n[2] * limeLight[2]);
      const fresnel = Math.pow(Math.max(0, 1 - Math.abs(n[2])), 2.6);

      // Crisp dark-chrome metallic studio lighting with selective electric-lime rim
      const hKey = norm3([keyLight[0], keyLight[1], keyLight[2] + viewDir[2]]);
      const specKey = Math.pow(Math.max(0, n[0] * hKey[0] + n[1] * hKey[1] + n[2] * hKey[2]), 48);

      const hLime = norm3([limeLight[0], limeLight[1], limeLight[2] + viewDir[2]]);
      const specLime = Math.pow(Math.max(0, n[0] * hLime[0] + n[1] * hLime[1] + n[2] * hLime[2]), 28);
      const rim = Math.pow(fresnel, 1.45);

      // Sleek obsidian dark-chrome base + bright studio reflections + selective #D6FF45 rim
      const r = Math.min(255, Math.round(13 + ndlKey * 36 + specKey * 215 + ndlLime * 14 + rim * 125 + specLime * 110));
      const g = Math.min(255, Math.round(14 + ndlKey * 38 + specKey * 220 + ndlLime * 22 + rim * 165 + specLime * 140));
      const bl = Math.min(255, Math.round(18 + ndlKey * 46 + specKey * 230 + ndlLime * 6 + rim * 28 + specLime * 25));

      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.lineTo(d.sx, d.sy);
      ctx.closePath();
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fill();
      ctx.strokeStyle = `rgb(${r},${g},${bl})`;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    // Subtle orbiting micro-motes
    for (const m of motes) {
      const ang = m.angle + t * m.speed;
      const mx = cx + Math.cos(ang) * m.radius * scale * 0.9;
      const my = cy + floatY + (m.yOff + Math.sin(ang * 1.4) * 0.3) * scale * 0.85;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fillStyle = m.lime ? "rgba(214, 255, 69, 0.78)" : "rgba(245, 245, 245, 0.38)";
      ctx.fill();
    }
  }

  if (reducedMotion) {
    renderFrame(0.8);
  } else {
    let start = null;
    function loop(ts) {
      if (!start) start = ts;
      if (isVisible && !document.hidden) {
        renderFrame((ts - start) * 0.001);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
})();

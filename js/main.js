/* Tridon Visual Media — site behavior */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Placeholder images: remove <img>s whose file isn't there yet ---------- */
  $$(".media > img").forEach((img) => {
    const drop = () => img.remove();
    if (img.complete && img.naturalWidth === 0) drop();
    else img.addEventListener("error", drop, { once: true });
  });

  /* ---------- Hero video: hide if the file is missing so the gradient shows ---------- */
  const heroVideo = $(".hero-video");
  if (heroVideo) {
    const src = heroVideo.querySelector("source");
    if (src) src.addEventListener("error", () => heroVideo.remove(), { once: true });
    if (reduceMotion) {
      heroVideo.pause();
    } else {
      // Some browsers block autoplay (Safari in Low Power Mode, data-saver modes).
      // Try now, and again on the visitor's first tap, click or key press, which they allow.
      const tryPlay = () => { if (heroVideo.paused) heroVideo.play().catch(() => {}); };
      tryPlay();
      ["pointerdown", "touchstart", "keydown"].forEach((type) =>
        window.addEventListener(type, tryPlay, { once: true, passive: true })
      );
    }
  }

  /* ---------- Header state on scroll ---------- */
  const header = $(".site-header");
  const mobileBar = $(".mobile-bar");
  const hero = $(".hero");
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 40);
    if (mobileBar) {
      const pastHero = hero ? y > hero.offsetHeight * 0.6 : y > 300;
      mobileBar.classList.toggle("is-visible", pastHero);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = $(".menu-toggle");
  const nav = $("#main-nav");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) setMenu(false);
  });

  /* ---------- Scroll reveal ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Category filters (one group per section) ---------- */
  $$("[data-filter-group]").forEach((group) => {
    const section = group.closest("section") || document;
    const items = $$("[data-filter-items] > *", section);
    const buttons = $$(".filter", group);
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.dataset.filter;
        buttons.forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", String(b === btn));
        });
        items.forEach((item) => {
          const show = f === "all" || item.dataset.category === f;
          item.classList.toggle("is-hidden", !show);
          if (show) item.classList.add("is-visible");
        });
      });
    });
  });

  /* ---------- Media modal: videos + photo lightbox ---------- */
  const modal = $("#reel-modal");
  const frame = $(".reel-frame", modal);
  const mVideo = $("video", modal);
  const mImg = $(".lb-img", modal);
  const caption = $(".reel-caption", modal);
  let lastFocus = null;
  let gallery = [];
  let galleryIndex = 0;

  const showModal = () => {
    lastFocus = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add("is-open"));
    document.body.style.overflow = "hidden";
    $(".reel-close", modal).focus();
  };
  const closeModal = () => {
    modal.classList.remove("is-open");
    mVideo.pause();
    document.body.style.overflow = "";
    setTimeout(() => {
      modal.hidden = true;
      mVideo.removeAttribute("src");
      mVideo.load();
    }, 400);
    if (lastFocus) lastFocus.focus();
  };

  const openVideo = (src, title) => {
    modal.classList.remove("is-photo");
    frame.classList.remove("is-missing");
    caption.textContent = title || "";
    mVideo.onerror = () => frame.classList.add("is-missing");
    mVideo.src = src;
    showModal();
    mVideo.play().catch(() => {});
  };

  const showPhoto = (i) => {
    galleryIndex = (i + gallery.length) % gallery.length;
    const item = gallery[galleryIndex];
    const thumb = $("img", item);
    mImg.src = item.dataset.full;
    mImg.alt = thumb ? thumb.alt : "";
    caption.textContent = `${galleryIndex + 1} / ${gallery.length}`;
  };
  const openPhoto = (item) => {
    gallery = $$(".photo-item:not(.is-hidden)");
    modal.classList.add("is-photo");
    frame.classList.remove("is-missing");
    mVideo.pause();
    showPhoto(gallery.indexOf(item));
    showModal();
  };

  $$("[data-open-reel]").forEach((b) => b.addEventListener("click", () => openVideo(mVideo.dataset.reel, "Showreel")));
  $(".reel-close", modal).addEventListener("click", closeModal);
  $(".lb-prev", modal).addEventListener("click", () => showPhoto(galleryIndex - 1));
  $(".lb-next", modal).addEventListener("click", () => showPhoto(galleryIndex + 1));
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (modal.classList.contains("is-photo")) {
      if (e.key === "ArrowLeft") showPhoto(galleryIndex - 1);
      if (e.key === "ArrowRight") showPhoto(galleryIndex + 1);
    }
  });

  const activate = (el, fn) => {
    el.addEventListener("click", fn);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
    });
  };

  /* ---------- Work cards: hover preview, click for full video ---------- */
  const canHover = window.matchMedia("(hover: hover)").matches;
  $$(".work-card").forEach((card) => {
    const media = $(".media", card);
    const play = document.createElement("span");
    play.className = "play";
    play.setAttribute("aria-hidden", "true");
    media.appendChild(play);

    if (card.dataset.full) activate(card, () => openVideo(card.dataset.full, card.dataset.title));

    const src = card.dataset.video;
    if (!src || !canHover || reduceMotion) return;
    let video = null;
    let broken = false;
    card.addEventListener("mouseenter", () => {
      if (broken) return;
      if (!video) {
        video = document.createElement("video");
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = "auto";
        video.src = src;
        video.addEventListener("error", () => { broken = true; video.remove(); }, { once: true });
        media.appendChild(video);
      }
      video.play().then(() => card.classList.add("is-playing")).catch(() => {});
    });
    card.addEventListener("mouseleave", () => {
      card.classList.remove("is-playing");
      if (video && !broken) video.pause();
    });
  });

  /* ---------- Photo grid: open in lightbox ---------- */
  $$(".photo-item").forEach((item) => activate(item, () => openPhoto(item)));

  /* ---------- Studio background loop: start when it scrolls into view ---------- */
  const studioVideo = $(".studio-video");
  if (studioVideo && !reduceMotion && "IntersectionObserver" in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (!studioVideo.src) studioVideo.src = studioVideo.dataset.src;
          studioVideo.play().catch(() => {});
        } else if (studioVideo.src) {
          studioVideo.pause();
        }
      });
    }, { threshold: 0.2 });
    so.observe(studioVideo);
  }

  /* ---------- Service links prefill the quote form ---------- */
  const form = $("#quote-form");
  const serviceSelect = form ? $("select[name=service]", form) : null;
  $$("[data-service]").forEach((link) => {
    link.addEventListener("click", () => {
      if (!serviceSelect) return;
      const value = link.dataset.service;
      const option = Array.from(serviceSelect.options).find((o) => o.value === value || o.text === value);
      if (option) serviceSelect.value = option.value;
    });
  });

  /* ---------- Quote form ---------- */
  if (form) {
    const status = $(".form-status", form);
    const setStatus = (msg, isError) => {
      status.textContent = msg;
      status.classList.toggle("is-error", !!isError);
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      let firstInvalid = null;
      $$("[required]", form).forEach((field) => {
        const ok = field.checkValidity() && field.value.trim() !== "";
        field.classList.toggle("is-invalid", !ok);
        if (!ok && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        setStatus("Please fill in the highlighted fields.", true);
        firstInvalid.focus();
        return;
      }

      const endpoint = form.dataset.endpoint;
      if (!endpoint) {
        setStatus("The form isn't connected yet. Call 218-370-1624 for a quote.", true);
        return;
      }

      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      setStatus("Sending…");
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        setStatus("Thanks! We'll be in touch with a custom quote.");
      } catch (err) {
        setStatus("Something went wrong. Please call 218-370-1624.", true);
      } finally {
        btn.disabled = false;
      }
    });

    form.addEventListener("input", (e) => {
      if (e.target.classList.contains("is-invalid") && e.target.value.trim()) {
        e.target.classList.remove("is-invalid");
      }
    });
  }

  /* ---------- Hero words: dust particles drifting off the letters (logo look) ---------- */
  const particleWords = $$("[data-particles]");
  const particleHost = particleWords.length ? particleWords[0].closest(".hero-content") : null;
  if (particleHost) {
    const layer = document.createElement("div");
    layer.className = "particle-layer";
    layer.setAttribute("aria-hidden", "true");
    particleHost.appendChild(layer);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rand = (a, b) => a + Math.random() * (b - a);

    const words = particleWords.map((el) => {
      const canvas = document.createElement("canvas");
      layer.appendChild(canvas);
      return { el, canvas, ctx: canvas.getContext("2d"), edge: [], fill: [], specks: [], parts: [] };
    });

    // Rasterise the word off-screen to learn where its letters are, then place static specks.
    const measure = (wd) => {
      const { el, canvas, ctx } = wd;
      let x = 0;
      let y = 0;
      let n = el;
      while (n && n !== particleHost) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const cs = getComputedStyle(el);
      const size = parseFloat(cs.fontSize);
      const pad = { l: size * 0.15, r: size * 0.9, t: size * 0.35, b: size * 0.25 };
      const cw = w + pad.l + pad.r;
      const ch = h + pad.t + pad.b;
      Object.assign(canvas.style, { left: `${x - pad.l}px`, top: `${y - pad.t}px`, width: `${cw}px`, height: `${ch}px` });
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.ceil(w));
      off.height = Math.max(1, Math.ceil(h));
      const o = off.getContext("2d");
      o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in o) o.letterSpacing = cs.letterSpacing;
      const m = o.measureText(el.textContent);
      o.fillStyle = "#fff";
      o.fillText(el.textContent, 0, m.fontBoundingBoxAscent || size * 0.8);
      const data = o.getImageData(0, 0, off.width, off.height).data;
      const at = (px, py) => data[(py * off.width + px) * 4 + 3];
      const step = Math.max(1, Math.round(size / 60));
      wd.edge = [];
      wd.fill = [];
      for (let py = step; py < off.height - step; py += step) {
        for (let px = step; px < off.width - step; px += step) {
          if (at(px, py) < 128) continue;
          const isEdge = at(px + step, py) < 128 || at(px - step, py) < 128 || at(px, py + step) < 128 || at(px, py - step) < 128;
          (isEdge ? wd.edge : wd.fill).push([px + pad.l, py + pad.t]);
        }
      }

      const sc = size / 120;
      wd.specks = [];
      const nSpecks = Math.round(w / 3.5);
      for (let i = 0; i < nSpecks && wd.edge.length; i++) {
        const [ex, ey] = wd.edge[(Math.random() * wd.edge.length) | 0];
        const ang = rand(-Math.PI * 0.6, Math.PI * 0.35); // mostly up and to the right
        const dist = rand(2, size * 0.16);
        wd.specks.push({ x: ex + Math.cos(ang) * dist, y: ey + Math.sin(ang) * dist, r: rand(0.6, 2.2) * sc, a: rand(0.3, 0.85), tw: rand(0, 6.28) });
      }
      Object.assign(wd, { size, w, cw, ch, parts: [] });
    };

    const spawn = (wd) => {
      const pool = Math.random() < 0.75 ? wd.edge : wd.fill;
      if (!pool.length) return;
      // favour the right-hand side so the word "blows away" like the logo
      let pt = pool[(Math.random() * pool.length) | 0];
      const pt2 = pool[(Math.random() * pool.length) | 0];
      if (pt2[0] > pt[0]) pt = pt2;
      const sc = wd.size / 120;
      wd.parts.push({ x: pt[0], y: pt[1], vx: rand(0.15, 1.1) * sc, vy: rand(-0.45, 0.15) * sc, r: rand(0.6, 2.2) * sc, life: 0, max: rand(50, 150), a: rand(0.5, 1) });
    };

    const draw = (animate) => {
      const t = performance.now() / 1000;
      words.forEach((wd) => {
        const { ctx } = wd;
        ctx.clearRect(0, 0, wd.cw, wd.ch);
        ctx.fillStyle = "#fff";
        wd.specks.forEach((p) => {
          ctx.globalAlpha = animate ? p.a * (0.7 + 0.3 * Math.sin(t * 2 + p.tw)) : p.a;
          ctx.fillRect(p.x, p.y, p.r, p.r);
        });
        if (animate) {
          const max = Math.round(wd.w / 2.2);
          for (let i = 0; i < 3 && wd.parts.length < max; i++) spawn(wd);
          wd.parts = wd.parts.filter((p) => {
            p.life += 1;
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 1.01;
            p.vy -= 0.004;
            const k = 1 - p.life / p.max;
            if (k <= 0) return false;
            ctx.globalAlpha = p.a * k;
            ctx.fillRect(p.x, p.y, p.r, p.r);
            return true;
          });
        }
        ctx.globalAlpha = 1;
      });
    };

    let running = false;
    let heroVisible = true;
    let raf = 0;
    const loop = () => { draw(true); raf = requestAnimationFrame(loop); };
    const start = () => {
      if (running || reduceMotion || !heroVisible || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const setup = () => { words.forEach(measure); if (reduceMotion) draw(false); };

    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      setup();
      // wait for the headline's rise-in animation before the dust starts
      setTimeout(() => {
        if ("IntersectionObserver" in window) {
          new IntersectionObserver((entries) => {
            heroVisible = entries[0].isIntersecting;
            if (heroVisible) start(); else stop();
          }).observe(particleHost.closest(".hero") || particleHost);
        }
        start();
      }, 1100);
    });
    let resizeTimer;
    window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(setup, 150); });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();

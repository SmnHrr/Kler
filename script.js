(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  const views = { home: $("#home"), "page-2": $("#page-2"), "page-3": $("#page-3") };
  const titles = {
    home: "Happy Birthday, Kler",
    "page-2": "Hello kler — Happy Birthday",
    "page-3": "Happpyyy happyyy birthday sa’yo kler",
  };
  const routeOf = (hash) => ({ "#/page-2": "page-2", "#/page-3": "page-3" })[hash] || "home";

  let current = null;
  let busy = false;
  let homeScroll = 0;

  /* Canva geometry of each envelope (unrotated size, rotation, width of the exported rotated image) */
  const ENV = {
    white: {
      w: 336.68, h: 255.88, rot: -18.77, bw: 400.5, page: "page-2",
      base: "#dcdcd8", light: "#ebeae7", shade: "#cbcac5", inner: "#b9b8b2",
      paper: "#efeeee", bg: "assets/bg-page2.webp", ink: "#ae2700",
      tint: "rgb(255 244 246 / .55)",
    },
    blue: {
      w: 338.22, h: 257.05, rot: 21.62, bw: 407, page: "page-3",
      base: "#9ccfd6", light: "#aee0e6", shade: "#8bbfc6", inner: "#76a8b0",
      paper: "#dcecef", bg: "assets/bg-page3.webp", ink: "#21445d",
      tint: "rgb(226 240 244 / .55)",
    },
  };

  /* ───────── views ───────── */

  function show(name, { scroll = 0, intro = true } = {}) {
    for (const [key, el] of Object.entries(views)) el.hidden = key !== name;
    root.dataset.view = name;
    document.title = titles[name];
    current = name;
    window.scrollTo({ top: scroll, left: 0, behavior: "instant" });

    if (name === "home") {
      if (intro) playIntro();
      balloons.start();
    } else {
      balloons.stop();
      revealLetter(views[name]);
    }
  }

  function playIntro() {
    const v = views.home;
    v.classList.remove("is-intro");
    void v.offsetWidth;
    v.classList.add("is-intro");
  }

  let lineObserver = null;
  function revealLetter(view) {
    lineObserver?.disconnect();
    const lines = $$(".ln", view);
    lines.forEach((ln) => ln.classList.remove("is-in"));
    lineObserver = new IntersectionObserver(
      (entries) => {
        const entering = entries.filter((e) => e.isIntersecting).map((e) => e.target);
        entering.sort((a, b) => lines.indexOf(a) - lines.indexOf(b));
        entering.forEach((ln, i) => {
          ln.style.setProperty("--i", i);
          ln.classList.add("is-in");
          lineObserver.unobserve(ln);
        });
      },
      { rootMargin: "0px 0px -4% 0px" }
    );
    requestAnimationFrame(() => lines.forEach((ln) => lineObserver.observe(ln)));
  }

  function sync() {
    const r = routeOf(location.hash);
    if (r !== current && !busy) show(r, { scroll: r === "home" ? homeScroll : 0 });
  }
  addEventListener("popstate", sync);
  addEventListener("hashchange", sync);

  /* ───────── page 1 → envelope opening ───────── */

  $$(".env").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (busy) return;
      openEnvelope(a);
    })
  );

  async function openEnvelope(anchor) {
    const cfg = ENV[anchor.dataset.env];
    homeScroll = window.scrollY;

    if (reduceMotion.matches) {
      history.pushState(null, "", `#/${cfg.page}`);
      show(cfg.page);
      return;
    }

    busy = true;
    const img = $("img", anchor);
    const r = img.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;
    const px = r.width / cfg.bw;
    const W = cfg.w * px, H = cfg.h * px;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

    const S = Math.max(Math.min((vw * 0.82) / W, (vh * 0.64) / (H * 1.5), 3), 1);
    const tx = vw / 2 - cx;
    const ty = vh / 2 + H * S * 0.27 - cy;
    const tile = vw < 760 ? 1100 : Math.min(vw, 1600);

    const overlay = document.createElement("div");
    overlay.className = "opening";
    overlay.style.cssText = `--shade-tint:${cfg.tint};--base:${cfg.base};--light:${cfg.light};--shade:${cfg.shade};--inner:${cfg.inner};--paper-color:${cfg.paper};--paper-img:url("${cfg.bg}");--ink:${cfg.ink};--paper-tile:${tile / S}px`;
    overlay.innerHTML = `
      <div class="opening__shade"></div>
      <div class="env3d" style="left:${cx - W / 2}px;top:${cy - H / 2}px;width:${W}px;height:${H}px;transform:rotate(${cfg.rot}deg)">
        <div class="env3d__shadow"></div>
        <div class="env3d__body">
          <div class="env3d__back"></div>
          <div class="env3d__paper"><div class="env3d__mini"></div></div>
          <svg class="env3d__front" viewBox="0 0 1000 760" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0 L500 430 L1000 0 L1000 760 L0 760 Z" fill="var(--base)"/>
            <path d="M0 0 L470 408 L0 760 Z" fill="var(--light)" opacity=".7"/>
            <path d="M1000 0 L530 408 L1000 760 Z" fill="var(--light)" opacity=".45"/>
            <path d="M0 760 L500 372 L1000 760 Z" fill="var(--base)"/>
            <path d="M0 760 L500 372 L1000 760" fill="none" stroke="rgb(0 0 0 / .07)" stroke-width="5"/>
          </svg>
          <div class="env3d__flap">
            <div class="flap-face flap-face--front"></div>
            <div class="flap-face flap-face--back"></div>
          </div>
        </div>
        <img class="env3d__skin" src="${img.currentSrc || img.src}" alt=""
             style="width:${r.width}px;height:${r.height}px;left:${(W - r.width) / 2}px;top:${(H - r.height) / 2}px;transform:rotate(${-cfg.rot}deg)">
      </div>`;
    overlay.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
    overlay.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    document.body.append(overlay);

    const env = $(".env3d", overlay);
    const shade = $(".opening__shade", overlay);
    const skin = $(".env3d__skin", overlay);
    const flap = $(".env3d__flap", overlay);
    const paper = $(".env3d__paper", overlay);
    buildMiniLetter($(".env3d__mini", overlay), views[cfg.page], W * 0.87);
    anchor.classList.add("is-opening");

    // 1 · lift the envelope to the centre, straighten it, swap the photo for the 3D envelope
    shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: "forwards" });
    skin.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 560, fill: "forwards" });
    await env.animate(
      [
        { transform: `translate(0,0) rotate(${cfg.rot}deg) scale(1)` },
        { transform: `translate(${tx * 0.55}px,${ty * 0.55 - 30}px) rotate(${cfg.rot * 0.35}deg) scale(${1 + (S - 1) * 0.6})`, offset: 0.55 },
        { transform: `translate(${tx}px,${ty}px) rotate(0deg) scale(${S})` },
      ],
      { duration: 820, easing: "cubic-bezier(.3,.7,.2,1)", fill: "forwards" }
    ).finished;

    // 2 · flap opens
    const flapAnim = flap.animate(
      [{ transform: "rotateX(0deg)" }, { transform: "rotateX(180deg)" }],
      { duration: 560, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" }
    );
    setTimeout(() => {
      flap.style.zIndex = 1;
      const fr = flap.getBoundingClientRect();
      confetti(fr.left + fr.width / 2, fr.top + 4, Math.max(W * S, 200));
    }, 280);
    await flapAnim.finished;

    // 3 · letter slides out
    await paper.animate(
      [{ transform: "translateY(0)" }, { transform: `translateY(${-H * 0.66}px)` }],
      { duration: 700, easing: "cubic-bezier(.3,.6,.2,1)", fill: "forwards" }
    ).finished;
    await wait(160);

    // 4 · the letter becomes the page
    const pr = paper.getBoundingClientRect();
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.style.cssText = `--paper-color:${cfg.paper};--paper-img:url("${cfg.bg}")`;
    document.body.append(sheet);
    const inset = (t, rgt, b, l, rad) => `inset(${t}px ${rgt}px ${b}px ${l}px round ${rad}px)`;
    env.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 120, fill: "forwards" });
    await sheet.animate(
      [
        { clipPath: inset(pr.top, vw - pr.right, vh - pr.bottom, pr.left, 6), opacity: 0.4 },
        { opacity: 1, offset: 0.15 },
        { clipPath: inset(0, 0, 0, 0, 0), opacity: 1 },
      ],
      { duration: 700, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }
    ).finished;

    // 5 · swap views underneath and dissolve the sheet
    history.pushState(null, "", `#/${cfg.page}`);
    show(cfg.page);
    overlay.remove();
    anchor.classList.remove("is-opening");
    await sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: "forwards" }).finished;
    sheet.remove();
    busy = false;
  }

  /* miniature of the real letter, laid out with the same proportions as the page */
  function buildMiniLetter(box, view, paperW) {
    const u = paperW / 1366;
    const rows = [];
    $$(".letter p", view).forEach((p, i) => {
      if (i) rows.push("");
      if (p.classList.contains("gap-2")) rows.push("");
      $$(".ln", p).forEach((ln) => rows.push(ln.textContent.trimEnd()));
    });
    box.style.cssText = `left:${74.8 * u}px;top:${189.6 * u}px;font-size:${32.2 * u}px;line-height:${43.6 * u}px;letter-spacing:${-1.79 * u}px`;
    box.innerHTML = rows.slice(0, 16).map((t) => `<span>${t ? escapeHTML(t) : "&nbsp;"}</span>`).join("");
  }

  const escapeHTML = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const CONFETTI = ["#d47e8c", "#fe6767", "#f9d77e", "#a6dde4", "#fefbf8", "#86afcb", "#f3a7b4"];
  function confetti(x, y, spread) {
    for (let i = 0; i < 28; i++) {
      const c = document.createElement("div");
      c.className = "confetti";
      c.style.left = `${x}px`;
      c.style.top = `${y}px`;
      c.style.background = pick(CONFETTI);
      if (Math.random() < 0.35) c.style.borderRadius = "50%";
      document.body.append(c);
      const dx = rand(-0.6, 0.6) * spread;
      const up = rand(0.25, 0.6) * spread;
      const spin = rand(-540, 540);
      c.animate(
        [
          { transform: "translate(-50%,-50%) rotate(0) scale(.4)", opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% - ${up}px)) rotate(${spin / 2}deg) scale(1)`, opacity: 1, offset: 0.35 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${up * 0.6}px)) rotate(${spin}deg) scale(.9)`, opacity: 0 },
        ],
        { duration: rand(1100, 1700), easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" }
      ).finished.then(() => c.remove());
    }
  }

  /* ───────── pages 2 & 3 → page 1 ───────── */

  $$(".back").forEach((a) =>
    a.addEventListener("click", async (e) => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      const view = views[current];
      if (!reduceMotion.matches) {
        view.classList.add("is-leaving");
        await wait(420);
        view.classList.remove("is-leaving");
      }
      history.pushState(null, "", "#/");
      show("home", { scroll: homeScroll });
      views.home.classList.add("is-entering");
      setTimeout(() => views.home.classList.remove("is-entering"), 520);
      busy = false;
    })
  );

  /* ───────── balloons ───────── */

  const balloons = (() => {
    const layer = $(".balloons");
    const COLORS = ["#d47e8c", "#fe6767", "#f3a7b4", "#a6dde4", "#ebeae7", "#f9d77e", "#86afcb"];
    const MAX = 18;
    let timer = null;
    let alive = 0;
    let uid = 0;

    const mix = (hex, to, t) => {
      const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
      const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
      return `rgb(${ch(16)} ${ch(8)} ${ch(0)})`;
    };

    const svg = (c, id) => `
      <svg viewBox="0 0 100 205" aria-hidden="true">
        <defs><radialGradient id="${id}" cx="34%" cy="28%" r="78%">
          <stop offset="0" stop-color="${mix(c, "#ffffff", 0.45)}"/>
          <stop offset=".55" stop-color="${c}"/>
          <stop offset="1" stop-color="${mix(c, "#5a1f2a", 0.28)}"/>
        </radialGradient></defs>
        <path d="M50 122 C46 140 58 152 50 167 C43 180 55 192 50 205" fill="none" stroke="rgb(110 70 80 / .55)" stroke-width="1.3"/>
        <path d="M50 2 C80 2 97 27 97 54 C97 85 73 111 53 117 L47 117 C27 111 3 85 3 54 C3 27 20 2 50 2 Z" fill="url(#${id})"/>
        <path d="M44.5 116 L55.5 116 L57.5 123 Q50 126.5 42.5 123 Z" fill="${mix(c, "#5a1f2a", 0.2)}"/>
        <ellipse cx="31" cy="35" rx="8.5" ry="17" transform="rotate(-24 31 35)" fill="#fff" opacity=".42"/>
      </svg>`;

    function spawn(delay = 0) {
      if (alive >= MAX || document.hidden) return;
      const b = document.createElement("div");
      const vw = innerWidth, vh = innerHeight;
      const base = Math.min(Math.max(vw * 0.05, 38), 86);
      const size = base * rand(0.7, 1.35);
      b.className = "balloon";
      b.style.cssText = [
        `--x:${rand(-3, 95)}%`,
        `--size:${size}px`,
        `--dur:${(rand(10, 16) * (vh + size * 2)) / 900}s`,
        `--delay:${delay}s`,
        `--sway:${rand(8, 26)}px`,
        `--tilt:${rand(3, 8)}deg`,
        `--sway-dur:${rand(2.2, 3.8)}s`,
        `--alpha:${rand(0.82, 1)}`,
        `z-index:${Math.round(size)}`,
      ].join(";");
      b.innerHTML = `<span class="balloon__sway">${svg(pick(COLORS), `bl${++uid}`)}</span>`;
      b.addEventListener("animationend", (e) => {
        if (e.animationName !== "balloon-rise") return;
        b.remove();
        alive--;
      });
      layer.append(b);
      alive++;
    }

    return {
      start() {
        if (timer || reduceMotion.matches) return;
        for (let i = 0; i < 10; i++) spawn(i * 0.28 + rand(0, 0.2));
        timer = setInterval(() => spawn(), 1300);
      },
      stop() {
        clearInterval(timer);
        timer = null;
        layer.replaceChildren();
        alive = 0;
      },
    };
  })();

  /* ───────── gentle pointer parallax on page 1 decorations ───────── */

  if (matchMedia("(pointer: fine)").matches) {
    const items = $$("[data-parallax]");
    let raf = 0, mx = 0, my = 0;
    addEventListener("pointermove", (e) => {
      if (current !== "home" || reduceMotion.matches) return;
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        for (const el of items) {
          const k = parseFloat(el.dataset.parallax);
          el.style.translate = `${mx * k * 8}px ${my * k * 8}px`;
        }
      });
    });
  }

  /* ───────── boot ───────── */

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  show(routeOf(location.hash));
})();

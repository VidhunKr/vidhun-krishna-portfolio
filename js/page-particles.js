/**
 * Soft white page particles — float + scroll parallax
 * Clean MVP-style dots (white only, no rainbow)
 */
(function () {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  const saveData = navigator.connection && navigator.connection.saveData;
  if (saveData) return;

  const host = document.querySelector(".page-ambient");
  if (!host) return;

  const canvas = document.createElement("canvas");
  canvas.className = "page-ambient__particles";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
  if (!ctx) return;

  const narrow = window.matchMedia("(max-width: 767px)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mobileLite = narrow || coarse || cores <= 4;
  const DPR = Math.min(window.devicePixelRatio || 1, mobileLite ? 1.25 : 1.5);
  const COUNT = mobileLite ? 16 : 28;

  let w = 0;
  let h = 0;
  let scrollY = 0;
  let targetScroll = 0;
  let visible = true;
  let rafId = 0;
  let lastT = performance.now();

  const particles = Array.from({ length: COUNT }, () => spawn());

  function spawn() {
    return {
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.4,
      glow: 4 + Math.random() * 8,
      a: 0.12 + Math.random() * 0.22,
      driftX: (Math.random() - 0.5) * 0.01,
      driftY: (Math.random() - 0.5) * 0.008,
      depth: 0.2 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.45,
    };
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * DPR);
    canvas.height = Math.floor(h * DPR);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function readScroll() {
    const lenis = window.__lenis;
    targetScroll = typeof lenis?.scroll === "number" ? lenis.scroll : window.scrollY || 0;
  }

  function draw(now) {
    rafId = 0;
    if (!visible || document.hidden) return;

    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    scrollY += (targetScroll - scrollY) * 0.08;

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += dt * p.speed;
      p.x += p.driftX * dt;
      p.y += p.driftY * dt;

      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
      if (p.y < -0.05) p.y = 1.05;
      if (p.y > 1.05) p.y = -0.05;

      const parallax = (scrollY * p.depth * 0.1) % (h + 80);
      const x = p.x * w + Math.sin(p.phase) * 8 * p.depth;
      const y = p.y * h + Math.cos(p.phase * 0.85) * 6 * p.depth - parallax * 0.3;
      const pulse = 0.8 + 0.2 * Math.sin(p.phase * 1.2);
      const alpha = p.a * pulse;

      const grd = ctx.createRadialGradient(x, y, 0, x, y, p.glow);
      grd.addColorStop(0, `rgba(255,255,255,${alpha})`);
      grd.addColorStop(0.4, `rgba(230,238,255,${alpha * 0.28})`);
      grd.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(x, y, p.glow, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, alpha + 0.2)})`;
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(draw);
  }

  function start() {
    if (rafId || !visible) return;
    lastT = performance.now();
    rafId = requestAnimationFrame(draw);
  }

  function stop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  resize();
  readScroll();
  start();

  window.addEventListener("resize", () => {
    resize();
    readScroll();
  }, { passive: true });

  window.addEventListener("scroll", () => {
    readScroll();
    if (!rafId && visible) start();
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else {
      visible = true;
      start();
    }
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting !== false;
      if (visible) start();
      else stop();
    }, { threshold: 0 }).observe(host);
  }
})();

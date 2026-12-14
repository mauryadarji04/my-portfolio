(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Navigation ---------- */
  const menuBtn = $('.menu-toggle');
  const nav = $('#site-nav');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('is-open', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Sky: one day from dawn to night, driven by scroll ---------- */
  const sections = $$('main > section');
  const sunEl = $('.sun');
  const moonEl = $('.moon');
  const clockEl = $('#clock');
  const root = document.documentElement;
  const trail = $('#trail');
  const stops = trail ? $$('.stop', trail) : [];
  const clockKeys = [[0, 350], [0.5, 380], [1.5, 660], [2.5, 990], [3.5, 1170], [4.5, 1320], [5.5, 1430], [6, 1439]];

  const clockMinutes = (t) => {
    for (let i = 1; i < clockKeys.length; i++) {
      if (t <= clockKeys[i][0]) {
        const [t0, m0] = clockKeys[i - 1], [t1, m1] = clockKeys[i];
        return m0 + (m1 - m0) * ((t - t0) / (t1 - t0));
      }
    }
    return clockKeys[clockKeys.length - 1][1];
  };
  const fmtClock = (min) => {
    const h24 = Math.floor(min / 60) % 24;
    const m = Math.floor(min % 60);
    const h = h24 % 12 || 12;
    return `${h}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'am' : 'pm'}`;
  };

  let lastSky = '';
  let lastClock = '';
  const updateSky = () => {
    const vh = window.innerHeight;
    const center = vh * 0.5;
    let idx = 0, frac = 0;
    for (let i = 0; i < sections.length; i++) {
      const r = sections[i].getBoundingClientRect();
      if (r.top <= center) { idx = i; frac = clamp((center - r.top) / Math.max(1, r.height)); }
    }
    const t = idx + frac;
    const sky = sections[idx].dataset.sky;
    if (sky !== lastSky) { document.body.dataset.sky = sky; lastSky = sky; }

    // sun: rises, crosses, sets near the start of the projects section
    const s = clamp((t - 0.1) / 3.3);
    const sunX = 10 + 80 * s;
    const sunY = 100 - 92 * Math.sin(Math.PI * s);
    sunEl.style.left = sunX + '%';
    sunEl.style.top = sunY + '%';
    root.style.setProperty('--sun-o', String(1 - smooth((s - 0.88) / 0.12)));

    // moon: rises on the right once the sun is down
    const m = clamp((t - 3.0) / 2.6);
    moonEl.style.left = (93 + 0 * m) + '%';
    moonEl.style.top = (106 - 90 * Math.sin(m * Math.PI / 2)) + '%';
    root.style.setProperty('--moon-o', String(smooth((t - 3.4) / 0.7)));

    const night = smooth((t - 3.0) / 1.0);
    const dawn = clamp(1 - t / 1.3) * 0.7;
    const dusk = clamp(1 - Math.abs(t - 3.2) / 0.9);
    root.style.setProperty('--night', night.toFixed(3));
    root.style.setProperty('--glow', Math.max(dawn, dusk).toFixed(3));
    starsNight = night;

    const label = fmtClock(clockMinutes(t));
    if (label !== lastClock) { clockEl.textContent = label; lastClock = label; }

    // hackathon trail: draw the line as you pass each stop
    if (trail) {
      const tr = trail.getBoundingClientRect();
      const ref = vh * 0.6;
      trail.style.setProperty('--fill', clamp(ref - tr.top, 0, tr.height).toFixed(1) + 'px');
      stops.forEach((st) => st.classList.toggle('passed', st.getBoundingClientRect().top + 38 <= ref));
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; updateSky(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- Stars ---------- */
  const starCanvas = $('#stars');
  const sctx = starCanvas.getContext('2d');
  let starsNight = 0;
  let stars = [];
  const sizeStars = () => {
    starCanvas.width = window.innerWidth;
    starCanvas.height = window.innerHeight;
    const count = Math.round((window.innerWidth * window.innerHeight) / 7000);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * starCanvas.width,
      y: Math.random() * starCanvas.height * 0.85,
      r: Math.random() * 1.3 + 0.3,
      p: Math.random() * 6.28,
      sp: 0.0006 + Math.random() * 0.0016
    }));
    drawStars(0);
  };
  const drawStars = (time) => {
    sctx.clearRect(0, 0, starCanvas.width, starCanvas.height);
    for (const st of stars) {
      const a = reduceMotion ? 0.8 : 0.45 + 0.55 * Math.sin(time * st.sp + st.p);
      sctx.globalAlpha = Math.max(0.1, a);
      sctx.fillStyle = '#fff';
      sctx.beginPath();
      sctx.arc(st.x, st.y, st.r, 0, 6.283);
      sctx.fill();
    }
    sctx.globalAlpha = 1;
  };
  sizeStars();
  window.addEventListener('resize', sizeStars);
  if (!reduceMotion) {
    let lastDraw = 0;
    const starLoop = (time) => {
      if (starsNight > 0.03 && time - lastDraw > 50 && !document.hidden) { drawStars(time); lastDraw = time; }
      requestAnimationFrame(starLoop);
    };
    requestAnimationFrame(starLoop);
  }

  /* ---------- Portrait: particles that scatter under the cursor ---------- */
  const portrait = $('#portrait');
  const pCanvas = $('#portrait-canvas');
  const hint = $('#hint');

  const initPortrait = () => {
    const data = window.PORTRAIT;
    if (!data || reduceMotion || !pCanvas.getContext) return;
    const ctx = pCanvas.getContext('2d');
    const bin = atob(data.data);
    const N = data.count;
    const hx = new Float32Array(N), hy = new Float32Array(N);
    const x = new Float32Array(N), y = new Float32Array(N);
    const vx = new Float32Array(N), vy = new Float32Array(N);
    const depth = new Float32Array(N), r1 = new Float32Array(N), r2 = new Float32Array(N);
    const rgb = new Uint32Array(N);
    const gc = new Uint16Array(N), gr = new Uint16Array(N);
    for (let i = 0; i < N; i++) {
      const o = i * 5;
      gc[i] = bin.charCodeAt(o); gr[i] = bin.charCodeAt(o + 1);
      const R = bin.charCodeAt(o + 2), G = bin.charCodeAt(o + 3), B = bin.charCodeAt(o + 4);
      rgb[i] = (B << 16) | (G << 8) | R;
      depth[i] = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
      r1[i] = Math.random(); r2[i] = Math.random();
    }

    let W = 0, H = 0, dpr = 1, cellX = 1, cellY = 1, img, buf, size = 2;
    const layout = (scatter) => {
      const rect = portrait.getBoundingClientRect();
      W = rect.width; H = rect.height;
      if (!W) return;
      dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2);
      pCanvas.width = Math.round(W * dpr); pCanvas.height = Math.round(H * dpr);
      img = ctx.createImageData(pCanvas.width, pCanvas.height);
      buf = new Uint32Array(img.data.buffer);
      cellX = W / data.cols; cellY = H / data.rows;
      size = Math.max(2, Math.round(cellX * dpr * 0.95));
      for (let i = 0; i < N; i++) {
        hx[i] = (gc[i] + 0.5) * cellX; hy[i] = (gr[i] + 0.5) * cellY;
        if (scatter) {
          const a = Math.random() * 6.283, d = 80 + Math.random() * 420;
          x[i] = hx[i] + Math.cos(a) * d; y[i] = hy[i] + Math.sin(a) * d + 120;
        }
      }
    };
    layout(true);
    portrait.classList.add('live');

    let mx = -9999, my = -9999, nx = 0, ny = 0, blast = 0, bx = 0, by = 0;
    const toLocal = (e) => {
      const rect = portrait.getBoundingClientRect();
      mx = e.clientX - rect.left; my = e.clientY - rect.top;
      nx = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
      ny = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1);
    };
    window.addEventListener('pointermove', (e) => { toLocal(e); });
    document.addEventListener('pointerleave', () => { mx = my = -9999; });
    let hintDone = false;
    portrait.addEventListener('pointerdown', (e) => {
      toLocal(e); bx = mx; by = my; blast = 1;
      if (!hintDone) { hintDone = true; hint.textContent = 'Give it a moment, it finds its way back.'; }
    });
    window.addEventListener('resize', () => layout(false));

    let visible = true;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: '120px' }).observe(portrait);

    const frame = (time) => {
      requestAnimationFrame(frame);
      if (!visible || document.hidden || !W) return;
      const scrollK = clamp(window.scrollY / (window.innerHeight * 0.85));
      const dis = scrollK * scrollK * 1.4;
      const R = Math.max(70, W * 0.2), R2 = R * R;
      const BR = R * 2.3, BR2 = BR * BR;
      const alpha = Math.round(255 * (1 - clamp(scrollK * 1.1) * 0.95));
      buf.fill(0);
      const cw = pCanvas.width, ch = pCanvas.height;
      for (let i = 0; i < N; i++) {
        const dp = depth[i];
        let tx = hx[i] + nx * (dp - 0.45) * 26 + Math.sin(time * 0.0011 + r1[i] * 6.283) * 0.7;
        let ty = hy[i] + ny * (dp - 0.45) * 18 + Math.cos(time * 0.0009 + r2[i] * 6.283) * 0.7;
        tx += dis * (0.3 + r1[i]) * 340;
        ty -= dis * (0.2 + r2[i]) * 260;
        let ax = (tx - x[i]) * 0.055, ay = (ty - y[i]) * 0.055;
        const dx = x[i] - mx, dy = y[i] - my, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          const d = Math.sqrt(d2), f = (1 - d / R); const k = f * f * 7 / d;
          ax += dx * k; ay += dy * k;
        }
        if (blast > 0.02) {
          const ex = x[i] - bx, ey = y[i] - by, e2 = ex * ex + ey * ey;
          if (e2 < BR2 && e2 > 0.01) {
            const d = Math.sqrt(e2), f = 1 - d / BR; const k = f * blast * 38 / d;
            ax += ex * k * (0.6 + r1[i]); ay += ey * k * (0.6 + r2[i]);
          }
        }
        vx[i] = (vx[i] + ax) * 0.84; vy[i] = (vy[i] + ay) * 0.84;
        x[i] += vx[i]; y[i] += vy[i];
        const px = Math.round(x[i] * dpr - size / 2), py = Math.round(y[i] * dpr - size / 2);
        if (px < 0 || py < 0 || px + size > cw || py + size > ch) continue;
        const col = ((alpha << 24) | rgb[i]) >>> 0;
        for (let yy = 0; yy < size; yy++) {
          const row = (py + yy) * cw + px;
          for (let xx = 0; xx < size; xx++) buf[row + xx] = col;
        }
      }
      blast *= 0.82;
      ctx.putImageData(img, 0, 0);
    };
    requestAnimationFrame(frame);
  };
  initPortrait();

  /* ---------- Hackathon cards: one open at a time ---------- */
  const hacks = $$('.hack');
  hacks.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) hacks.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- Count-up for the facts ---------- */
  const counters = $$('[data-count]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        co.unobserve(en.target);
        const el = en.target, end = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || '0', 10);
        const t0 = performance.now(), dur = 1300;
        const step = (now) => {
          const k = clamp((now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
          el.textContent = (end * e).toFixed(dec);
          if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = (0).toFixed(dec);
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  }

  /* ---------- Project pillar ---------- */
  const stage = $('#stage');
  const ring = $('#ring');
  const tiles = $$('.tile', ring);
  const dossiers = $$('.dossier');
  const counterNow = $('#counter-now');
  const n = tiles.length;
  const step = 360 / n;
  let radius = 300, rot = 0, target = 0, active = 0, raf = 0;
  let dragging = false, startX = 0, startRot = 0, moved = false, samples = [];

  const mod = (a, b) => ((a % b) + b) % b;
  const angDiff = (a, b) => mod(a - b + 180, 360) - 180;

  const layoutRing = () => {
    const tw = tiles[0].offsetWidth || 300;
    radius = (tw / 2) / Math.tan(Math.PI / n) + 36;
    tiles.forEach((t, i) => { t.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`; });
    render();
  };
  const render = () => {
    ring.style.transform = `translateZ(${-radius}px) rotateY(${-rot}deg)`;
    tiles.forEach((t, i) => {
      const a = Math.abs(angDiff(i * step, rot));
      t.style.opacity = a > 100 ? 0 : (1 - a / 165).toFixed(3);
      t.style.filter = `brightness(${(1 - Math.min(a, 90) / 190).toFixed(3)})`;
      t.style.pointerEvents = a > 100 ? 'none' : 'auto';
    });
  };
  const setActive = (i) => {
    if (i === active) return;
    active = i;
    tiles.forEach((t, k) => {
      t.tabIndex = k === i ? 0 : -1;
      if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    dossiers.forEach((d, k) => { d.hidden = k !== i; });
    counterNow.textContent = String(i + 1);
  };
  const loop = () => {
    const diff = target - rot;
    if (Math.abs(diff) < 0.03) { rot = target; render(); raf = 0; return; }
    rot += diff * 0.13;
    render();
    raf = requestAnimationFrame(loop);
  };
  const goTo = (t) => {
    target = t;
    setActive(mod(Math.round(target / step), n));
    if (reduceMotion) { rot = target; render(); return; }
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const go = (dir) => goTo(Math.round(target / step) * step + dir * step);

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true; moved = false; startX = e.clientX; startRot = rot;
    samples = [{ x: e.clientX, t: performance.now() }];
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) { moved = true; try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
    if (!moved) return;
    rot = startRot - (dx / radius) * (180 / Math.PI);
    target = rot;
    samples.push({ x: e.clientX, t: performance.now() });
    if (samples.length > 6) samples.shift();
    setActive(mod(Math.round(rot / step), n));
    render();
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    if (moved) {
      const a = samples[0], b = samples[samples.length - 1];
      const v = b && a && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0; // px per ms
      const projected = rot - (v * 260 / radius) * (180 / Math.PI);
      goTo(Math.round(projected / step) * step);
      setTimeout(() => { moved = false; }, 0);
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  tiles.forEach((t, i) => t.addEventListener('click', () => {
    if (moved) return;
    if (i === active) { dossiers[i].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); return; }
    goTo(target + angDiff(i * step, target));
  }));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  $('#next').addEventListener('click', () => go(1));
  $('#prev').addEventListener('click', () => go(-1));
  window.addEventListener('resize', layoutRing);

  tiles.forEach((t, k) => { t.tabIndex = k === 0 ? 0 : -1; });
  tiles[0].setAttribute('aria-current', 'true');
  layoutRing();
  if (!reduceMotion && 'IntersectionObserver' in window) {
    rot = -step * 1.2; render();
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { io.disconnect(); if (!dragging) { target = 0; if (!raf) raf = requestAnimationFrame(loop); } }
    }, { threshold: 0.35 });
    io.observe(stage);
  }

  /* ---------- Copy email ---------- */
  const toast = $('#toast');
  let toastTimer = 0;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  };
  $('#copy-mail').addEventListener('click', async () => {
    const mail = $('.mail').textContent.trim();
    try {
      await navigator.clipboard.writeText(mail);
      showToast('Email address copied');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = mail; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_e) { /* ignore */ }
      ta.remove();
      showToast(ok ? 'Email address copied' : 'Copy failed. Select the address and copy it by hand.');
    }
  });

  updateSky();
})();

/* ============================================================
   UI ENHANCEMENTS — appended
   ============================================================ */
(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clampV = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Scroll progress bar ---------- */
  const bar = document.createElement('div');
  bar.className = 'scroll-bar';
  document.body.prepend(bar);
  const updateBar = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? clampV(window.scrollY / max) * 100 : 0) + '%';
  };
  window.addEventListener('scroll', updateBar, { passive: true });
  updateBar();

  /* ---------- Custom cursor ---------- */
  const isFine = window.matchMedia('(pointer: fine)').matches;
  if (isFine && !reduceMotion) {
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cur-dot';
    ring.className = 'cur-ring';
    document.body.append(dot, ring);

    let cx = -200, cy = -200, rx = -200, ry = -200;
    let rafCur = 0;

    window.addEventListener('pointermove', (e) => {
      cx = e.clientX; cy = e.clientY;
      dot.style.left = cx + 'px';
      dot.style.top  = cy + 'px';
      if (!rafCur) rafCur = requestAnimationFrame(movRing);
    });

    const movRing = () => {
      rafCur = 0;
      rx += (cx - rx) * 0.14;
      ry += (cy - ry) * 0.14;
      ring.style.left = rx + 'px';
      ring.style.top  = ry + 'px';
      if (Math.abs(cx - rx) > 0.4 || Math.abs(cy - ry) > 0.4) rafCur = requestAnimationFrame(movRing);
    };

    const interactSel = 'a, button, [role="button"], summary, .tile, .round, .mark, .ext, .mail, label, input, textarea';
    document.addEventListener('pointerover', (e) => {
      const on = e.target.closest(interactSel);
      dot.classList.toggle('on-interactive', !!on);
      ring.classList.toggle('on-interactive', !!on);
    });
    document.addEventListener('pointerdown', () => {
      dot.classList.add('clicking');
      ring.classList.add('clicking');
    });
    document.addEventListener('pointerup', () => {
      dot.classList.remove('clicking');
      ring.classList.remove('clicking');
    });
    document.addEventListener('pointerleave', () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    });
    document.addEventListener('pointerenter', () => {
      dot.style.opacity = '';
      ring.style.opacity = '';
    });
  }

  /* ---------- Section reveal (IntersectionObserver) ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    // Mark elements we want to reveal
    const revealTargets = [
      '.about-grid',
      '.facts',
      '.tools',
      '.reflection',
      '.carry',
      '.section-head',
      '.role',
      '.contact .display',
      '.contact-copy',
      '.mail-row',
      '.links',
    ];
    revealTargets.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (!el.closest('.hero')) el.classList.add('reveal');
      });
    });

    // Stagger the facts row children
    const factsEl = document.querySelector('.facts');
    if (factsEl) { factsEl.classList.remove('reveal'); factsEl.classList.add('reveal-stagger'); }

    // Stagger carry-grid children
    const carryGrid = document.querySelector('.carry-grid');
    if (carryGrid) { carryGrid.classList.remove('reveal'); carryGrid.classList.add('reveal-stagger'); }

    const ro = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          ro.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.reveal, .reveal-stagger').forEach((el) => ro.observe(el));
  }

  /* ---------- Stat spring pop after count-up finishes ---------- */
  if (!reduceMotion) {
    const counters = document.querySelectorAll('[data-count]');
    counters.forEach((el) => {
      // Watch for textContent change settling — use a MutationObserver
      let popTimer = 0;
      const mo = new MutationObserver(() => {
        clearTimeout(popTimer);
        popTimer = setTimeout(() => {
          el.classList.remove('stat-pop');
          void el.offsetWidth; // reflow to restart
          el.classList.add('stat-pop');
          mo.disconnect();
        }, 80);
      });
      mo.observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ---------- Hack card 3-D tilt ---------- */
  if (!reduceMotion) {
    document.querySelectorAll('.hack').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width  - 0.5) * 2;
        const ny = ((e.clientY - r.top)  / r.height - 0.5) * 2;
        card.style.transform = `perspective(700px) rotateY(${nx * 5}deg) rotateX(${-ny * 4}deg) translateZ(4px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ---------- Magnetic contact buttons ---------- */
  if (!reduceMotion) {
    document.querySelectorAll('.mail-row .btn, .links a').forEach((el) => {
      el.classList.add('mag-btn');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width  / 2)) * 0.28;
        const dy = (e.clientY - (r.top  + r.height / 2)) * 0.28;
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    });
  }

})();

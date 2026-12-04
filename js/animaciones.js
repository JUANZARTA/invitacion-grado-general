/* ============================================================
   ANIMACIONES AL HACER SCROLL — GSAP 3.12.5 + ScrollTrigger
   Interruptor: pon false para desactivar todo (la invitación queda
   estática y completa, como antes).
   ============================================================ */
const ANIMACIONES_ACTIVAS = true;

(function () {
  'use strict';
  // Cualquier salida temprana también quita la pantalla de apertura (js/escenas.js)
  const FX = window.XVFx || null;
  const bail = () => { if (FX) FX.skipIntro(); };
  if (!ANIMACIONES_ACTIVAS) return bail();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return bail();   // todo visible, sin animar
  if (!window.gsap || !window.ScrollTrigger) return bail();                           // CDN caído: sin animaciones
  if (performance.now() > 6000) return bail();                                        // CDN llegó tarde: no re-animar

  const root = document.documentElement;
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const conn = navigator.connection || {};
  const lowEnd = !!conn.saveData ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  const lite = mobile || lowEnd;
  const D = mobile ? 0.72 : 1;               // duraciones más cortas en celular

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const touched = new Set();                 // para restaurar todo si algo falla

  /* Anima elementos (desde -> hasta) al entrar en pantalla, una sola vez.
     El estado inicial oculto lo pone GSAP (inline), nunca el CSS. */
  const CLEAR = 'transform,opacity,willChange,filter,clipPath';
  function reveal(targets, from, to, trigger, opts) {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return null;
    opts = opts || {};
    els.forEach(e => { touched.add(e); e.style.transition = 'none'; });
    return gsap.fromTo(els, from, Object.assign({
      duration: 0.9 * D, ease: 'power3.out', overwrite: 'auto'
    }, to, {
      scrollTrigger: { trigger: trigger || els[0], start: opts.start || 'top 86%', once: true },
      onStart() { els.forEach(e => { e.style.willChange = 'transform, opacity'; }); },
      onComplete() {
        gsap.set(els, { clearProps: CLEAR });
        els.forEach(e => { e.style.transition = ''; });
      }
    }));
  }

  /* Ornamento (línea — icono — línea): las líneas se dibujan desde el centro y el icono aparece */
  function orn(el) {
    if (!el) return;
    const lines = $$('.frase-line', el);
    lines.forEach((l, i) => { l.style.transformOrigin = i ? '0 50%' : '100% 50%'; touched.add(l); });
    reveal(lines, { scaleX: 0 }, { scaleX: 1, duration: 1.1 * D, ease: 'power2.inOut' }, el, { start: 'top 90%' });
    reveal($$('svg', el), { scale: 0.2, rotation: -30, opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: 0.8 * D, ease: 'back.out(2)' }, el, { start: 'top 90%' });
  }

  function bar(el, trigger) {
    reveal(el, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.8 * D, ease: 'power2.out' }, trigger || el, { start: 'top 92%' });
  }

  function header(sec) {
    const h = $('.section-header', sec);
    if (!h) return;
    reveal($('.s-pre', h), { y: 18, opacity: 0 }, { y: 0, opacity: 1, delay: 0.1 }, h);
    const t = $('.s-title', h);
    if (!(FX && FX.title(t, h))) {     // revelado por palabras (escenas.js); si está apagado, el de siempre
      const tFrom = { y: 26, opacity: 0, scale: 0.94 };
      const tTo   = { y: 0, opacity: 1, scale: 1, duration: 1.1 * D, delay: 0.2 };
      if (!lite) { tFrom.filter = 'blur(5px)'; tTo.filter = 'blur(0px)'; }   // desenfoque solo en títulos, solo en escritorio
      reveal(t, tFrom, tTo, h);
    }
    bar($('.gold-bar', h), h);
  }

  /* Dibuja los trazos de un SVG (stroke-dashoffset) */
  function drawStrokes(shapes, trigger, duration) {
    const items = shapes.filter(s => s.getTotalLength && s.getTotalLength() > 0);
    if (!items.length) return;
    items.forEach(s => {
      const len = Math.ceil(s.getTotalLength());
      s.style.strokeDasharray = len;
      s.style.strokeDashoffset = len;
      touched.add(s);
    });
    gsap.to(items, {
      strokeDashoffset: 0, duration: duration * D, ease: 'power2.inOut', stagger: 0.08,
      scrollTrigger: { trigger, start: 'top 86%', once: true },
      onComplete() { gsap.set(items, { clearProps: 'strokeDasharray,strokeDashoffset' }); }
    });
  }
  const SHAPES = 'path, circle, line, rect, polyline, polygon';

  /* ---------- Portada ---------- */
  function splitChars(el) {
    const chars = [];
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    text.split(' ').forEach((w, i, arr) => {
      const word = document.createElement('span');
      word.className = 'sp-word';
      Array.from(w.normalize('NFC')).forEach(c => {
        const s = document.createElement('span');
        s.className = 'sp-char';
        s.textContent = c;
        word.appendChild(s);
        chars.push(s);
      });
      el.appendChild(word);
      if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return chars;
  }

  function hero() {
    const pre = $('.hero-eyebrow'), name = $('.hero-name'), line = $('.hero-sep-line');
    const deg = $('.hero-degree'), uni = $('.hero-university');
    const date = $('.hero-date-badge'), cta = $('.hero-cta'), cds = $$('.cd-item');
    if (!name) return;

    // El nombre real queda en aria-label; las letras sueltas van dentro de un span oculto a lectores
    const label = name.textContent.replace(/\s+/g, ' ').trim();
    name.setAttribute('aria-label', label);
    const holder = document.createElement('span');
    holder.textContent = label;
    name.textContent = '';
    name.appendChild(holder);
    const chars = splitChars(holder);
    const glint = document.createElement('span');
    glint.className = 'hero-glint';
    glint.setAttribute('aria-hidden', 'true');
    glint.textContent = '✦';
    name.appendChild(glint);

    const all = [pre, line, deg, uni, date, cta].concat(chars, cds, [glint]).filter(Boolean);
    all.forEach(e => touched.add(e));
    if (cta) cta.style.transition = 'none';

    // Si hay pantalla de apertura, la entrada de la portada espera a que el sobre se abra
    const wait = !!(FX && FX.introPending());
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.1, paused: wait });
    if (wait) FX.whenOpen(() => tl.play());
    tl.fromTo(pre, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * D }, 0.1)
      .fromTo(line, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.8 * D }, 0.3)
      .fromTo(chars, { y: 18, opacity: 0, scale: 0.85, rotation: 3 },
        { y: 0, opacity: 1, scale: 1, rotation: 0, duration: 0.7 * D, stagger: (mobile ? 0.03 : 0.045) }, 0.6 * D);

    const nameEnd = 0.6 * D + chars.length * (mobile ? 0.03 : 0.045);
    const w = name.clientWidth;
    tl.fromTo(glint, { x: w * 0.12, opacity: 0, scale: 0.4, rotation: 0 },
      { x: w * 0.88, opacity: 1, scale: 1.1, rotation: 180, duration: 0.9 * D, ease: 'power1.inOut' }, nameEnd - 0.2)
      .to(glint, { opacity: 0, scale: 0.3, duration: 0.35 * D, ease: 'power1.in' }, '>-0.25')
      .fromTo(deg, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 * D }, nameEnd - 0.1)
      .fromTo(uni, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 * D }, '<0.15')
      .fromTo(date, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * D }, '>-0.3')
      .fromTo(cta, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 * D, onComplete() { cta.style.transition = ''; } }, '>-0.3')
      .fromTo(cds, { y: 22, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.7 * D, stagger: 0.1,
        onComplete() { gsap.set(cds, { clearProps: 'transform,opacity' }); } }, '<0.1');
    petals();
  }

  /* Estrellitas doradas que caen: muy pocas, en pausa cuando la portada no se ve */
  function petals() {
    if (lowEnd) return;
    const hero = $('#hero'), inner = $('.hero-inner');
    if (!hero || !inner) return;
    const n = mobile ? 4 : 7;
    const box = document.createElement('div');
    box.className = 'petals';
    box.setAttribute('aria-hidden', 'true');
    const tweens = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'petal p' + (i % 3);
      p.style.left = rnd(4, 94) + '%';
      p.innerHTML = '<svg focusable="false"><use href="#i-' + (i % 2 ? 'spark' : 'star') + '"/></svg>';
      const s = rnd(0.7, 1.25);
      box.appendChild(p);
      gsap.set(p, { y: '-6vh', rotation: rnd(0, 360), scale: s });
      const fall = gsap.to(p, { y: '108vh', duration: rnd(10, 16), ease: 'none', repeat: -1, paused: true });
      fall.progress(Math.random());
      tweens.push(fall,
        gsap.to(p, { x: rnd(-34, 34), duration: rnd(2.5, 4), ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }),
        gsap.to(p, { rotation: '+=360', duration: rnd(6, 10), ease: 'none', repeat: -1, paused: true }));
    }
    hero.insertBefore(box, inner);
    const fin = gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 2, delay: 2.2, paused: !!(FX && FX.introPending()) });
    if (FX) FX.whenOpen(() => fin.play());
    const set = on => {
      tweens.forEach(t => on ? t.resume() : t.pause());
      $$('.petal', box).forEach(p => { p.style.willChange = on ? 'transform' : ''; });
    };
    ScrollTrigger.create({
      // activos mientras la portada se ve (incluida la escena fijada, que alarga su permanencia)
      trigger: hero, start: 0,
      end: () => { const p = ScrollTrigger.getAll().find(t => t.pin === hero); return (p ? p.end : 0) + hero.offsetHeight; },
      onToggle: s => set(s.isActive),
      onRefresh: s => set(s.isActive)
    });
  }

  /* ---------- Secciones ---------- */
  function frase() {
    const sec = $('#frase'); if (!sec) return;
    const q = $('.frase-block', sec);
    $$('.frase-ornament', sec).forEach(orn);
    reveal(q, { y: 34, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.2 * D }, q, { start: 'top 82%' });
    reveal($('.frase-text', q), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 1 * D, delay: 0.35 }, q, { start: 'top 82%' });
    reveal($('.frase-author', q), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * D, delay: 0.7 }, q, { start: 'top 82%' });
  }

  function familia() {
    const sec = $('#familia'); if (!sec) return;
    header(sec);
    const grid = $('.familia-grid', sec);
    const cards = $$('.familia-card', sec);
    reveal(cards, { y: 44, opacity: 0, scale: 0.95 }, { y: 0, opacity: 1, scale: 1, stagger: 0.16, duration: 1 * D }, grid, { start: 'top 82%' });
    cards.forEach(c => {
      const svg = $('.familia-icon svg, .familia-center-icon svg', c);
      if (svg) drawStrokes($$(SHAPES, svg), c, 1.4);
      bar($('.familia-sep', c), c);
    });
  }

  function dedicatoria() {
    const sec = $('#dedicatoria'); if (!sec) return;
    header(sec);
    const carta = $('.carta', sec);
    reveal(carta, { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 1.1 * D }, carta, { start: 'top 82%' });
    reveal($$('.carta-corner', sec), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.12, duration: 0.7 * D, delay: 0.4, ease: 'back.out(2)' }, carta, { start: 'top 82%' });
    reveal($('.carta-text', sec), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 1 * D, delay: 0.5 }, carta, { start: 'top 82%' });
    reveal($('.carta-firma', sec), { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9 * D, delay: 1.0 }, carta, { start: 'top 82%' });
  }

  function cuenta() {
    const sec = $('#cuenta-regresiva'); if (!sec) return;
    header(sec);
    reveal($('.cr-fecha', sec), { y: 18, opacity: 0 }, { y: 0, opacity: 1, delay: 0.1 }, sec, { start: 'top 70%' });
    reveal($$('.cr-item', sec), { y: 30, opacity: 0, scale: 0.8, rotation: -6 },
      { y: 0, opacity: 1, scale: 1, rotation: 0, stagger: 0.12, duration: 0.9 * D, ease: 'back.out(1.7)', delay: 0.25 }, $('.cr-circles', sec), { start: 'top 88%' });

    // Si el flip de escenas.js está activo, él se encarga de voltear los dígitos
    if (FX && FX.flipOn) return;
    // Giro corto de cada cifra al cambiar (solo mientras la sección está en pantalla)
    let visible = false;
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: s => { visible = s.isActive; } });
    ['cr-days', 'cr-hours', 'cr-minutes', 'cr-seconds'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      let prev = el.textContent;
      new MutationObserver(() => {
        const v = el.textContent;
        if (v === prev) return;
        prev = v;
        if (!visible) return;
        gsap.fromTo(el, { rotationX: -90, opacity: 0, transformPerspective: 400 },
          { rotationX: 0, opacity: 1, duration: 0.45 * D, ease: 'back.out(1.8)', overwrite: true,
            onComplete() { gsap.set(el, { clearProps: 'transform,opacity' }); } });
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  function detalles() {
    const sec = $('#detalles'); if (!sec) return;
    header(sec);
    $$('.detail-card', sec).forEach((card, i) => {
      const sign = i % 2 ? 1 : -1;
      reveal(card, { y: 56, opacity: 0, rotation: 1.6 * sign, scale: 0.97 },
        { y: 0, opacity: 1, rotation: 0, scale: 1, duration: 1.05 * D }, card, { start: 'top 85%' });
      reveal($$('.detail-tag, .detail-time, .detail-venue, .detail-address, .btn-outline-pill', card),
        { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.7 * D, delay: 0.3 }, card, { start: 'top 80%' });
      const svg = $('.detail-icon svg', card);
      if (svg) {
        reveal(svg, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.3 }, card, { start: 'top 80%' });
        drawStrokes($$(SHAPES, svg), card, 1.6);
      }
      bar($('.detail-sep', card), card);
    });
    const map = $('.map-embed', sec);
    if (map) reveal(map, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 1 * D }, map, { start: 'top 90%' });
  }

  function galeria() {
    const sec = $('#galeria'); if (!sec) return;
    header(sec);
    $$('.gallery-item', sec).forEach((it, i) => {
      const d = (i % 2) * 0.12;
      reveal(it, { y: 46, opacity: 0, scale: 0.93 }, { y: 0, opacity: 1, scale: 1, duration: 1 * D, delay: d }, it, { start: 'top 88%' });
      const img = $('img', it);
      if (img) reveal(img, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3 * D, ease: 'power3.inOut', delay: d + 0.1 }, it, { start: 'top 88%' });
    });
  }

  function qr() {
    const sec = $('#fotos-qr'); if (!sec) return;
    header(sec);
    const blk = $('.qr-block', sec);
    reveal(blk, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1 * D }, blk, { start: 'top 86%' });
    reveal($('.qr-img', sec), { scale: 0.8, rotation: -4, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1 * D, delay: 0.15, ease: 'back.out(1.6)' }, blk, { start: 'top 86%' });
    reveal($('.qr-text', sec), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 * D, delay: 0.4 }, blk, { start: 'top 86%' });
  }

  /* Línea que se dibuja con el scroll (itinerario y camino) */
  function scrubLine(host, cls, extra) {
    const line = document.createElement('div');
    line.className = cls;
    line.setAttribute('aria-hidden', 'true');
    host.insertBefore(line, host.firstChild);
    const from = Object.assign({ scaleY: 0 }, extra), to = Object.assign({ scaleY: 1 }, extra);
    gsap.fromTo(line, from, Object.assign(to, {
      ease: 'none',
      scrollTrigger: {
        trigger: host, start: 'top 70%', end: 'bottom 65%', scrub: 0.6,
        onToggle: s => { line.style.willChange = s.isActive ? 'transform' : ''; }
      }
    }));
  }

  function itinerario() {
    const sec = $('#itinerario'); if (!sec) return;
    header(sec);
    const tl = $('.timeline', sec);
    if (tl) scrubLine(tl, 'tl-line', { xPercent: -50 });
    $$('.tl-item', sec).forEach((it, i) => {
      const dx = mobile ? 0 : (i % 2 === 0 ? -30 : 30);
      reveal(it, { opacity: 0, x: dx, y: mobile ? 22 : 12 }, { opacity: 1, x: 0, y: 0, duration: 0.9 * D }, it, { start: 'top 86%' });
      reveal($('.tl-dot', it), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.8 * D, ease: 'back.out(2.2)', delay: 0.1 }, it, { start: 'top 86%' });
    });
  }

  function camino() {
    const sec = $('#camino'); if (!sec) return;
    header(sec);
    const tl = $('.camino-timeline', sec);
    if (tl) scrubLine(tl, 'cm-line', {});
    $$('.ct-item', sec).forEach(it => {
      reveal(it, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9 * D }, it, { start: 'top 88%' });
      reveal($('.ct-year', it), { x: -22, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8 * D, delay: 0.1 }, it, { start: 'top 88%' });
      reveal($('.ct-dot', it), { scale: 0 }, { scale: 1, duration: 0.7 * D, ease: 'back.out(2.4)', delay: 0.15 }, it, { start: 'top 88%' });
    });
    // La meta: "¡GRADO!" aparece con un golpe y una lluvia de birretes
    const fin = $('.ct-item--final', sec);
    if (fin) {
      reveal($('.ct-final-h4', fin), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9 * D, delay: 0.25, ease: 'back.out(2.4)' }, fin, { start: 'top 88%' });
      if (FX) {
        ScrollTrigger.create({
          trigger: fin, start: 'top 80%', once: true,
          onEnter: () => {
            const r = (fin.querySelector('.ct-final-h4') || fin).getBoundingClientRect();
            FX.burst(r.left + Math.min(r.width, 180) / 2, r.top + r.height / 2, 'wa');
          }
        });
      }
    }
  }

  function logros() {
    const sec = $('#logros'); if (!sec) return;
    header(sec);
    const grid = $('.logros-grid', sec);
    reveal($$('.logro-card', sec), { y: 44, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, stagger: 0.14, duration: 0.95 * D }, grid, { start: 'top 84%' });
    $$('.logro-card', sec).forEach(c => {
      const svg = $('.logro-emoji svg', c);
      if (!svg) return;
      reveal(svg, { scale: 0.3, rotation: -25, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.8 * D, delay: 0.35, ease: 'back.out(2)' }, c, { start: 'top 84%' });
      if (svg.getAttribute('stroke')) drawStrokes($$(SHAPES, svg), c, 1.4);
    });
  }

  function obsequios() {
    const sec = $('#obsequios'); if (!sec) return;
    header(sec);
    const card = $('.obsequio-card', sec);
    reveal(card, { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 1.1 * D }, card, { start: 'top 84%' });
    const svg = $('.obsequio-icon svg', card);
    if (svg) drawStrokes($$(SHAPES, svg), card, 1.6);
    reveal($$('h3, p', card), { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.8 * D, delay: 0.3 }, card, { start: 'top 80%' });
  }

  function rsvp() {
    const sec = $('#rsvp'); if (!sec) return;
    header(sec);
    reveal($('.confirm-text', sec), { y: 18, opacity: 0 }, { y: 0, opacity: 1, delay: 0.15 }, $('.confirm-text', sec), { start: 'top 90%' });
    const btns = $$('.btn-calendar, .btn-share, .btn-gold', sec);
    reveal(btns, { y: 22, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, stagger: 0.12, duration: 0.8 * D, delay: 0.2 }, btns[0], { start: 'top 92%' });

    const wa = $('.btn-gold', sec);
    if (wa) {
      ScrollTrigger.create({
        trigger: wa, start: 'top bottom', end: 'bottom top',
        onToggle: s => wa.classList.toggle('is-pulsing', s.isActive)
      });
      // Confeti al tocar "Confirmar por WhatsApp" (no interfiere con el enlace)
      let layer = null;
      wa.addEventListener('click', e => {
        if (FX && FX.canConfetti) {          // confeti en canvas (escenas.js): no toca el enlace
          const r = wa.getBoundingClientRect();
          FX.burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 'wa');
          return;
        }
        if (lowEnd) return;
        if (!layer) {
          layer = document.createElement('div');
          layer.className = 'fx-layer';
          layer.setAttribute('aria-hidden', 'true');
          document.body.appendChild(layer);
        }
        const r = wa.getBoundingClientRect();
        const cx = e.clientX || r.left + r.width / 2, cy = e.clientY || r.top + r.height / 2;
        const n = mobile ? 9 : 16;
        for (let i = 0; i < n; i++) {
          const b = document.createElement('span');
          b.className = 'fx-bit c' + (1 + (i % 3));
          b.textContent = '✦';
          b.style.left = cx + 'px'; b.style.top = cy + 'px';
          layer.appendChild(b);
          const a = Math.random() * Math.PI * 2, dist = 50 + Math.random() * (mobile ? 70 : 110);
          const t = gsap.timeline({ onComplete: () => b.remove() });
          t.fromTo(b, { x: 0, y: 0, scale: 0.3, opacity: 1, rotation: 0 },
            { x: Math.cos(a) * dist, y: Math.sin(a) * dist - 20, scale: 0.8 + Math.random() * 0.9, rotation: Math.random() * 360, duration: 0.6, ease: 'power2.out' })
           .to(b, { y: '+=80', opacity: 0, duration: 0.9, ease: 'power1.in' }, '-=0.1');
        }
      });
    }
  }

  function pie() {
    const f = $('footer'); if (!f) return;
    const cap = $('.footer-birrete', f);
    if (cap) {
      reveal(cap, { y: -34, rotation: -10, opacity: 0, scale: 0.8 }, { y: 0, rotation: 0, opacity: 0.85, scale: 1, duration: 1.1 * D, ease: 'back.out(1.8)' }, f, { start: 'top 92%' });
      if (FX) {
        ScrollTrigger.create({
          trigger: f, start: 'top 80%', once: true,
          onEnter: () => { const r = cap.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 'wa'); }
        });
      }
    }
    reveal($$('.footer-name, .footer-degree, .footer-university, .footer-tagline', f), { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.9 * D }, f, { start: 'top 92%' });
  }

  function planes() {
    const sec = $('#planes'); if (!sec) return;
    header(sec);
    const grid = $('.planes-grid', sec);
    reveal($$('.plan-card', sec), { y: 50, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, stagger: 0.14, duration: 1 * D }, grid, { start: 'top 84%' });
    reveal($('.planes-contact', sec), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 * D }, $('.planes-contact', sec), { start: 'top 92%' });
  }

  /* ---------- Arranque con red de seguridad ---------- */
  /* Recalcula ScrollTrigger (agrupado) tras cargar imágenes/fuentes y al girar o redimensionar.
     Los bloques de escenas.js usan gsap.matchMedia: se reconstruyen solos al cambiar la orientación. */
  let rt = 0;
  const queueRefresh = ms => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), ms || 150); };
  let lastW = innerWidth;
  const onSize = () => { if (innerWidth !== lastW) { lastW = innerWidth; queueRefresh(250); } };   // ignora la barra de URL del celular (solo cambia el alto)

  root.classList.add('anim-on');
  try {
    const ctx = { gsap, ScrollTrigger, mobile, lowEnd, lite, D, queueRefresh };
    if (FX) FX.init(ctx);                        // apertura (sobre), flip y confeti
    hero(); frase(); familia(); dedicatoria(); cuenta(); galeria(); qr(); itinerario(); camino(); logros(); detalles(); obsequios(); rsvp(); pie(); planes();
    if (FX) FX.scroll(ctx);                      // escena fijada, parallax, separadores, galería con profundidad
    if (document.readyState === 'complete') queueRefresh(100);
    else window.addEventListener('load', () => queueRefresh(100), { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => queueRefresh(50));
    $$('img').forEach(i => { if (!i.complete) i.addEventListener('load', () => queueRefresh(200), { once: true }); });
    window.addEventListener('resize', onSize, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(onSize, 350), { passive: true });
  } catch (err) {
    // Si algo falla: se deshace todo y vuelve el sistema anterior (CSS), con todo visible.
    window.removeEventListener('resize', onSize);
    if (FX) { try { FX.destroy(); } catch (e) { /* ignora */ } }
    root.classList.remove('anim-on');
    ScrollTrigger.getAll().forEach(t => t.kill());
    gsap.globalTimeline.clear();
    touched.forEach(e => {
      gsap.set(e, { clearProps: CLEAR + ',strokeDasharray,strokeDashoffset' });
      e.style.transition = '';
    });
    $$('.petals, .hero-glint, .tl-line, .cm-line').forEach(e => e.remove());
    console.warn('[animaciones] desactivadas por error:', err);
  }
})();

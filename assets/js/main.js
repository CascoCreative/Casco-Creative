// Casco Creative — interactions and animation (GSAP + ScrollTrigger)
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Basics that work with or without animation ---------- */
  $('#year').textContent = new Date().getFullYear();

  // Mobile menu
  const toggle = $('.nav__toggle'), menu = $('#mobile-menu');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && window.gsap && !reduce) gsap.from($$('a', menu), { y: 30, opacity: 0, stagger: .06, duration: .6, ease: 'power3.out' });
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));

  // Smooth scroll for menu links
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    if (!menu.hidden) setMenu(false);
    let y = id === '#top' ? 0 : target.getBoundingClientRect().top + scrollY - 76;
    // "Ask for a quote": center the inquiry form on screen instead of jumping to the section top
    const form = a.dataset.need && $('#contact-form');
    if (form) {
      const r = form.getBoundingClientRect(), room = innerHeight - 76;
      y = r.top + scrollY - 76 - Math.max(0, (room - r.height) / 2);
      const sel = $('#need');
      setTimeout(() => { sel.classList.add('is-flash'); setTimeout(() => sel.classList.remove('is-flash'), 1600); }, reduce ? 0 : 700);
    }
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- Demo sites switcher ---------- */
  const stage = $('#show-stage');
  if (stage) {
    const tabs = $$('.show__tab'), frame = $('iframe', stage), wipe = $('.show__wipe', stage);
    const set = (sel, v, attr) => $$(sel, stage).forEach(el => attr ? el.setAttribute(attr, v) : (el.textContent = v));
    const fill = t => {
      frame.src = t.dataset.url;
      set('.show__url', t.dataset.bar); set('.show__title', t.dataset.title); set('.show__desc', t.dataset.desc);
      set('.browser__fallback', t.dataset.title);
      set('.show__frame, .show__go', t.dataset.url, 'href');
      $('.show__frame', stage).setAttribute('aria-label', 'Open ' + t.dataset.title + ' live');
    };
    const pick = t => {
      if (t.getAttribute('aria-selected') === 'true') return;
      tabs.forEach(b => b.setAttribute('aria-selected', String(b === t)));
      if (!window.gsap || reduce) return fill(t);
      // A teal panel wipes across the preview, the site swaps underneath, then it wipes away
      gsap.timeline()
        .set(wipe, { transformOrigin: '0 50%' })
        .to(wipe, { scaleX: 1, duration: .45, ease: 'power3.in' })
        .to('.show__info > *', { y: 14, opacity: 0, duration: .25, stagger: .04 }, 0)
        .add(() => fill(t))
        .set(wipe, { transformOrigin: '100% 50%' })
        .to(wipe, { scaleX: 0, duration: .6, ease: 'power3.out' }, '+=.15')
        .to('.show__info > *', { y: 0, opacity: 1, duration: .5, ease: 'expo.out', stagger: .06 }, '<');
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        pick(t);
        // On phones and tablets the preview sits below the list, so bring it into view
        if (matchMedia('(max-width: 960px)').matches)
          scrollTo({ top: stage.getBoundingClientRect().top + scrollY - 90, behavior: reduce ? 'auto' : 'smooth' });
      });
      t.addEventListener('keydown', e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); pick(n);
      });
    });
    // Load the live preview only when the section gets close
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { frame.src = frame.dataset.src; o.disconnect(); } }, { rootMargin: '400px 0px' }).observe(stage);
  }

  /* ---------- Services accordion: one category open at a time ---------- */
  const accRows = $$('.acc__row');
  const wide = matchMedia('(min-width: 961px)');
  accRows.forEach(row => $('.acc__btn', row).addEventListener('click', () => {
    const opening = !row.classList.contains('is-open');
    if (!opening && wide.matches) return; // side-by-side panels: one always stays open
    accRows.forEach(r => { r.classList.remove('is-open'); $('.acc__btn', r).setAttribute('aria-expanded', 'false'); });
    $('.acc').classList.toggle('has-open', opening);
    if (!opening) return;
    row.classList.add('is-open');
    $('.acc__btn', row).setAttribute('aria-expanded', 'true');
    if (window.gsap && !reduce) {
      gsap.fromTo($$('.acc__title, .acc__sub, .acc__count', row), { y: 16, rotation: 0, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: .6, ease: 'expo.out', stagger: .05, delay: .15, overwrite: true, clearProps: 'transform,opacity' });
      gsap.fromTo($$('.acc__item', row), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'expo.out', stagger: .06, delay: .3, overwrite: true });
    }
  }));

  // Scale live site previews to their frames
  const fit = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--s', e.contentRect.width / 1280)));
  $$('.browser__screen').forEach(el => fit.observe(el));

  // Contact form → Formspree
  // "Ask for a quote" picks the quote option in the inquiry form
  $$('[data-need]').forEach(a => a.addEventListener('click', () => { const sel = $('#need'); if (sel) sel.value = a.dataset.need; }));

  const form = $('#contact-form'), status = $('.form__status', form);
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    status.className = 'form__status'; status.textContent = '';
    let ok = true;
    $$('[required]', form).forEach(f => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.classList.remove('is-invalid'); void f.offsetWidth;
      f.classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) { status.classList.add('err'); status.textContent = 'Add your name, a valid email and a short message, then send again.'; return; }
    form.classList.add('is-sending'); status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error();
      form.reset(); form.classList.add('is-sent');
      status.classList.add('ok'); status.textContent = "Message sent. We'll be in touch soon.";
    } catch {
      status.classList.add('err');
      status.textContent = "Your message didn't send. Check your connection and try again, or email ryan@cascocreative.com.";
    } finally { form.classList.remove('is-sending'); }
  });

  // Split text into words (and letters for the hero)
  const split = (el, letters) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => letters
      ? `<span class="w">${[...w].map(ch => `<span class="c">${ch}</span>`).join('')}</span>`
      : `<span class="w"><span class="c">${w}</span></span>`).join(' ');
  };
  $$('.hero__title .split').forEach(el => split(el, true));
  $$('.split-lines').forEach(el => split(el, false));
  // Split the big About sentence into words; these phrases light up teal
  const HI = [['Maine-based'], ['one', 'on', 'one,'], ['launch', 'day.']];
  $$('.scrub-words').forEach(el => {
    const words = el.textContent.trim().split(/\s+/), hi = new Set();
    HI.forEach(ph => words.forEach((w, i) => { if (ph.every((p, j) => words[i + j] === p)) ph.forEach((_, j) => hi.add(i + j)); }));
    el.innerHTML = words.map((w, i) => `<span class="sw${hi.has(i) ? ' sw--hi' : ''}">${w}</span>`).join(' ');
  });

  const loader = $('.loader');

  /* ---------- No animation library, or reduced motion: show everything ---------- */
  if (!window.gsap || !window.ScrollTrigger || reduce) {
    loader.classList.add('is-gone');
    $$('.ring--outer, .ring--mid, .ring--inner').forEach(r => r.style.strokeDasharray = r.classList.contains('ring--mid') ? '80 100' : '68 100');
    $$('.sw').forEach(w => w.style.opacity = 1);
    if (!window.gsap) $('.marquee__track').style.animation = 'marquee 40s linear infinite';
    $$('.bl-fill, .bl-fill > span').forEach(el => el.style.transform = 'none');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  const ST = ScrollTrigger;

  /* ---------- Loader → hero intro ---------- */
  let seen = false;
  try { seen = sessionStorage.getItem('cc-seen') === '1'; sessionStorage.setItem('cc-seen', '1'); } catch {}

  const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  intro
    .to('.ring--outer', { strokeDasharray: '66 100', duration: 2.2 }, 0)
    .to('.ring--mid', { strokeDasharray: '80 100', duration: 2.2 }, .12)
    .to('.ring--inner', { strokeDasharray: '78 100', duration: 2.2 }, .24)
    .from('.hero__gl', { opacity: 0, duration: 2, ease: 'power2.out' }, 0)
    .from('.hero__rings-inner', { scale: .7, rotate: -40, opacity: 0, duration: 2.4, force3D: true }, 0)
    .from('.hero__title .c', { yPercent: 115, rotate: 8, duration: 1.2, stagger: .022 }, .1)
    .from('.hero__lead', { y: 24, opacity: 0, duration: 1.1 }, .6)
    .from('.hero__actions .btn', { y: 24, opacity: 0, duration: 1, stagger: .08 }, .7)
    .from('.hero__meta', { opacity: 0, duration: 1 }, .9)
    .from('.nav__inner > *', { y: -20, opacity: 0, duration: 1, stagger: .06 }, .2);

  if (seen) {
    loader.classList.add('is-gone');
    intro.play(.15);
  } else {
    const n = { v: 0 }, out = $('#load-n');
    gsap.timeline()
      .to(n, { v: 100, duration: 1.3, ease: 'power2.inOut', onUpdate: () => out.textContent = Math.round(n.v) }, 0)
      .to('.loader .l1', { strokeDasharray: '66 100', duration: 1.2, ease: 'power2.inOut' }, 0)
      .to('.loader .l2', { strokeDasharray: '80 100', duration: 1.2, ease: 'power2.inOut' }, .08)
      .to('.loader .l3', { strokeDasharray: '78 100', duration: 1.2, ease: 'power2.inOut' }, .16)
      .to('.loader__mark', { rotate: 180, scale: .6, opacity: 0, duration: .6, ease: 'power3.in' }, 1.35)
      .to('.loader__count', { opacity: 0, y: -10, duration: .3 }, 1.35)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut', onStart: () => intro.play(), onComplete: () => loader.classList.add('is-gone') }, 1.6);
    gsap.set(loader, { clipPath: 'inset(0 0 0% 0)' });
  }

  /* ---------- Pricing cards tilt and glow under the mouse ---------- */
  if (fine) {
    $$('.tilt').forEach(card => {
      const tx = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' }), ty = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tx((px - .5) * 10); ty(-(py - .5) * 10);
        card.style.setProperty('--gx', px * 100 + '%'); card.style.setProperty('--gy', py * 100 + '%');
      });
      card.addEventListener('mouseleave', () => { tx(0); ty(0); });
    });
  }

  /* ---------- Page-wide scroll effects ---------- */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  const nav = $('.nav');
  ST.create({ start: 0, end: 'max', onUpdate: s => {
    nav.classList.toggle('is-scrolled', scrollY > 20);
    nav.classList.toggle('is-hidden', s.direction === 1 && scrollY > 400 && menu.hidden);
  } });

  // Hero: rings swell and turn, text lifts away as you scroll
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } })
    .to('.hero__rings-scroll', { rotate: 50, scale: 1.25, ease: 'none', force3D: true }, 0)
    .to('.hero__content', { y: -120, opacity: 0, ease: 'none' }, 0);

  // Marquee: loops, speeds up and flips direction with your scrolling
  const mq = gsap.to('.marquee__track', { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
  const skew = gsap.quickTo('.marquee__track', 'skewX', { duration: .4, ease: 'power3' });
  const speed = { v: 1 };
  const setSpeed = gsap.quickTo(speed, 'v', { duration: .25, onUpdate: () => mq.timeScale(speed.v) });
  let settle;
  ST.create({ start: 0, end: 'max', onUpdate: s => {
    const v = s.getVelocity();
    setSpeed(gsap.utils.clamp(-6, 6, s.direction * (1 + Math.abs(v) / 300)));
    skew(gsap.utils.clamp(-12, 12, v / -150));
    clearTimeout(settle);
    settle = setTimeout(() => { gsap.to(speed, { v: s.direction, duration: 1.2, overwrite: true, onUpdate: () => mq.timeScale(speed.v) }); skew(0); }, 150);
  } });

  // Headings: words rise out of a mask
  $$('.split-lines').forEach(h => gsap.from($$('.c', h), {
    yPercent: 115, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: .06,
    scrollTrigger: { trigger: h, start: 'top 85%' }
  }));
  $$('.fade-up').forEach(el => gsap.from(el, { y: 36, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));

  /* ---------- About ---------- */
  gsap.to('.scrub-words .sw', { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.about__big', start: 'top 80%', end: 'bottom 45%', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1 } })
    .fromTo('.about__orbit', { rotate: -90 }, { rotate: 200, ease: 'none' }, 0)
    .fromTo('.about__orbit--2', { rotate: 60 }, { rotate: -240, ease: 'none' }, 0)
    .fromTo('.coin-wrap', { y: 60 }, { y: -60, ease: 'none', force3D: true }, 0);
  gsap.from('.about__mark', { scale: .6, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.about__mark', start: 'top 85%' } });
  // Outlined "Made in Maine" slides across behind the section
  gsap.fromTo('.about__bgword span', { xPercent: 8 }, { xPercent: -45, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: 1.2 } });
  gsap.from('.about__pills li', { y: 30, opacity: 0, scale: .9, duration: .9, ease: 'back.out(1.8)', stagger: .1, scrollTrigger: { trigger: '.about__pills', start: 'top 90%' } });
  gsap.from('.about__pills svg', { rotate: -90, scale: 0, duration: .9, ease: 'back.out(2)', stagger: .1, delay: .15, scrollTrigger: { trigger: '.about__pills', start: 'top 90%' } });
  // The 3D logo spins faster while you scroll
  const spin = { v: 1 }, setSpin = gsap.quickTo(spin, 'v', { duration: .6, ease: 'power2.out', onUpdate: () => { window.ccSpin = spin.v; } });
  let spinRest;
  ST.create({ trigger: '.about', start: 'top bottom', end: 'bottom top', onUpdate: s => {
    setSpin(1 + Math.min(6, Math.abs(s.getVelocity()) / 400));
    clearTimeout(spinRest); spinRest = setTimeout(() => setSpin(1), 160);
  } });

  /* ---------- Pricing ---------- */
  gsap.from('.tier', { y: 100, rotationX: 25, opacity: 0, transformOrigin: '50% 100%', duration: 1.3, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.tiers', start: 'top 82%' } });
  // Founders deal: old price gets crossed out, badge pops, open spots light up one by one
  $$('.tier').forEach((t, i) => {
    const strike = $('.tier__strike', t), badge = $('.tier__badge', t);
    if (!strike) return;
    gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 80%' }, delay: .5 + i * .12 })
      .fromTo(strike, { scaleX: 0 }, { scaleX: 1, duration: .6, ease: 'power3.inOut' })
      .from(badge, { scale: 0, rotate: -20, duration: .7, ease: 'back.out(2.5)' }, '-=.2');
  });
  gsap.from('.founders .pip', { scaleX: 0, transformOrigin: '0 50%', duration: .6, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.founders', start: 'top 85%' } });
  gsap.from('.acc__row', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, clearProps: 'opacity,transform', scrollTrigger: { trigger: '.acc', start: 'top 85%' } });
  gsap.fromTo('.svc-acc__logo', { rotate: -25, yPercent: -40 }, { rotate: 25, yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.svc-acc', start: 'top bottom', end: 'bottom top', scrub: 1 } });
  $$('.count').forEach(el => {
    const to = +el.dataset.to, o = { v: 0 }, comma = el.dataset.comma;
    el.textContent = '0';
    gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top bottom' },
      onUpdate: () => { const v = Math.round(o.v); el.textContent = comma ? v.toLocaleString('en-US') : v; } });
  });
  const steps = $$('.steps li');
  gsap.to('.process__fill', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.process', start: 'top 70%', end: 'bottom 55%', scrub: true,
    onUpdate: s => steps.forEach((li, i) => li.classList.toggle('is-on', s.progress >= i / steps.length + .02)) } });
  gsap.from('.steps li', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.steps', start: 'top 85%' } });

  /* ---------- Demo sites: entrance ---------- */
  gsap.from('.show__tab, .show__group', { x: -30, opacity: 0, duration: .9, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: '.show', start: 'top 80%' } });
  gsap.from('.show__stage', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.show', start: 'top 80%' } });

  // Menu highlights the section on screen (set up after the pinned section so positions are right)
  const links = $$('.nav__links a');
  ['about', 'services', 'demos', 'contact'].forEach(id => ST.create({
    trigger: '#' + id, start: 'top 50%', end: 'bottom 50%',
    onToggle: s => s.isActive && links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id))
  }));

  /* ---------- Contact ---------- */
  // Banner fills in left to right as you scroll
  gsap.timeline({ scrollTrigger: { trigger: '.contact__bigline', start: 'top 92%', end: 'top 45%', scrub: true } })
    .fromTo('.bl-fill', { x: 0, xPercent: -100 }, { xPercent: 0, ease: 'none', force3D: true }, 0)
    .fromTo('.bl-fill > span', { x: 0, xPercent: 100 }, { xPercent: 0, ease: 'none', force3D: true }, 0);
  gsap.from('.contact__bigline', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.contact__bigline', start: 'top 92%' } });
  gsap.from('.form > *', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: '.form', start: 'top 80%' } });

  addEventListener('load', () => ST.refresh());
})();

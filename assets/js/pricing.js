// Casco Creative: packages, founders deal and the "View details" window.
// Prices and features come from the Services and Pricing sheet. Edit them here.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = n => '$' + n.toLocaleString('en-US');

  const PLANS = [
    { key: 'starter', name: 'Starter', full: 500, founder: 350, pages: '1 scrolling page', rounds: 2, days: 7 },
    { key: 'standard', name: 'Standard', full: 750, founder: 525, pages: 'Up to 5 pages', rounds: 3, days: 10 },
    { key: 'plus', name: 'Plus', full: 1000, founder: 700, pages: 'Up to 8 pages', rounds: 5, days: 14 }
  ];

  // [feature, first package that includes it: 0 Starter, 1 Standard, 2 Plus]
  const FEATURES = [
    ['Works on phone and desktop', 0],
    ['About/story and team bios', 0],
    ['Contact/inquiry form', 0],
    ['Click-to-call and text buttons', 0],
    ['Social media links', 0],
    ['FAQ section', 0],
    ['Reviews/testimonials section', 0],
    ['Google Map and directions', 0],
    ['Search basics (titles, descriptions, sitemap)', 0],
    ['Privacy policy page', 0],
    ['Domain and email setup help', 0],
    ['Photo gallery and video embeds', 1],
    ['Events/schedule page', 1],
    ['Downloadable PDFs (menus, price sheets)', 1],
    ['Booking calendar (Calendly/Cal.com)', 1],
    ['Online payments and deposits (Stripe)', 2],
    ['Sign-up forms with payment (classes, events, programs)', 2],
    ['Newsletter signup (Mailchimp)', 2]
  ];

  const ADDONS = [
    ['Extra page', '$50'],
    ['Logo design', '$25'],
    ['Copywriting', '$100'],
    ['Rush delivery (3 days)', '$150'],
    ['Service-area page', '$50 each'],
    ['Monthly visitor report', '$10/mo']
  ];

  /* ---------- Founders deal ---------- */
  const deal = $('.founders');
  const total = +(deal?.dataset.spotsTotal || 5);
  const left = Math.max(0, Math.min(total, +(deal?.dataset.spotsLeft || 0)));
  const dealOn = left > 0;
  const priceOf = p => dealOn ? p.founder : p.full;

  if (deal) {
    if (!dealOn) {
      // Deal over: hide the banner and crossed-out prices, show full prices
      deal.remove();
      document.documentElement.classList.add('no-deal');
      $$('.tier .count[data-full]').forEach(el => {
        el.dataset.to = el.dataset.full;
        el.textContent = (+el.dataset.full).toLocaleString('en-US');
        if (+el.dataset.full >= 1000) el.dataset.comma = '1';
      });
    } else {
      $('.founders__n', deal).textContent = left;
      $('.founders__word', deal).textContent = left === 1 ? 'spot left' : 'spots left';
      $('.founders__pips', deal).innerHTML = Array.from({ length: total }, (_, i) =>
        `<span class="pip${i < left ? ' is-open' : ''}"></span>`).join('');
    }
  }

  /* ---------- Details window ---------- */
  const dlg = $('#plan');
  if (!dlg) return;
  const tabs = $('.plan__tabs', dlg);
  tabs.innerHTML = PLANS.map(p => `<button type="button" role="tab" data-tab="${p.key}">${p.name}</button>`).join('');
  $('.plan__addons', dlg).innerHTML = ADDONS.map(([n, pr]) => `<li><span>${n}</span><span>${pr}</span></li>`).join('');

  const fill = key => {
    const i = PLANS.findIndex(p => p.key === key), p = PLANS[i];
    $$('[data-tab]', tabs).forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === key)));
    $('.plan__name', dlg).textContent = p.name;
    $('.plan__was', dlg).textContent = money(p.full);
    $('.plan__now', dlg).textContent = money(priceOf(p));
    $('.plan__stats', dlg).innerHTML =
      `<div><dt>Pages</dt><dd>${p.pages}</dd></div>` +
      `<div><dt>Rounds of changes</dt><dd>${p.rounds}</dd></div>` +
      `<div><dt>Live in</dt><dd>${p.days} days</dd></div>`;
    $('.plan__list', dlg).innerHTML = FEATURES.map(([f, min]) => min <= i
      ? `<li class="is-in">${f}</li>`
      : `<li class="is-out">${f} <em>${PLANS[min].name}</em></li>`).join('');
    // Sends the chosen package to the intake page (start.html?plan=standard)
    $('.plan__go', dlg).href = 'start.html?plan=' + p.key;

    if (window.gsap && !reduce) {
      gsap.fromTo($$('.plan__head > *, .plan__list li', dlg), { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: .5, ease: 'power3.out', stagger: .018, overwrite: true });
    }
  };

  const open = (key, from) => {
    fill(key);
    dlg.showModal();
    document.body.style.overflow = 'hidden';
    if (window.gsap && !reduce) {
      // The window grows out of the button that was clicked
      const r = from.getBoundingClientRect(), panel = $('.plan__panel', dlg);
      const pr = panel.getBoundingClientRect();
      gsap.fromTo(panel,
        { x: r.left + r.width / 2 - (pr.left + pr.width / 2), y: r.top + r.height / 2 - (pr.top + pr.height / 2), scale: .2, opacity: 0 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: .7, ease: 'expo.out', force3D: true });
    }
  };
  const close = () => {
    const done = () => { dlg.close(); document.body.style.overflow = ''; };
    if (window.gsap && !reduce) {
      gsap.to($('.plan__panel', dlg), { y: 30, opacity: 0, scale: .96, duration: .3, ease: 'power2.in', onComplete: done });
    } else done();
  };

  $$('[data-details]').forEach(b => b.addEventListener('click', () => open(b.dataset.details, b)));
  tabs.addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) fill(t.dataset.tab); });
  $('.plan__close', dlg).addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
})();

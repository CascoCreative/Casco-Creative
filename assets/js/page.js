// Casco Creative — sub-pages (Get a quote, Start a project, Clients): menu, year, light entrance
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#year').textContent = new Date().getFullYear();

  // Quote / Start page: show the package picked in "View details" (quote.html?plan=standard).
  const names = { starter: 'Starter', standard: 'Standard', plus: 'Plus' };
  const plan = new URLSearchParams(location.search).get('plan');
  const head = $('.page__head');
  if (names[plan] && head && $('#intake-form')) {
    const tag = document.createElement('p');
    tag.className = 'picked';
    tag.innerHTML = 'Package: <strong>' + names[plan] + '</strong>';
    head.prepend(tag);
    $('#intake-form').dataset.plan = plan;
    // Pass the package to the Tally form's hidden "plan" field
    const f = $('#intake-form iframe[data-tally-src]');
    if (f) f.dataset.tallySrc += '&plan=' + plan;
  }

  // Load embedded Tally forms (sizes them to fit their content)
  if (document.querySelector('iframe[data-tally-src]')) {
    const load = () => window.Tally ? Tally.loadEmbeds()
      : document.querySelectorAll('iframe[data-tally-src]:not([src])').forEach(f => { f.src = f.dataset.tallySrc; });
    const s = document.createElement('script');
    s.src = 'https://tally.so/widgets/embed.js'; s.onload = load; s.onerror = load;
    document.body.appendChild(s);
  }

  const toggle = $('.nav__toggle'), menu = $('#mobile-menu');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));

  // In-page jumps (Get a quote page): land the section's heading a bit lower on screen, with room above it
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
    const id = link.getAttribute('href');
    let el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const prev = el.previousElementSibling;
    if (prev && prev.classList.contains('quote-step')) el = prev;
    const y = el.getBoundingClientRect().top + scrollY - Math.max(130, innerHeight * .2);
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  }));

  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (window.gsap && !reduce) {
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.nav__inner > *', { y: -20, opacity: 0, duration: 1, stagger: .06 }, 0)
      .from('.page__head > *', { y: 40, opacity: 0, duration: 1.2, stagger: .1 }, .1)
      .from('.embed, .legal', { y: 40, opacity: 0, duration: 1.2, stagger: .1 }, .35);
  }
})();

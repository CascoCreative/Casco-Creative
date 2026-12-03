// Casco Creative — sub-pages (Start a project, Clients): menu, year, light entrance
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#year').textContent = new Date().getFullYear();

  const toggle = $('.nav__toggle'), menu = $('#mobile-menu');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));

  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (window.gsap && !reduce) {
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.nav__inner > *', { y: -20, opacity: 0, duration: 1, stagger: .06 }, 0)
      .from('.page__head > *', { y: 40, opacity: 0, duration: 1.2, stagger: .1 }, .1)
      .from('.embed, .page__alt', { y: 40, opacity: 0, duration: 1.2, stagger: .1 }, .35);
  }
})();

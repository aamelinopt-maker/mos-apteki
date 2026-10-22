(() => {
  'use strict';

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  const running = new Map();
  const pending = new Set();
  let observer;

  // At most one animation per element. The final state lives in CSS, not in a
  // persistent animation, so hover, resizing and keyboard focus remain natural.
  function animate(element, keyframes, options = {}) {
    if (!element || preference.matches || !element.animate) return;
    running.get(element)?.cancel();
    const animation = element.animate(keyframes, { duration: 650, easing, ...options });
    running.set(element, animation);
    const clean = () => { if (running.get(element) === animation) running.delete(element); };
    animation.addEventListener('finish', clean, { once: true });
    animation.addEventListener('cancel', clean, { once: true });
  }

  function reveal(element, immediate = false) {
    if (!pending.delete(element)) return;
    observer?.unobserve(element);
    element.classList.remove('reveal-pending');
    element.dataset.revealed = 'true';
    if (immediate) { running.get(element)?.cancel(); return; }
    // The map fades without a transform: native map controls keep their own
    // coordinate system and fullscreen behavior throughout the transition.
    const isMap = element.classList.contains('map-view');
    animate(element, [
      { opacity: 0, transform: isMap ? 'none' : 'translateY(22px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 780, delay: Number(element.dataset.revealDelay || 0), fill: 'backwards' });
  }

  if (!preference.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) reveal(entry.target); });
    }, { threshold: .06, rootMargin: '0px 0px -24px 0px' });

    const selectors = [
      '.hero-eyebrow', '.hero h1', '.hero-description', '.hero-direction', '.hero-note',
      '.benefits-inner > div', '.products-image', '.suppliers-content',
      '.advertising-content', '.ad-preview', '.pharmacies h2', '.map-toolbar',
      '.map-view', '.map-bottom > *', '.cooperation > .container > h2',
      '.steps li', '.cooperation-note', '.faq h2', '.faq details',
      '.contact-content', '.proposal-form', '.footer-inner'
    ];
    document.querySelectorAll(selectors.join(',')).forEach(element => {
      const siblings = [...element.parentElement.children].filter(child => child.matches(selectors.join(',')));
      const index = siblings.indexOf(element);
      element.dataset.revealDelay = String(Math.min(index * 65, 195));
      element.classList.add('reveal-pending');
      pending.add(element);
      observer.observe(element);
    });
    animate(document.querySelector('.hero-picture'), [{ opacity: .35 }, { opacity: 1 }], { duration: 1100 });
  }

  // A keyboard jump must never land in an invisible section, including a deep
  // anchor opened directly, browser history, or tabbing ahead of the observer.
  function showContaining(element) {
    if (!(element instanceof Element)) return;
    for (const candidate of pending) {
      if (candidate === element || candidate.contains(element) || element.contains(candidate)) reveal(candidate, true);
    }
    for (const [candidate, animation] of running) {
      if (candidate === element || candidate.contains(element)) animation.cancel();
    }
  }
  document.addEventListener('focusin', event => showContaining(event.target));
  function showAnchor() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) showContaining(document.getElementById(id));
  }
  addEventListener('hashchange', showAnchor);
  showAnchor();

  // Switching the OS preference during a transition also releases every block.
  preference.addEventListener('change', () => {
    if (!preference.matches) return;
    observer?.disconnect();
    [...pending].forEach(element => reveal(element, true));
    [...running.values()].forEach(animation => animation.cancel());
  });

  document.addEventListener('ad-format-change', () => {
    const preview = document.getElementById('ad-preview');
    const picture = preview.querySelector(preview.dataset.format === 'lightbox' ? ':scope > img' : '.format-stage');
    animate(picture, [{ opacity: .2, transform: 'scale(1.035)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 550 });
    animate(preview.querySelector('.ad-format-detail:not([hidden])'), [
      { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }
    ], { duration: 450 });
  });
  document.addEventListener('proposal-type-change', () => {
    animate(document.getElementById('proposal-fields'), [
      { opacity: .45, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }
    ], { duration: 330 });
  });
  document.addEventListener('pharmacy-selection-change', () => {
    animate(document.querySelector('.pharmacy-card-content'), [
      { opacity: .4, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }
    ], { duration: 350 });
  });
  document.addEventListener('pharmacy-view-change', () => {
    const panel = document.querySelector('#map-view:not([hidden]), #list-view:not([hidden])');
    if (pending.has(panel)) reveal(panel, true);
    animate(panel, [{ opacity: .3 }, { opacity: 1 }], { duration: 350 });
  });
  document.querySelectorAll('.faq details').forEach(details => {
    details.addEventListener('toggle', () => {
      if (details.open) animate(details.querySelector('p'), [
        { opacity: 0, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }
      ], { duration: 350 });
    });
  });
  const dialog = document.getElementById('privacy-dialog');
  new MutationObserver(() => {
    if (dialog.open) animate(dialog, [
      { opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }
    ], { duration: 400 });
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  const nav = document.querySelector('.main-nav');
  new MutationObserver(() => {
    if (nav.classList.contains('open')) animate(nav, [
      { opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }
    ], { duration: 300 });
  }).observe(nav, { attributes: true, attributeFilter: ['class'] });
})();

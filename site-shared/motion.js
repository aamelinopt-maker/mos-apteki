/* Original scroll entrance: staggered opacity + 22px, without changing layout. */
(() => {
  'use strict';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const pending = new Set();
  const running = new Map();
  let observer;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  function animate(element, keyframes, options = {}) {
    if (!element || preference.matches || !element.animate) return;
    running.get(element)?.cancel();
    const animation = element.animate(keyframes, { duration: 650, easing, ...options });
    running.set(element, animation);
    const clean = () => { if (running.get(element) === animation) running.delete(element); };
    animation.addEventListener('finish', clean, { once: true });
    animation.addEventListener('cancel', clean, { once: true });
  }
  function fade(element, { from = 0, duration = 480 } = {}) {
    animate(element, [{ opacity: from }, { opacity: 1 }], { duration });
  }
  function reveal(element, immediate = false) {
    if (!pending.delete(element)) return;
    observer?.unobserve(element);
    element.classList.remove('motion-pending');
    element.dataset.revealed = 'true';
    if (immediate) { running.get(element)?.cancel(); return; }
    const isMap = element.classList.contains('map-view');
    animate(element, [
      { opacity: 0, transform: isMap ? 'none' : 'translateY(22px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 780, delay: Number(element.dataset.revealDelay || 0), fill: 'backwards' });
  }
  const selector = [
    '.hero h1', '.hero-description', '.hero-summary', '.hero-actions',
    '.benefits-inner > div',
    '.network-overview > .section-heading', '.network-copy',
    '.network-goals > h2', '.network-goals-list > li', '.care-banner h2',
    '.products-image', '.suppliers-content', '.advertising-content', '.ad-preview',
    '.pharmacies > .container > .section-heading', '.map-toolbar', '.map-view', '.map-bottom > *',
    '.cooperation > .container > .section-heading', '.steps li', '.cooperation-note',
    '.faq h2', '.faq details', '.contact-content', '.proposal-form', '.footer-inner'
  ].join(',');
  const groups = document.querySelectorAll(selector);
  if (!preference.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) reveal(entry.target); });
    }, { threshold: .06, rootMargin: '0px 0px -24px 0px' });
    groups.forEach(element => {
      const siblings = [...element.parentElement.children].filter(child => child.matches(selector));
      element.dataset.revealDelay = String(Math.min(siblings.indexOf(element) * 65, 195));
      const rect = element.getBoundingClientRect();
      // Restored scroll positions and deep links must not hide visible content.
      if ((location.hash || scrollY > 0) && rect.top < innerHeight && rect.bottom > 0) {
        element.dataset.revealed = 'true';
        return;
      }
      element.classList.add('motion-pending');
      pending.add(element);
      observer.observe(element);
    });
    if (!location.hash && scrollY === 0) fade(document.querySelector('.hero-picture'), { from: .35, duration: 1100 });
  } else groups.forEach(element => { element.dataset.revealed = 'true'; });

  function showContaining(element) {
    if (!(element instanceof Element)) return;
    for (const candidate of [...pending]) {
      if (candidate === element || candidate.contains(element) || element.contains(candidate)) reveal(candidate, true);
    }
    for (const [candidate, animation] of [...running]) {
      if (candidate === element || candidate.contains(element) || element.contains(candidate)) animation.cancel();
    }
  }
  document.addEventListener('focusin', event => showContaining(event.target));
  function showAnchor() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (id) showContaining(document.getElementById(id));
  }
  addEventListener('hashchange', showAnchor);
  addEventListener('pageshow', showAnchor);
  showAnchor();
  preference.addEventListener('change', () => {
    if (!preference.matches) return;
    observer?.disconnect();
    [...pending].forEach(element => reveal(element, true));
    [...running.values()].forEach(animation => animation.cancel());
  });
  document.addEventListener('ad-format-change', () => {
    fade(document.querySelector('.format-stage'), { from: .45, duration: 180 });
  });
  document.addEventListener('pharmacy-view-change', () => {
    const panel = document.querySelector('#map-view:not([hidden]), #list-view:not([hidden])');
    if (pending.has(panel)) reveal(panel, true);
    fade(panel, { from: .75, duration: 160 });
  });
  const dialog = document.getElementById('privacy-dialog');
  new MutationObserver(() => { if (dialog.open) fade(dialog, { from: .6, duration: 160 }); }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  const nav = document.querySelector('.main-nav');
  new MutationObserver(() => { if (nav.classList.contains('open')) fade(nav, { from: .6, duration: 160 }); }).observe(nav, { attributes: true, attributeFilter: ['class'] });
})();

(() => {
  'use strict';
  const mobile = matchMedia('(max-width: 767px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.header');
  const bar = document.querySelector('.mobile-bottom-nav');
  const sheet = document.getElementById('mobile-sheet');
  if (!header || !bar || !sheet) return;
  const root = document.documentElement;
  const toggles = [...bar.querySelectorAll('[data-mobile-panel]')];
  const panels = [...sheet.querySelectorAll('[data-mobile-content]')];
  function measure() {
    if (!mobile.matches) return;
    root.style.setProperty('--mobile-header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`);
    root.style.setProperty('--mobile-bottom-height', `${Math.ceil(bar.getBoundingClientRect().height)}px`);
  }
  const observer = new ResizeObserver(measure);
  observer.observe(header); observer.observe(bar);
  measure();
  let transition, closing;
  function animate(opening) {
    transition?.cancel();
    if (reducedMotion.matches || !sheet.animate) return Promise.resolve();
    const offset = sheet.dataset.panel === 'menu' ? 'translateX(100%)' : 'translateY(32px)';
    const outside = { transform: offset, opacity: sheet.dataset.panel === 'menu' ? 1 : 0 };
    const inside = { transform: 'translate(0, 0)', opacity: 1 };
    const animation = sheet.animate(opening ? [outside, inside] : [inside, outside], {
      duration: opening ? 300 : 220,
      easing: opening ? 'cubic-bezier(.22, 1, .36, 1)' : 'cubic-bezier(.4, 0, 1, 1)',
      fill: 'both'
    });
    transition = animation;
    return animation.finished.catch(() => {}).then(() => {
      if (transition === animation) { animation.cancel(); transition = null; }
    });
  }
  function close(immediate = false) {
    if (!sheet.open) return Promise.resolve();
    if (immediate || reducedMotion.matches) {
      transition?.cancel(); transition = null;
      sheet.close(); return Promise.resolve();
    }
    if (!closing) closing = animate(false).then(() => {
      if (sheet.open) sheet.close();
    }).finally(() => { closing = null; });
    return closing;
  }
  function clearState() {
    root.classList.remove('mobile-sheet-open');
    toggles.forEach(button => button.setAttribute('aria-expanded', 'false'));
  }
  sheet.addEventListener('close', clearState);
  sheet.addEventListener('cancel', event => { event.preventDefault(); void close(); });
  toggles.forEach(button => button.addEventListener('click', () => {
    if (!mobile.matches) return;
    const panel = button.dataset.mobilePanel;
    panels.forEach(element => element.hidden = element.dataset.mobileContent !== panel);
    sheet.dataset.panel = panel;
    document.getElementById('mobile-sheet-title').textContent = panel === 'menu' ? 'Меню' : 'Контакты';
    toggles.forEach(element => element.setAttribute('aria-expanded', String(element === button)));
    if (!sheet.open) sheet.showModal();
    root.classList.add('mobile-sheet-open');
    void animate(true);
  }));
  sheet.querySelector('[data-mobile-close]').addEventListener('click', () => { void close(); });
  sheet.addEventListener('click', event => { if (event.target === sheet) {
    const rect = sheet.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) void close();
  }});
  sheet.querySelectorAll('a:not([href^="#"])').forEach(link => link.addEventListener('click', () => { void close(); }));
  document.querySelectorAll('[data-mobile-form], [data-mobile-target], .mobile-sheet a[href^="#"]').forEach(link => {
    link.addEventListener('click', async event => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      await close();
      // Let the modal return focus before moving to the selected content.
      requestAnimationFrame(() => {
        const focus = link.hasAttribute('data-mobile-form') ? target.querySelector('input:not([type=hidden])') : target;
        if (focus) { if (!focus.matches('input,button,a,textarea,select')) focus.setAttribute('tabindex','-1'); focus.focus({preventScroll:true}); }
        target.scrollIntoView({behavior: reducedMotion.matches ? 'instant' : 'smooth', block:'start'});
      });
    });
  });
  mobile.addEventListener('change', () => { if (!mobile.matches) { void close(true); clearState(); } measure(); });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) transition?.finish(); });
})();

/* Page-specific content only; shared navigation/form/map live in reference modules. */
(() => {
  'use strict';
  function updateFormatCopy() {
    const active = document.querySelector('.ad-tab.active')?.dataset.format;
    document.querySelectorAll('[data-format-copy]').forEach(panel => { panel.hidden = panel.dataset.formatCopy !== active; });
  }
  document.addEventListener('ad-format-change', updateFormatCopy);
  updateFormatCopy();
})();

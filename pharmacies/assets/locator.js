/* Page-specific directory: reference map, all published addresses, sticky map. */
(() => {
  'use strict';
  const root = document.querySelector('.pharmacy-locator');
  if (!root || !window.PharmacyMap) return;
  const pharmacies = window.PHARMACIES || [];
  const byId = new Map(pharmacies.map(p => [p.id, p]));
  const regionButtons = [...root.querySelectorAll('[data-directory-region]')];
  const pharmacyButtons = [...root.querySelectorAll('[data-directory-pharmacy]')];
  const status = root.querySelector('#locator-status');
  const count = root.querySelector('#locator-count');
  const reset = root.querySelector('[data-directory-reset]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px)');
  let region = null;
  let selected = null;

  function fitZoomControl(instance) {
    if (!instance.map) return;
    const compact = mobile.matches || instance.element.clientHeight < 352;
    instance.map.controls.get('zoomControl').options.set({size: compact ? 'small' : 'large', position: {left: 10, top: compact ? 10 : 108}});
  }
  class DirectoryMap extends window.PharmacyMap {
    showError() {
      this.element.removeAttribute('aria-busy');
      const panel = document.createElement('div');
      panel.className = 'yandex-map-state yandex-map-error'; panel.setAttribute('role', 'status');
      const message = document.createElement('p'); message.textContent = 'Для карты нужен интернет. Все адреса и телефоны доступны в списке.';
      const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'button button-outline'; retry.textContent = 'Повторить загрузку';
      retry.addEventListener('click', () => {
        this.map?.destroy(); this.map = null; this.placemarks.clear(); this.showLoading(); this.ready = this.initialize();
      });
      panel.append(message, retry); this.element.replaceChildren(panel);
    }
    syncItems() {
      if (!this.map) return;
      this.map.balloon.close();
      // A short, fixed directory uses individual pins, so muted regions stay muted.
      this.clusterer.removeAll(); this.map.geoObjects.removeAll();
      this.items.forEach(p => this.map.geoObjects.add(this.placemarks.get(p.id)));
      const redundant = [];
      this.map.controls.each(control => { if (control.data?.get('content') === 'Все аптеки') redundant.push(control); });
      redundant.forEach(control => this.map.controls.remove(control));
      fitZoomControl(this);
      this.fit(); this.render();
    }
    render() {
      super.render();
      if (!this.map) return;
      for (const p of pharmacies) {
        const inRegion = !region || p.region === region;
        const active = selected === p.id;
        this.placemarks.get(p.id)?.options.set({iconColor: active ? '#00631f' : inRegion ? '#008e29' : '#97a2b5', zIndex: active ? 1000 : inRegion ? 100 : 0});
      }
      this.element.dataset.activeRegion = region || 'all';
      this.element.dataset.highlightedCount = String(region ? pharmacies.filter(p => p.region === region).length : pharmacies.length);
    }
    fit(items) {
      super.fit(items || (region ? pharmacies.filter(p => p.region === region) : this.items));
    }
  }
  const map = new DirectoryMap(root.querySelector('#locator-map'), pharmacies, p => selectPharmacy(p, true));
  window.directoryMap = map;

  function updateList() {
    regionButtons.forEach(button => {
      const active = button.dataset.directoryRegion === region;
      button.setAttribute('aria-pressed', String(active));
      button.closest('.locator-region').classList.toggle('is-active', active);
    });
    pharmacyButtons.forEach(button => {
      const active = Number(button.dataset.directoryPharmacy) === selected;
      button.setAttribute('aria-pressed', String(active));
      button.closest('.locator-entry').classList.toggle('is-selected', active);
    });
    reset.hidden = !region && !selected;
    if (selected) {
      const p = byId.get(selected); status.textContent = p.city; count.textContent = p.address;
    } else if (region) {
      const button = regionButtons.find(b => b.dataset.directoryRegion === region);
      status.textContent = button.dataset.mapLabel || button.dataset.regionLabel;
      count.textContent = `Адресов в регионе: ${pharmacies.filter(p => p.region === region).length}`;
    } else {
      status.textContent = 'Все регионы'; count.textContent = `${pharmacies.length} адресов на карте`;
    }
  }
  function selectRegion(value) {
    region = region === value ? null : value; selected = null;
    map.selectedId = null; map.activeSelection = false; map.pendingFocus = null;
    map.map?.balloon.close(); updateList(); map.fit(); map.render();
  }
  function selectPharmacy(p, fromMap = false) {
    if (!p) return;
    region = p.region; selected = p.id; updateList();
    map.select(p.id, {active: true, focus: !fromMap, popup: !fromMap});
    map.render();
    if (fromMap) {
      const button = pharmacyButtons.find(b => Number(b.dataset.directoryPharmacy) === p.id);
      button?.focus({preventScroll: true});
      button?.scrollIntoView({block: 'start', behavior: reduced.matches ? 'instant' : 'smooth'});
    }
  }
  regionButtons.forEach(button => button.addEventListener('click', () => selectRegion(button.dataset.directoryRegion)));
  pharmacyButtons.forEach(button => button.addEventListener('click', () => selectPharmacy(byId.get(Number(button.dataset.directoryPharmacy)))));
  reset.addEventListener('click', () => {
    region = null; selected = null; map.selectedId = null; map.activeSelection = false; map.pendingFocus = null;
    map.map?.balloon.close(); updateList(); map.fit(); map.render();
  });
  map.ready.then(ok => {
    if (!ok) return;
    if (selected) map.select(selected, {active: true, focus: true, popup: true});
    else map.fit();
    map.render();
  });
  const panel = root.querySelector('.locator-map-panel');
  const measure = () => {
    const height = panel.getBoundingClientRect().height;
    const header = document.querySelector('.header').getBoundingClientRect().height;
    const bottom = document.querySelector('.mobile-bottom-nav').getBoundingClientRect().height;
    const readingRoom = 6 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    root.classList.toggle('locator-map-static', mobile.matches && height + header + bottom + readingRoom > innerHeight);
    root.style.setProperty('--locator-panel-height', `${height}px`);
    root.style.setProperty('--locator-caption-height', `${root.querySelector('.locator-caption').getBoundingClientRect().height}px`);
    fitZoomControl(map);
    map.invalidate();
  };
  new ResizeObserver(measure).observe(panel);
  mobile.addEventListener('change', measure);
  updateList(); measure();
})();

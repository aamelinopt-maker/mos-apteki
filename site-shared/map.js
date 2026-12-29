/* Yandex Maps JS API 2.1, using the connection from the current mos-apteki.ru site. */
(() => {
  'use strict';
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  let loader;

  function loadYandex() {
    if (window.ymaps?.Map) return new Promise((resolve, reject) => window.ymaps.ready(() => resolve(window.ymaps), reject));
    if (loader) return loader;
    // Keep the connection used by the published reference. SDK availability
    // is checked at runtime; configuration alone does not determine success.
    const config = window.PHARMACY_MAP_CONFIG || {};
    const apiUrl = new URL(config.apiUrl || 'https://api-maps.yandex.ru/2.1/');
    loader = new Promise((resolve, reject) => {
      const url = new URL(apiUrl);
      url.searchParams.set('lang', config.lang || 'ru_RU');
      if (config.apiKey) url.searchParams.set('apikey', config.apiKey);
      const script = document.createElement('script');
      script.src = url.href; script.async = true; script.dataset.yandexMapLoader = 'true';
      const timeout = setTimeout(() => finish(new Error('Map loading timed out')), 25000);
      let complete = false;
      function finish(error) {
        if (complete) return; complete = true; clearTimeout(timeout);
        if (error) { script.remove(); loader = null; reject(error); }
        else resolve(window.ymaps);
      }
      script.onload = () => {
        if (!window.ymaps?.ready) return finish(new Error('Map API unavailable'));
        window.ymaps.ready(() => finish(), error => finish(error || new Error('Map API failed')));
      };
      script.onerror = () => finish(new Error('Map connection failed'));
      document.head.append(script);
    });
    return loader;
  }

  class PharmacyMap {
    constructor(element, pharmacies, onSelect) {
      this.element = element;
      this.pharmacies = pharmacies;
      this.items = pharmacies;
      this.onSelect = onSelect;
      this.selectedId = null;
      this.activeSelection = false;
      this.map = null;
      this.placemarks = new Map();
      this.element.dataset.provider = 'yandex';
      this.element.dataset.count = pharmacies.length;
      this.showLoading();
      this.ready = this.initialize();
      this.resizeObserver = new ResizeObserver(() => {
        cancelAnimationFrame(this.resizeFrame);
        this.resizeFrame = requestAnimationFrame(() => this.invalidate());
      });
      this.resizeObserver.observe(element);
    }

    async initialize() {
      try {
        const ymaps = await loadYandex();
        this.element.replaceChildren();
        this.map = new ymaps.Map(this.element, {
          center: [43.05, 45.9], zoom: 7,
          controls: ['zoomControl', 'fullscreenControl', 'typeSelector'],
          behaviors: ['drag', 'dblClickZoom', 'multiTouch', 'scrollZoom']
        }, { autoFitToViewport: 'always' });
        this.clusterer = new ymaps.Clusterer({
          preset: 'islands#invertedGreenClusterIcons',
          groupByCoordinates: false,
          clusterDisableClickZoom: false,
          clusterOpenBalloonOnClick: false,
          geoObjectHideIconOnBalloonOpen: false,
          gridSize: 48
        });
        for (const pharmacy of this.pharmacies) {
          const marker = new ymaps.Placemark([pharmacy.lat, pharmacy.lng], {
            pharmacyId: pharmacy.id,
            balloonContentHeader: escapeHTML(pharmacy.city),
            balloonContentBody: `<div class="pharmacy-popup"><p>${escapeHTML(pharmacy.address)}</p></div>`,
            balloonContentFooter: `<a class="pharmacy-popup-phone" href="tel:${escapeHTML(pharmacy.phone)}">${escapeHTML(pharmacy.phone.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '8 ($1) $2-$3-$4'))}</a>`,
            hintContent: `${escapeHTML(pharmacy.city)}, ${escapeHTML(pharmacy.address)}`
          }, { preset: 'islands#greenCircleDotIcon', iconColor: '#008e29', hideIconOnBalloonOpen: false });
          marker.events.add('click', () => {
            this.selectedId = pharmacy.id; this.activeSelection = true;
            this.onSelect(pharmacy); this.render();
          });
          this.placemarks.set(pharmacy.id, marker);
        }
        this.map.geoObjects.add(this.clusterer);
        const overview = new ymaps.control.Button({ data: { content: 'Все аптеки', title: 'Показать все найденные аптеки' }, options: { selectOnClick: false, maxWidth: 150 } });
        overview.events.add('click', () => this.fit());
        this.map.controls.add(overview, { float: 'left' });
        this.map.events.add('boundschange', () => this.render());
        this.element.dataset.state = 'ready';
        this.element.removeAttribute('aria-busy');
        this.syncItems();
        this.invalidate();
        return true;
      } catch (error) {
        this.element.dataset.state = 'error';
        this.showError();
        return false;
      }
    }

    showLoading() {
      this.element.dataset.state = 'loading'; this.element.setAttribute('aria-busy', 'true');
      const box = document.createElement('div'); box.className = 'yandex-map-state'; box.setAttribute('role', 'status');
      box.innerHTML = '<span class="yandex-map-spinner" aria-hidden="true"></span><p>Загружаем Яндекс Карту…</p>';
      this.element.replaceChildren(box);
    }

    showError() {
      this.element.removeAttribute('aria-busy');
      const box = document.createElement('div'); box.className = 'yandex-map-state yandex-map-error'; box.setAttribute('role', 'status');
      const title = document.createElement('strong'); title.textContent = 'Не удалось загрузить Яндекс Карту';
      const text = document.createElement('p'); text.textContent = 'Выберите аптеку в списке: там доступны адрес, телефон и маршрут в Яндекс Картах.';
      const chooseList = document.createElement('button'); chooseList.type = 'button'; chooseList.className = 'button'; chooseList.textContent = 'Посмотреть адреса';
      chooseList.addEventListener('click', () => {
        document.querySelector('[data-view="list"]').click();
        document.querySelector('.list-pharmacy')?.focus({ preventScroll: true });
      });
      const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'button button-outline'; retry.textContent = 'Повторить загрузку';
      retry.addEventListener('click', () => { this.map?.destroy(); this.map = null; this.placemarks.clear(); this.showLoading(); this.ready = this.initialize(); });
      const link = document.createElement('a'); link.className = 'yandex-map-external'; link.textContent = 'Открыть в Яндекс Картах ↗'; link.target = '_blank'; link.rel = 'noopener noreferrer';
      const url = new URL('https://yandex.ru/maps/');
      url.searchParams.set('ll', '45.9,43.05'); url.searchParams.set('z', '7');
      url.searchParams.set('pt', this.items.map(p => `${p.lng},${p.lat},pm2gnm${p.id}`).join('~'));
      link.href = url.href;
      box.append(title, text, chooseList, retry, link); this.element.replaceChildren(box);
    }

    syncItems() {
      if (!this.map) return;
      this.map.balloon.close();
      this.clusterer.removeAll();
      this.clusterer.add(this.items.map(p => this.placemarks.get(p.id)));
      this.fit();
      this.render();
    }

    setItems(items) {
      this.items = items; this.pendingFocus = null;
      this.element.dataset.count = items.length;
      this.syncItems();
    }

    fit(items = this.items) {
      if (!this.map || !items.length) return;
      if (!this.element.clientWidth) { this.pendingFit = true; return; }
      if (items.length === 1) this.map.setCenter([items[0].lat, items[0].lng], 14, { duration: 0 });
      else {
        const latitudes = items.map(p => p.lat), longitudes = items.map(p => p.lng);
        this.map.setBounds([[Math.min(...latitudes), Math.min(...longitudes)], [Math.max(...latitudes), Math.max(...longitudes)]], { checkZoomRange: false, zoomMargin: [35, 40, 35, 40], duration: 0 });
      }
    }

    select(id, { active = true, focus = false, popup = false } = {}) {
      this.selectedId = id; this.activeSelection = active;
      this.element.dataset.selected = id;
      if (!this.map) { if (focus) this.pendingFocus = { id, active, focus, popup }; return; }
      if (focus && !this.element.clientWidth) { this.pendingFocus = { id, active, focus, popup }; this.pendingFit = false; this.render(); return; }
      const pharmacy = this.items.find(p => p.id === id);
      if (pharmacy && focus) this.map.setCenter([pharmacy.lat, pharmacy.lng], 15, { duration: 0 }).then(() => { if (popup && this.selectedId === id) this.placemarks.get(id).balloon.open(); });
      this.render();
    }

    render() {
      if (!this.map) return;
      for (const [id, marker] of this.placemarks) {
        const selected = this.activeSelection && id === this.selectedId;
        marker.options.set({ iconColor: selected ? '#00631f' : '#008e29', zIndex: selected ? 1000 : 0 });
      }
      this.element.dataset.zoom = this.map.getZoom();
      this.element.dataset.count = this.items.length;
      this.element.dispatchEvent(new CustomEvent('maprender', { detail: { provider: 'yandex', count: this.items.length, zoom: this.map.getZoom() } }));
    }

    invalidate() {
      if (!this.map || !this.element.clientWidth || !this.element.clientHeight) return;
      this.map.container.fitToViewport();
      if (this.pendingFocus) { const pending = this.pendingFocus; this.pendingFocus = null; this.select(pending.id, pending); }
      else if (this.pendingFit) { this.pendingFit = false; this.fit(); }
      this.render();
    }
  }
  window.PharmacyMap = PharmacyMap;
})();

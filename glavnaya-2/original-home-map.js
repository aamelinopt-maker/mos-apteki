(() => {
  'use strict';
  const box = document.getElementById('map');
  if (!box) return;
  const host = document.createElement('div'); host.className = 'offline-map-host';
  const fallback = document.createElement('div'); fallback.className = 'offline-map-fallback';
  fallback.setAttribute('role','status');
  fallback.hidden = true;
  box.dataset.mapState = 'loading';
  box.setAttribute('aria-busy', 'true');
  const message = document.createElement('p');
  message.textContent = 'Для интерактивной карты нужен интернет. Адреса и телефоны аптек доступны на странице «Аптеки».';
  const retry = document.createElement('button'); retry.type='button'; retry.className='button button-outline'; retry.textContent='Загрузить карту';
  fallback.append(message,retry); box.append(host,fallback);
  let map, loading = false, provider, watchdog, tileCheck;
  function showFallback() { fallback.hidden=false; box.dataset.mapState='error'; box.removeAttribute('aria-busy'); }
  function init() {
    if (map) return;
    try {
      map = new ymaps.Map(host, {center:[43.31131474649008,45.788203981228236], controls:['zoomControl'], zoom:box.id === 'map2' ? 7 : 9});
      window.offlineMapInstance = map;
      for (const point of window.offlineMapData) {
        map.geoObjects.add(new ymaps.Placemark([point.VALUE0,point.VALUE1], {
          hintContent:point.NAME, balloonContent:'<div class="popover">'+point.PREVIEW_TEXT+'</div>'
        }, {iconLayout:'default#image',iconImageHref:window.offlineMapIcon,iconImageSize:[27,40],iconImageOffset:[-13,-38],balloonMaxWidth:300,balloonOffset:[120,100],hideIconOnBalloonOpen:false}));
      }
      map.behaviors.disable('scrollZoom');
      // Confirm decoded tiles, rather than treating API script loading as map readiness.
      const container = map.layers.get(0).get(0)._tileContainer;
      if (!container?.tiles) throw new Error('Недоступен контейнер тайлов');
      const checkTiles = () => {
        let count = 0, ready = true;
        container.tiles.each(tile => { count++; ready = ready && tile.isReady(); });
        // Mobile Yandex rendering can use CSS backgrounds instead of canvas/img.
        const rendered = host.querySelector('canvas, img, [class*="ground-pane"] [style*="background-image"]');
        if (count && ready && rendered) {
          fallback.hidden=true; loading=false; clearTimeout(watchdog);
          box.dataset.mapState='ready'; box.removeAttribute('aria-busy');
          container.events.remove('ready', checkTiles);
          clearInterval(tileCheck);
        }
      };
      tileCheck = setInterval(checkTiles, 400);
      container.events.add('ready', checkTiles);
      checkTiles();
    } catch (error) { loading=false; showFallback(); console.warn('Карта недоступна', error); }
  }
  function load() {
    if (map && fallback.hidden) { map.container.fitToViewport(); return; }
    if (loading) return;
    clearTimeout(watchdog);
    if (map) { clearInterval(tileCheck); map.destroy(); map=null; }
    if (!navigator.onLine) { showFallback(); return; }
    loading=true;
    fallback.hidden=true; box.dataset.mapState='loading'; box.setAttribute('aria-busy','true');
    watchdog=setTimeout(() => { loading=false; showFallback(); },15000);
    if (window.ymaps) { ymaps.ready(init); return; }
    provider?.remove();
    provider=document.createElement('script');
    provider.src='https://api-maps.yandex.ru/2.1/?lang=ru_RU';
    provider.onload=()=>ymaps.ready(init);
    provider.onerror=()=>{ loading=false; clearTimeout(watchdog); showFallback(); };
    document.head.append(provider);
  }
  retry.addEventListener('click',load);
  window.addEventListener('online',load);
  window.addEventListener('offline',showFallback);
  load();
})();

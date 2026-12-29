/* Start immediately, verify rendered tiles, and recover from transient failures. */
(() => {
  'use strict';
  const box=document.getElementById('map2');
  if(!box)return;
  const host=document.createElement('div');host.className='offline-map-host';
  const status=document.createElement('div');status.className='offline-map-fallback';status.setAttribute('role','status');
  const message=document.createElement('p');
  const retry=document.createElement('button');retry.type='button';retry.className='button button-outline';retry.textContent='Загрузить карту';
  status.append(message,retry);box.append(host,status);
  let map,script,watchdog,poll,retryTimer,generation=0,attempt=0,loading=false;
  function clearTimers(){clearTimeout(watchdog);clearTimeout(retryTimer);clearInterval(poll);}
  function ready(token){
    if(token!==generation)return;
    clearTimers();loading=false;attempt=0;status.hidden=true;box.dataset.mapState='ready';box.removeAttribute('aria-busy');
  }
  function failed(token){
    if(token!==generation)return;
    clearTimers();loading=false;
    if(navigator.onLine && attempt<3){retryTimer=setTimeout(load,attempt*1500);return;}
    box.dataset.mapState='error';box.removeAttribute('aria-busy');status.hidden=false;retry.hidden=false;
    message.textContent='Не удалось загрузить карту. Проверьте подключение к интернету и попробуйте ещё раз. Адреса аптек доступны рядом с картой.';
  }
  function initialize(token){
    if(token!==generation)return;
    try{
      if(!window.ymaps?.Map)throw new Error('Map API not ready');
      map=new ymaps.Map(host,{center:[43.31131474649008,45.788203981228236],zoom:7,controls:['zoomControl']});
      window.offlineMapInstance=map;
      for(const point of window.offlineMapData){
        map.geoObjects.add(new ymaps.Placemark([point.VALUE0,point.VALUE1],{
          hintContent:point.NAME,balloonContent:'<div class="popover">'+point.PREVIEW_TEXT+'</div>'
        },{iconLayout:'default#image',iconImageHref:window.offlineMapIcon,iconImageSize:[27,40],iconImageOffset:[-13,-38],balloonMaxWidth:300,balloonOffset:[120,100],hideIconOnBalloonOpen:false}));
      }
      map.behaviors.disable('scrollZoom');
      const check=()=>{
        if(token!==generation)return;
        // The tile container can appear after Map construction on a slow device.
        const tiles=map.layers.get(0)?.get(0)?._tileContainer?.tiles;
        if(!tiles)return;
        let count=0,loaded=true;tiles.each(tile=>{count++;loaded=loaded&&tile.isReady();});
        const rendered=host.querySelector('canvas,img,[class*="ground-pane"] [style*="background-image"]');
        if(count&&loaded&&rendered)ready(token);
      };
      poll=setInterval(check,300);check();
    }catch{failed(token);}
  }
  function load(){
    if(loading)return;
    clearTimers();const token=++generation;attempt++;
    map?.destroy();map=null;window.offlineMapInstance=null;host.replaceChildren();
    loading=true;box.dataset.mapState='loading';box.setAttribute('aria-busy','true');status.hidden=false;retry.hidden=true;
    message.textContent='Карта загружается…';
    if(!navigator.onLine){failed(token);return;}
    watchdog=setTimeout(()=>failed(token),25000);
    if(window.ymaps?.ready){ymaps.ready(()=>initialize(token),()=>failed(token));return;}
    script?.remove();script=document.createElement('script');script.async=true;
    script.src='https://api-maps.yandex.ru/2.1/?lang=ru_RU';
    script.onload=()=>{if(window.ymaps?.ready)ymaps.ready(()=>initialize(token),()=>failed(token));else failed(token);};
    script.onerror=()=>failed(token);document.head.append(script);
  }
  retry.addEventListener('click',()=>{attempt=0;load();});
  window.addEventListener('online',()=>{attempt=0;if(box.dataset.mapState!=='ready')load();});
  window.addEventListener('offline',()=>{clearTimers();generation++;loading=false;status.hidden=false;retry.hidden=false;box.dataset.mapState='error';box.removeAttribute('aria-busy');message.textContent='Для карты нужен интернет. Адреса аптек доступны рядом с картой.';});
  new ResizeObserver(()=>{if(map){map.container.fitToViewport();}}).observe(box);
  load();
})();

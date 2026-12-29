(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  if (document.querySelector("#pharmacy-map")) {
  const pharmacies = window.PHARMACIES || [];
  const region = $('#region');
  const search = $('#pharmacy-search');
  const map = $('#map-view');
  const list = $('#list-view');
  let selectedId = 1;
  let visiblePharmacies = pharmacies;
  let selectionTouched = false;

  const pharmacyMap = new window.PharmacyMap($('#pharmacy-map'), pharmacies, p => updateSelection(p));
  window.pharmacyMap = pharmacyMap;

  const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const formatPhone = value => value.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '8 ($1) $2-$3-$4');
  function updateSelection(pharmacy, touched = true, focus = false) {
    if (!pharmacy) return;
    const changed = selectedId !== pharmacy.id;
    selectedId = pharmacy.id;
    selectionTouched = touched;
    $('#selected-city').textContent = pharmacy.city;
    $('#selected-address').textContent = pharmacy.address.replaceAll('д.', '').replace(/,\s*$/, '').trim();
    $('#selected-phone').textContent = formatPhone(pharmacy.phone);
    $('#selected-phone').href = `tel:${pharmacy.phone}`;
    $('#selected-call').href = `tel:${pharmacy.phone}`;
    $('#selected-route').href = `https://yandex.ru/maps/?mode=routes&rtext=~${encodeURIComponent(`${pharmacy.city}, ${pharmacy.address}`)}&rtt=auto`;
    pharmacyMap.select(pharmacy.id, { active: touched, focus, popup: focus });
    $$('.list-pharmacy').forEach(button => {
      const active = Number(button.dataset.id) === selectedId;
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (changed && touched) document.dispatchEvent(new CustomEvent('pharmacy-selection-change'));
  }
  function resetSearch() {
    region.value = 'all'; search.value = ''; renderPharmacies(); search.focus();
  }
  function emptyList() {
    const box = document.createElement('div');
    box.className = 'list-empty';
    const text = document.createElement('p'); text.textContent = 'Аптеки не найдены. Попробуйте другой город, адрес или регион.';
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'button'; reset.textContent = 'Сбросить поиск'; reset.addEventListener('click', resetSearch);
    box.append(text, reset); return box;
  }
  function renderPharmacies() {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    visiblePharmacies = pharmacies.filter(p => (region.value === 'all' || p.region === region.value) && terms.every(term => normalize(`${p.city} ${p.address}`).includes(term)));
    const filtered = region.value !== 'all' || terms.length > 0;
    map.classList.toggle('filtered', filtered);
    const count = visiblePharmacies.length;
    $('#pharmacy-count').textContent = filtered ? `Найдено аптек: ${count}` : '25 адресов, опубликованных на сайте';
    $('.map-empty').hidden = count > 0;
    $('#selected-pharmacy').hidden = count === 0;
    list.replaceChildren();
    pharmacyMap.setItems(visiblePharmacies, { region: region.value });
    visiblePharmacies.forEach(p => {
      const item = document.createElement('button'); item.type = 'button'; item.className = 'list-pharmacy'; item.dataset.id = String(p.id);
      const city = document.createElement('strong'); city.textContent = p.city;
      const address = document.createElement('span'); address.textContent = p.address;
      const phone = document.createElement('span'); phone.textContent = formatPhone(p.phone);
      item.append(city, address, phone); item.addEventListener('click', () => updateSelection(p, true, true)); list.append(item);
    });
    if (!count) list.append(emptyList());
    const selected = visiblePharmacies.find(p => p.id === selectedId) || visiblePharmacies[0];
    updateSelection(selected, filtered || selectionTouched);
  }
  region.addEventListener('change', renderPharmacies);
  search.addEventListener('input', renderPharmacies);
  $$('[data-reset-search]').forEach(button => button.addEventListener('click', resetSearch));
  $$('[data-view]').forEach(button => button.addEventListener('click', () => {
    const isMap = button.dataset.view === 'map';
    map.hidden = !isMap; list.hidden = isMap;
    if (isMap) requestAnimationFrame(() => pharmacyMap.invalidate());
    $$('[data-view]').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
    document.dispatchEvent(new CustomEvent('pharmacy-view-change'));
  }));
  renderPharmacies();

  }

  const adFormats = {
    lightbox: 'Подсвеченное размещение в торговом зале. Подберём аптеки и период размещения под вашу задачу.',
    poster: 'Размещение печатных материалов в зоне ожидания и у касс. Подберём точки и размеры под вашу рекламную задачу.',
    rollup: 'Отдельно стоящие рекламные конструкции для промо и запуска продукта. Обсудим доступные места и период размещения.',
    display: 'Макеты упаковки для привлечения внимания в торговом зале. Обсудим размеры, изготовление и размещение.'
  };
  function selectAd(button) {
    $$('.ad-tab').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-selected', String(active)); item.tabIndex = active ? 0 : -1; });
    const key = button.dataset.format;
    const preview = $('#ad-preview'); preview.dataset.format = key; preview.setAttribute('aria-labelledby', button.id);
    $('#ad-format-description').textContent = adFormats[key];
    const field = $('[name="format"]'); if (field) field.value = key;
    document.dispatchEvent(new CustomEvent('ad-format-change'));
  }
  $$('.ad-tab').forEach(button => button.addEventListener('click', () => selectAd(button)));
  if ($('.ad-tab.active')) selectAd($('.ad-tab.active'));
  function keyboardTabs(selector, keys, activate) {
    $$(selector).forEach((button, index, buttons) => button.addEventListener('keydown', event => {
      let next;
      if (event.key === keys[0]) next = (index + 1) % buttons.length;
      if (event.key === keys[1]) next = (index - 1 + buttons.length) % buttons.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = buttons.length - 1;
      if (next === undefined) return;
      event.preventDefault(); buttons[next].focus(); activate(buttons[next]);
    }));
  }
  keyboardTabs('.ad-tab', ['ArrowDown', 'ArrowUp'], selectAd);
  $$('[data-proposal]').forEach(link => link.addEventListener('click', () => {
    const status = $('#form-status'); if (status) status.hidden = true;
  }));
  const menuToggle = $('.menu-toggle');
  const mainNav = $('.main-nav');
  const companyMenu = $('.nav-company');
  const companyToggle = $('.nav-company > summary');
  function setMenuOpen(expanded) {
    menuToggle.setAttribute('aria-expanded', String(expanded));
    menuToggle.setAttribute('aria-label', expanded ? 'Закрыть меню' : 'Открыть меню');
    mainNav.classList.toggle('open', expanded);
    if (!expanded) companyMenu.open = false;
  }
  menuToggle.addEventListener('click', () => setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true'));
  $$('.main-nav a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('click', event => { if (!companyMenu.contains(event.target)) companyMenu.open = false; });
  document.addEventListener('focusin', event => { if (!companyMenu.contains(event.target)) companyMenu.open = false; });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (companyMenu.open) {
      companyMenu.open = false;
      companyToggle.focus();
      return;
    }
    if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
    const focusInMenu = mainNav.contains(document.activeElement);
    setMenuOpen(false);
    if (focusInMenu) menuToggle.focus();
  });
  const privacyDialog = $('#privacy-dialog');
  $$('[data-privacy]').forEach(button => button.addEventListener('click', () => privacyDialog.showModal()));
  $('#privacy-dialog .dialog-close').addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('click', event => { const box = privacyDialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) privacyDialog.close(); });

  const form = $('#proposal-form');
  if (!form) return;
  const attachment = $('#attachment');
  const status = $('#form-status');
  const submit = $('.submit-button');
  function showStatus(message, error = false) { status.textContent = message; status.classList.toggle('error', error); status.hidden = false; }
  function updateAttachment() {
    const file = attachment.files[0];
    $('#attachment-label').textContent = file ? file.name : 'Прикрепить предложение';
    $('#attachment-label').title = file ? file.name : 'PDF, документы, таблицы, презентации, ZIP или изображения — до 10 МБ';
    $('.remove-file').hidden = !file;
    $('.attachment').classList.toggle('has-file', Boolean(file));
  }
  attachment.addEventListener('change', () => {
    const file = attachment.files[0];
    if (file && file.size > 10 * 1024 * 1024) { attachment.value = ''; showStatus('Размер файла превышает 10 МБ. Выберите файл меньшего размера.', true); }
    else status.hidden = true;
    updateAttachment();
  });
  $('.remove-file').addEventListener('click', () => { attachment.value = ''; updateAttachment(); attachment.focus(); });
  $$('[name="company"],[name="phone"],[name="email"]').forEach(input => input.addEventListener('input', event => event.target.setCustomValidity('')));
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = () => reject(new Error('Не удалось прочитать файл. Попробуйте прикрепить его ещё раз.')); reader.readAsDataURL(file);
    });
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    const personName = String(data.get('name') || '').trim();
    const company = String(data.get('company')).trim();
    const phone = String(data.get('phone') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const isPhone = /^[+\d\s()\-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 10 && phone.replace(/\D/g, '').length <= 15;
    if (!company) { $('[name="company"]').setCustomValidity('Укажите название компании.'); $('[name="company"]').reportValidity(); return; }
    if (!isPhone) { $('[name="phone"]').setCustomValidity('Укажите корректный телефон.'); $('[name="phone"]').reportValidity(); return; }
    if (email && !isEmail) { $('[name="email"]').setCustomValidity('Укажите корректный e-mail.'); $('[name="email"]').reportValidity(); return; }
    if (!form.reportValidity()) return;
    const file = attachment.files[0];
    submit.disabled = true; submit.setAttribute('aria-busy', 'true'); status.hidden = true;
    try {
      if (form.dataset.hosting === 'static') throw new Error('В этой демонстрационной версии отправка заявки недоступна. Свяжитесь с нами по телефону 8 (800) 500-46-24 или напишите на info@mos-apteki.ru.');
      if (location.protocol === 'file:') throw new Error('Для отправки заявки откройте страницу через локальный сервер: npm start. Также можно связаться с нами по телефону или e-mail.');
      const payload = { name: personName, company, phone, email, message, type: data.get('type'), format: data.get('format'), consent: true };
      if (file) payload.attachment = { name: file.name, type: file.type, data: await fileToBase64(file) };
      const response = await fetch('/api/proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(30000) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.id) throw new Error(result.error || 'Не удалось отправить заявку. Попробуйте ещё раз или напишите на info@mos-apteki.ru.');
      form.reset(); $('[name="format"]').value = ($('.ad-tab.active')?.dataset.format || 'lightbox'); updateAttachment();
      showStatus(`Спасибо! Ваше предложение принято. Номер заявки: ${result.id}.`);
    } catch (error) { showStatus(error.name === 'TimeoutError' ? 'Сервер не ответил. Попробуйте ещё раз или свяжитесь с нами по телефону.' : error.message, true); }
    finally { submit.disabled = false; submit.removeAttribute('aria-busy'); }
  });
})();

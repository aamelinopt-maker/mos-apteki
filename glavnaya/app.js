(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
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

  const adFormats = {
    lightbox: ['Лайтбоксы', 'Подсвеченное размещение в торговом зале.'],
    poster: ['Плакаты', 'Размещение печатных материалов в зоне ожидания и у касс. Подберём точки и размеры под вашу рекламную задачу.'],
    rollup: ['Роллапы', 'Отдельно стоящие рекламные конструкции для промо и запуска продукта. Обсудим доступные места и период размещения.'],
    display: ['Объёмные макеты', 'Макеты упаковки для привлечения внимания в торговом зале. Обсудим размеры, изготовление и размещение.']
  };
  function selectAd(button) {
    $$('.ad-tab').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-selected', String(active)); item.tabIndex = active ? 0 : -1; });
    const key = button.dataset.format;
    const preview = $('#ad-preview'); preview.dataset.format = key; preview.setAttribute('aria-labelledby', button.id);
    $('.ad-format-detail').hidden = key === 'lightbox';
    $('.format-stage').hidden = key === 'lightbox';
    $('#ad-format-name').textContent = adFormats[key][0]; $('#ad-format-description').textContent = adFormats[key][1];
    $('[name="format"]').value = key;
    document.dispatchEvent(new CustomEvent('ad-format-change'));
  }
  $$('.ad-tab').forEach(button => button.addEventListener('click', () => selectAd(button)));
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
  function setProposalType(type) {
    $('[name="type"]').value = type;
    $$('[data-proposal-type]').forEach(button => { const active = button.dataset.proposalType === type; button.classList.toggle('active', active); button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1; });
    $('#proposal-fields').setAttribute('aria-labelledby', type === 'supply' ? 'supply-tab' : 'advertising-tab');
    $('[name="message"]').placeholder = type === 'supply' ? 'Опишите, что вы предлагаете' : 'Формат, география и период размещения';
    $('.form-tabs').dataset.active = type;
    document.dispatchEvent(new CustomEvent('proposal-type-change'));
  }
  $$('[data-proposal-type]').forEach(button => button.addEventListener('click', () => setProposalType(button.dataset.proposalType)));
  $$('[data-proposal]').forEach(link => link.addEventListener('click', () => {
    setProposalType(link.dataset.proposal);
    $('#form-status').hidden = true;
  }));
  keyboardTabs('[data-proposal-type]', ['ArrowRight', 'ArrowLeft'], button => setProposalType(button.dataset.proposalType));
  const menuToggle = $('.menu-toggle');
  menuToggle.addEventListener('click', () => { const expanded = menuToggle.getAttribute('aria-expanded') !== 'true'; menuToggle.setAttribute('aria-expanded', String(expanded)); menuToggle.setAttribute('aria-label', expanded ? 'Закрыть меню' : 'Открыть меню'); $('.main-nav').classList.toggle('open', expanded); });
  $$('.main-nav a').forEach(link => link.addEventListener('click', () => { $('.main-nav').classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.setAttribute('aria-label', 'Открыть меню'); }));
  const privacyDialog = $('#privacy-dialog');
  $$('[data-privacy]').forEach(button => button.addEventListener('click', () => privacyDialog.showModal()));
  $('.dialog-close').addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('click', event => { const box = privacyDialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) privacyDialog.close(); });

  const form = $('#proposal-form');
  const attachment = $('#attachment');
  const status = $('#form-status');
  const submit = $('.submit-button');
  function showStatus(message, error = false) { status.textContent = message; status.classList.toggle('error', error); status.hidden = false; }
  function updateAttachment() {
    const file = attachment.files[0];
    $('#attachment-label').textContent = file ? file.name : 'Прикрепить предложение';
    $('#attachment-label').title = file ? file.name : 'PDF, документы, таблицы, презентации, ZIP или изображения — до 10 МБ';
    $('.remove-file').hidden = !file;
  }
  attachment.addEventListener('change', () => {
    const file = attachment.files[0];
    if (file && file.size > 10 * 1024 * 1024) { attachment.value = ''; showStatus('Размер файла превышает 10 МБ. Выберите файл меньшего размера.', true); }
    else status.hidden = true;
    updateAttachment();
  });
  $('.remove-file').addEventListener('click', () => { attachment.value = ''; updateAttachment(); });
  $('[name="contact"]').addEventListener('input', event => event.target.setCustomValidity(''));
  $('[name="company"]').addEventListener('input', event => event.target.setCustomValidity(''));
  $('[name="message"]').addEventListener('input', event => event.target.setCustomValidity(''));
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
    const company = String(data.get('company')).trim();
    const contact = String(data.get('contact')).trim();
    const message = String(data.get('message')).trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const isPhone = /^[+\d\s()\-]+$/.test(contact) && contact.replace(/\D/g, '').length >= 10 && contact.replace(/\D/g, '').length <= 15;
    if (!company) { $('[name="company"]').setCustomValidity('Укажите название компании.'); $('[name="company"]').reportValidity(); return; }
    if (!isEmail && !isPhone) { $('[name="contact"]').setCustomValidity('Укажите корректный телефон или e-mail.'); $('[name="contact"]').reportValidity(); return; }
    if (!message) { $('[name="message"]').setCustomValidity('Кратко опишите ваше предложение.'); $('[name="message"]').reportValidity(); return; }
    if (!form.reportValidity()) return;
    const file = attachment.files[0];
    if (form.dataset.hosting === 'static') {
      const type = data.get('type') === 'advertising' ? 'Реклама в аптеках' : 'Поставки продукции';
      const subject = `${type}: ${company}`;
      const body = [
        `Компания: ${company}`,
        `Контакт: ${contact}`,
        `Направление: ${type}`,
        type === 'Реклама в аптеках' ? `Формат: ${$('.ad-tab.active strong').textContent}` : '',
        '', message,
        file ? `\nВложение: ${file.name}. Прикрепите этот файл к письму вручную.` : '',
        '\nСогласие на обработку персональных данных предоставлено.'
      ].filter(line => line !== '').join('\n');
      const url = `mailto:info@mos-apteki.ru?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      showStatus('Черновик открыт в почтовой программе. Отправьте письмо, чтобы передать предложение.' + (file ? ' Выбранный файл нужно прикрепить к письму вручную.' : ''));
      status.append(document.createTextNode(' '));
      const retry = document.createElement('a');
      retry.href = url; retry.textContent = 'Открыть письмо ещё раз';
      status.append(retry);
      window.location.href = url;
      return;
    }
    submit.disabled = true; submit.setAttribute('aria-busy', 'true'); status.hidden = true;
    try {
      if (location.protocol === 'file:') throw new Error('Для отправки заявки откройте страницу через локальный сервер: npm start. Также можно связаться с нами по телефону или e-mail.');
      const payload = { company, contact, message, type: data.get('type'), format: data.get('format'), consent: true };
      if (file) payload.attachment = { name: file.name, type: file.type, data: await fileToBase64(file) };
      const response = await fetch('/api/proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(30000) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.id) throw new Error(result.error || 'Не удалось отправить заявку. Попробуйте ещё раз или напишите на info@mos-apteki.ru.');
      form.reset(); setProposalType('supply'); $('[name="format"]').value = $('.ad-tab.active').dataset.format; updateAttachment();
      showStatus(`Спасибо! Ваше предложение принято. Номер заявки: ${result.id}.`);
    } catch (error) { showStatus(error.name === 'TimeoutError' ? 'Сервер не ответил. Попробуйте ещё раз или свяжитесь с нами по телефону.' : error.message, true); }
    finally { submit.disabled = false; submit.removeAttribute('aria-busy'); }
  });
})();


; /* Start:"a:4:{s:4:"full";s:57:"/local/templates/hamaltr/js/partnership.js?17815977468751";s:6:"source";s:42:"/local/templates/hamaltr/js/partnership.js";s:3:"min";s:0:"";s:3:"map";s:0:"";}"*/
// ===== PARTNERSHIP PAGE JS =====

(function() {
  'use strict';

  // ===== QUIZ =====
  const QUIZ_TOTAL = 6;
  let quizStep = 1;
  const quizSteps = document.querySelectorAll('.quiz-step');
  const quizBar = document.getElementById('quizBar');
  const quizPrev = document.getElementById('quizPrev');
  const quizNext = document.getElementById('quizNext');
  const quizActions = document.getElementById('quizActions');

  function renderQuiz() {
    quizSteps.forEach(s => s.classList.toggle('active', +s.dataset.step === quizStep));
    if (quizBar) quizBar.style.width = (quizStep / QUIZ_TOTAL * 100) + '%';
    if (quizPrev) quizPrev.style.visibility = quizStep === 1 ? 'hidden' : 'visible';
    if (quizActions) quizActions.style.display = quizStep === QUIZ_TOTAL ? 'none' : 'flex';
    if (quizNext) quizNext.textContent = quizStep === 5 ? 'Отправить' : 'Далее';
  }

  // Option selection for quiz
  document.querySelectorAll('.quiz-options').forEach(group => {
    group.querySelectorAll('.quiz-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        group.querySelectorAll('.quiz-opt').forEach(o => o.classList.remove('sel'));
        opt.classList.add('sel');
      });
    });
  });

  if (quizPrev) {
    quizPrev.addEventListener('click', () => {
      if (quizStep > 1) { quizStep--; renderQuiz(); }
    });
  }
  if (quizNext) {
    quizNext.addEventListener('click', () => {
      if (quizStep < QUIZ_TOTAL) { quizStep++; renderQuiz(); }
    });
  }
  renderQuiz();

  // ===== FORM SUBMIT (bottom contact form) =====
  function submitForm() {
    const company = document.getElementById('company').value.trim();
    const contact = document.getElementById('contact').value.trim();
    const phone   = document.getElementById('phone').value.trim();
    const email   = document.getElementById('email').value.trim();
    const cat     = document.getElementById('category').value;
    if (!company || !contact || !phone || !email || !cat) {
      alert('Пожалуйста, заполните все обязательные поля (*).');
      return;
    }
    document.getElementById('form-fields').style.display = 'none';
    document.getElementById('success-msg').style.display = 'block';
  }

  // ===== FAQ Accordion =====
  function toggleFaq(btn) {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(i => {
      i.classList.remove('open');
      i.querySelector('.faq-question')?.setAttribute('aria-expanded','false');
    });
    if (!isOpen) {
      item.classList.add('open');
      btn.setAttribute('aria-expanded','true');
    }
  }

  // ===== Scroll to partner form =====
  function scrollToForm() {
    const target = document.getElementById('partner-form');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      quizStep = 1;
      renderQuiz();
    }
  }

  // ── Anchor nav highlight ─────────────────────────────
  const sections = document.querySelectorAll('section[id]');
  const anchorLinks = document.querySelectorAll('.anchor-nav__link');
  function onScroll() {
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 160) current = sec.id;
    });
    anchorLinks.forEach(link => {
      // активируем ссылку, если её якорь совпадает с текущим разделом
      if (link.getAttribute('href') === '#' + current) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // ── Smooth internal links ─────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  });

  // Expose functions globally for inline onclick handlers
  window.submitForm = submitForm;
  window.toggleFaq = toggleFaq;
  window.scrollToForm = scrollToForm;

})();

// ── Форматы рекламы: вкладки (после DOM) ─────────────────
(function() {
  'use strict';

  function switchAdFormat(format) {
    const section = document.getElementById('adformats');
    if (!section || !format) return;
    section.querySelectorAll('.adformats-tab-btn').forEach(btn => {
      const isActive = btn.getAttribute('data-format') === format;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    section.querySelectorAll('.adformats-content').forEach(c => c.classList.remove('active'));
    const panel = document.getElementById('format-' + format);
    if (panel) panel.classList.add('active');
  }

  function initAdformats() {
    const section = document.getElementById('adformats');
    if (!section) return;
    section.querySelectorAll('.adformats-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchAdFormat(btn.getAttribute('data-format')));
    });
  }

  window.switchFormat = switchAdFormat;
  window.switchAdFormat = switchAdFormat;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdformats);
  } else {
    initAdformats();
  }
})();

// ===== VIDEO POPUP =====
(function() {
  'use strict';

  const selector = '[data-company-video]';

  function closeFallback() {
    document.querySelector('.video-popup-fallback')?.remove();
    document.documentElement.style.overflow = '';
  }

  function escapeAttr(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function openFallback(src) {
    closeFallback();

    const popup = document.createElement('div');
    popup.className = 'video-popup-fallback';
    popup.innerHTML = [
      '<div class="video-popup-fallback__inner" role="dialog" aria-modal="true">',
      '<button class="video-popup-fallback__close" type="button" aria-label="Закрыть видео">&times;</button>',
      '<video playsinline controls autoplay controlsList="nodownload">',
      '<source src="' + src + '" type="video/mp4">',
      'Ваш браузер не поддерживает видео.',
      '</video>',
      '</div>'
    ].join('');

    popup.addEventListener('click', e => {
      if (e.target === popup || e.target.closest('.video-popup-fallback__close')) {
        closeFallback();
      }
    });

    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(popup);
  }

  function openCompanyVideo(link, event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const src = link.href;

    if (window.Fancybox) {
      window.Fancybox.show([{
        src: [
          '<div class="company-video-popup">',
          '<video playsinline controls autoplay controlsList="nodownload">',
          '<source src="' + escapeAttr(src) + '" type="video/mp4">',
          'Ваш браузер не поддерживает видео.',
          '</video>',
          '</div>'
        ].join(''),
        type: 'html'
      }]);
    } else {
      openFallback(src);
    }

    return false;
  }

  document.addEventListener('click', e => {
    if (e.defaultPrevented) return;

    const link = e.target.closest(selector);
    if (!link) return;

    e.preventDefault();
    openCompanyVideo(link, e);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeFallback();
  });

  window.openCompanyVideo = openCompanyVideo;
})();

// ===== PHONE MASK =====
(function() {
  'use strict';

  function initPhoneMask() {
    if (!window.Inputmask) return;

    document.querySelectorAll('.js-phone-mask').forEach(input => {
      window.Inputmask({
        mask: '+7 (999) 999-99-99',
        showMaskOnHover: false,
        clearIncomplete: true,
      }).mask(input);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPhoneMask);
  } else {
    initPhoneMask();
  }
})();


/* End */
;; /* /local/templates/hamaltr/js/partnership.js?17815977468751*/

(function () {
  'use strict';

  /* Адрес приёмника заявок. Пока пусто — форма честно сообщает,
     что отправка недоступна, и предлагает телефон и Telegram. */
  var FORM_ENDPOINT = '';

  /* Номер счётчика Яндекс.Метрики. Пока пусто — счётчик не загружается. */
  var METRIKA_ID = '';

  var CONSENT_KEY = 'nb_cookie_consent';

  /* ---------- шапка при скролле ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- мобильное меню ---------- */
  var burger = document.querySelector('.burger');
  var mobileNav = document.getElementById('mobile-nav');

  if (burger && mobileNav) {
    var focusables = function () {
      return Array.prototype.slice
        .call(mobileNav.querySelectorAll('a[href], button:not([disabled])'))
        .filter(function (el) { return el.offsetParent !== null; });
    };

    var openMenu = function () {
      mobileNav.hidden = false;
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Закрыть меню');
      document.body.style.overflow = 'hidden';
      var items = focusables();
      if (items.length) items[0].focus();
    };

    var closeMenu = function (returnFocus) {
      mobileNav.hidden = true;
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
      document.body.style.overflow = '';
      if (returnFocus) burger.focus();
    };

    burger.addEventListener('click', function () {
      if (burger.getAttribute('aria-expanded') === 'true') closeMenu(true);
      else openMenu();
    });

    mobileNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (mobileNav.hidden) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }

      if (event.key !== 'Tab') return;

      var items = focusables();
      if (!items.length) return;

      var first = items[0];
      var last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1100 && !mobileNav.hidden) closeMenu(false);
    });
  }

  /* ---------- выбор услуги с карточки ---------- */
  var serviceSelect = document.getElementById('service');
  var serviceButtons = document.querySelectorAll('[data-service]');

  Array.prototype.forEach.call(serviceButtons, function (button) {
    button.addEventListener('click', function () {
      if (!serviceSelect) return;
      var value = button.getAttribute('data-service');
      if (!value) return;
      var hasOption = Array.prototype.some.call(serviceSelect.options, function (option) {
        return option.value === value;
      });
      if (hasOption) serviceSelect.value = value;
    });
  });

  /* ---------- форма ---------- */
  var form = document.getElementById('lead-form');

  if (form) {
    var nameInput = form.querySelector('#name');
    var phoneInput = form.querySelector('#phone');
    var commentInput = form.querySelector('#comment');
    var consentInput = form.querySelector('#consent');
    var honeyInput = form.querySelector('#website');
    var statusEl = document.getElementById('form-status');
    var submitBtn = document.getElementById('submit-btn');

    var nameError = document.getElementById('name-error');
    var phoneError = document.getElementById('phone-error');
    var consentError = document.getElementById('consent-error');

    var startedAt = Date.now();
    var sending = false;

    var setStatus = function (text, type) {
      statusEl.textContent = text;
      statusEl.className = 'form-status' + (type ? ' is-' + type : '');
    };

    var setError = function (input, errorEl, message) {
      if (!input || !errorEl) return;
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
    };

    var clearError = function (input, errorEl) {
      if (!input || !errorEl) return;
      input.removeAttribute('aria-invalid');
      errorEl.hidden = true;
    };

    var phoneDigits = function (value) {
      return String(value).replace(/\D/g, '');
    };

    var isValidPhone = function (value) {
      var digits = phoneDigits(value);
      return digits.length === 11 && digits.charAt(0) === '7';
    };

    var formatPhone = function (value) {
      var digits = phoneDigits(value);
      if (!digits.length) return '';
      if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
      if (digits.charAt(0) !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);

      var out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
      if (digits.length >= 8) out += '-' + digits.slice(7, 9);
      if (digits.length >= 10) out += '-' + digits.slice(9, 11);
      return out;
    };

    if (phoneInput) {
      phoneInput.addEventListener('input', function () {
        var caretToEnd = phoneInput.selectionStart === phoneInput.value.length;
        phoneInput.value = formatPhone(phoneInput.value);
        if (caretToEnd) {
          var end = phoneInput.value.length;
          phoneInput.setSelectionRange(end, end);
        }
        if (isValidPhone(phoneInput.value)) clearError(phoneInput, phoneError);
      });

      phoneInput.addEventListener('blur', function () {
        if (phoneInput.value && !isValidPhone(phoneInput.value)) {
          setError(phoneInput, phoneError, 'Введите телефон полностью в формате +7 (___) ___-__-__.');
        }
      });
    }

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        if (nameInput.value.trim().length >= 2) clearError(nameInput, nameError);
      });
    }

    if (consentInput) {
      consentInput.addEventListener('change', function () {
        if (consentInput.checked) clearError(consentInput, consentError);
      });
    }

    var validate = function () {
      var ok = true;

      if (!nameInput || nameInput.value.trim().length < 2) {
        setError(nameInput, nameError, 'Укажите имя — хотя бы два символа.');
        ok = false;
      }

      if (!phoneInput || !isValidPhone(phoneInput.value)) {
        setError(phoneInput, phoneError, 'Введите телефон полностью в формате +7 (___) ___-__-__.');
        ok = false;
      }

      if (!consentInput || !consentInput.checked) {
        if (consentError) consentError.hidden = false;
        if (consentInput) consentInput.setAttribute('aria-invalid', 'true');
        ok = false;
      }

      return ok;
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) return;

      setStatus('', '');

      if (!validate()) {
        var invalid = form.querySelector('[aria-invalid="true"]');
        if (invalid) invalid.focus();
        return;
      }

      /* антиспам: скрытое поле и слишком быстрое заполнение */
      if (honeyInput && honeyInput.value.trim()) {
        setStatus('Не удалось отправить заявку. Позвоните по телефону или напишите в Telegram.', 'error');
        return;
      }

      if (Date.now() - startedAt < 2500) {
        setStatus('Не удалось отправить заявку. Позвоните по телефону или напишите в Telegram.', 'error');
        return;
      }

      var payload = {
        name: nameInput.value.trim(),
        phone: formatPhone(phoneInput.value),
        service: serviceSelect ? serviceSelect.value : '',
        comment: commentInput ? commentInput.value.trim() : '',
        page: window.location.pathname,
        sentAt: new Date().toISOString()
      };

      var fail = function () {
        setStatus('Не удалось отправить заявку. Позвоните по телефону или напишите в Telegram — поможем записаться.', 'error');
      };

      if (!FORM_ENDPOINT) {
        fail();
        return;
      }

      sending = true;
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      submitBtn.setAttribute('aria-busy', 'true');

      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json().catch(function () { return {}; });
        })
        .then(function (data) {
          if (data && data.ok === false) throw new Error('rejected');

          setStatus('Заявка отправлена. Перезвоним, чтобы согласовать время и формат.', 'success');
          form.reset();
          if (phoneInput) phoneInput.value = '';
          startedAt = Date.now();
        })
        .catch(fail)
        .then(function () {
          sending = false;
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
          submitBtn.removeAttribute('aria-busy');
        });
    });
  }

  /* ---------- cookies и Метрика ---------- */
  var cookieBar = document.getElementById('cookie-bar');

  var loadMetrika = function () {
    if (!METRIKA_ID || window.__nbMetrikaLoaded) return;
    window.__nbMetrikaLoaded = true;

    window.ym = window.ym || function () {
      (window.ym.a = window.ym.a || []).push(arguments);
    };
    window.ym.l = 1 * new Date();

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(script);

    window.ym(METRIKA_ID, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: false
    });
  };

  if (cookieBar) {
    var stored = null;
    try { stored = localStorage.getItem(CONSENT_KEY); } catch (e) {}

    if (!stored) cookieBar.hidden = false;
    if (stored === 'all') loadMetrika();

    cookieBar.addEventListener('click', function (event) {
      var button = event.target.closest('[data-cookie]');
      if (!button) return;

      var value = button.getAttribute('data-cookie');
      try { localStorage.setItem(CONSENT_KEY, value === 'accept' ? 'all' : 'necessary'); } catch (e) {}

      cookieBar.hidden = true;
      if (value === 'accept') loadMetrika();
    });

    var settingsLinks = document.querySelectorAll('[data-cookie-settings]');
    Array.prototype.forEach.call(settingsLinks, function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        try { localStorage.removeItem(CONSENT_KEY); } catch (e) {}
        cookieBar.hidden = false;
        var firstButton = cookieBar.querySelector('[data-cookie]');
        if (firstButton) firstButton.focus();
      });
    });
  }

  /* ---------- год в футере ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();

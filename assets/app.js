/* ==========================================================================
   PATCHA CAFE & RESTAURANT — app.js
   Vanilla JS · no dependencies · no build step
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ config */
  var CONFIG = {
    phoneLocal: '01044324431',
    phoneIntl: '+201044324431',
    wa: '201044324431',
    lat: 30.5695815,
    lng: 31.0110077,
    tz: 'Africa/Cairo',
    /* 0 = Sunday … 6 = Saturday. close > 24 means after midnight. */
    hours: {
      0: { open: 8, close: 26 },
      1: { open: 8, close: 26 },
      2: { open: 8, close: 26 },
      3: { open: 8, close: 26 },
      4: { open: 8, close: 26 },
      5: { open: 13, close: 26 },
      6: { open: 8, close: 26 }
    },
    address: {
      ar: 'شارع جمال عبد الناصر، شبين الكوم، المنوفية، مصر',
      en: 'Gamal Abdel Nasser St., Shebin El Kom, Menoufia, Egypt'
    }
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var lang = 'ar';

  /* --------------------------------------------------------------- utilities */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ----------------------------------------------------------- hours / status */
  function cairoNow() {
    var parts;
    try {
      parts = new Intl.DateTimeFormat('en-US', {
        timeZone: CONFIG.tz, hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit'
      }).formatToParts(new Date());
    } catch (e) {
      parts = new Intl.DateTimeFormat('en-US', { hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit' })
        .formatToParts(new Date());
    }
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var h = parseInt(map.hour, 10) % 24;
    return { day: days[map.weekday], minutes: h * 60 + parseInt(map.minute, 10) };
  }

  function fmtHour(h) {
    h = h % 24;
    var suffix = h < 12 ? (lang === 'ar' ? 'ص' : 'AM') : (lang === 'ar' ? 'م' : 'PM');
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':00 ' + suffix;
  }

  function openState() {
    var n = cairoNow();
    var cur = n.minutes / 60;
    var today = CONFIG.hours[n.day];
    var yest = CONFIG.hours[(n.day + 6) % 7];
    var isOpen = false, closeAt = 0, nextOpen = 0;

    if (cur >= today.open && cur < today.close) { isOpen = true; closeAt = today.close; }
    else if (cur + 24 >= yest.open && cur + 24 < yest.close) { isOpen = true; closeAt = yest.close; }

    if (!isOpen) {
      nextOpen = cur < today.open ? today.open : CONFIG.hours[(n.day + 1) % 7].open;
    }
    return { isOpen: isOpen, closeAt: closeAt, nextOpen: nextOpen };
  }

  function paintStatus() {
    var st = openState();
    var ar = lang === 'ar';

    var heroPill = $('#heroStatus');
    if (heroPill) {
      heroPill.className = 'hero__open ' + (st.isOpen ? 'is-open' : 'is-closed');
      heroPill.innerHTML = '<i class="dot"></i>' +
        (st.isOpen
          ? (ar ? 'مفتوح الآن · يقفل ' + fmtHour(st.closeAt) : 'Open now · till ' + fmtHour(st.closeAt))
          : (ar ? 'مقفول · يفتح ' + fmtHour(st.nextOpen) : 'Closed · opens ' + fmtHour(st.nextOpen)));
    }

    var fp = $('#footStatus');
    if (fp) {
      fp.classList.toggle('is-closed', !st.isOpen);
      var ftxt = fp.querySelector('.foot-status-txt');
      if (ftxt) ftxt.textContent = st.isOpen
        ? (ar ? 'مفتوح الآن' : 'Open now')
        : (ar ? 'مقفول الآن' : 'Closed now');
    }
  }

  /* -------------------------------------------------------------- language */
  function applyLang(next, keepFilter) {
    lang = next === 'en' ? 'en' : 'ar';
    if (!keepFilter) { searchQ = ''; var inp0 = $('#menuSearch'); if (inp0) inp0.value = ''; var clr0 = $('#searchClear'); if (clr0) clr0.hidden = true; }
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';

    $$('.lang__btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });

    $$('[data-ph-ar]').forEach(function (el) {
      el.placeholder = el.getAttribute('data-ph-' + lang) || '';
    });

    $$('option[data-ar]').forEach(function (o) {
      var v = o.getAttribute('data-' + lang);
      if (v) o.textContent = v;
    });

    document.title = lang === 'ar'
      ? 'باتشا كافيه آند ريستورانت | كافيه ومطعم في شبين الكوم، المنوفية'
      : 'Patcha Cafe & Restaurant | Cafe & Dining in Shebin El Kom, Menoufia';

    store.set('patcha-lang', lang);
    if (typeof repaintLightbox === 'function') repaintLightbox();
    renderChips();
    renderMenu(currentCat);
    paintSort();
    paintChef();
    paintStatus();
  }

  function initLang() {
    var qs = new URLSearchParams(location.search).get('lang');
    var saved = qs || store.get('patcha-lang') || 'ar';
    applyLang(saved);

    $$('.lang__btn').forEach(function (b) {
      b.addEventListener('click', function () { applyLang(b.getAttribute('data-lang'), true); });
    });
  }

  /* ------------------------------------------------------------------- menu */
  var PATCHA = window.PATCHA_MENU || { categories: [], items: [], currency: {} };
  var currentCat = 'popular';
  var searchQ = '';
  var sortMode = 0;               /* 0 = menu order · 1 = cheapest first · -1 = priciest first */

  /* Arabic-friendly normalisation so «لاتيه» matches «لاتية» and «أيس» matches «ايس» */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624\u0626]/g, '\u0621')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function catLabel(id) {
    var c = PATCHA.categories.filter(function (x) { return x.id === id; })[0];
    return c ? (lang === 'ar' ? c.ar : c.en) : '';
  }

  function tagLabel(tag) {
    var ar = lang === 'ar';
    if (tag === 'popular') return ar ? 'الأكثر طلباً' : 'Most loved';
    if (tag === 'chef') return ar ? 'اختيار الشيف' : "Chef's pick";
    if (tag === 'new') return ar ? 'جديد' : 'New';
    return '';
  }

  function renderChips() {
    var wrap = $('#chips');
    if (!wrap) return;
    wrap.innerHTML = PATCHA.categories.map(function (c) {
      return '<button class="chip" type="button" role="tab" data-cat="' + c.id + '" aria-selected="' +
        (c.id === currentCat) + '">' + esc(lang === 'ar' ? c.ar : c.en) + '</button>';
    }).join('');
    $$('.chip', wrap).forEach(function (btn) {
      btn.addEventListener('click', function () {
        clearSearch();
        currentCat = btn.getAttribute('data-cat');
        $$('.chip', wrap).forEach(function (b) { b.setAttribute('aria-selected', String(b === btn)); });
        renderMenu(currentCat);
      });
    });
  }

  function renderMenu(cat) {
    var grid = $('#dishes');
    if (!grid) return;
    if (cat) currentCat = cat;

    var q = norm(searchQ);
    var list;
    var single = false;

    if (q) {
      list = PATCHA.items.filter(function (it) {
        return norm([it.ar, it.en, it.descAr, it.descEn].join(' ')).indexOf(q) !== -1;
      });
    } else {
      list = PATCHA.items.filter(function (it) {
        return currentCat === 'popular' ? it.tag === 'popular' : it.cat === currentCat;
      });
      if (currentCat === 'popular' && !list.length) list = PATCHA.items.slice(0, 8);
      single = true;
    }

    var cur = PATCHA.currency[lang] || 'EGP';
    if (sortMode) {
      list = list.slice().sort(function (a, b) {
        return sortMode === 1 ? a.price - b.price : b.price - a.price;
      });
    }
    grid.classList.toggle('is-search', !!q);

    $$('.chip').forEach(function (b) {
      b.setAttribute('aria-selected', String(!q && b.getAttribute('data-cat') === currentCat));
    });

    if (!list.length) {
      grid.innerHTML = q
        ? (lang === 'ar'
            ? '<p class="empty">مفيش نتائج لـ «' + esc(searchQ) + '».<span class="empty__hint">جرّب كلمة أقصر، أو دوّر بالإنجليزي.</span></p>'
            : '<p class="empty">No results for “' + esc(searchQ) + '”.<span class="empty__hint">Try a shorter word, or search in Arabic.</span></p>')
        : '<p class="empty">' + (lang === 'ar' ? 'مفيش أصناف في القسم ده.' : 'No items in this category yet.') + '</p>';
      return;
    }

    var head = '';
    if (q) {
      head = '<p class="menu__results">' +
        (lang === 'ar'
          ? '<b>' + list.length + '</b> نتيجة لـ «' + esc(searchQ) + '» <em>— في كل المنيو</em>'
          : '<b>' + list.length + '</b> result' + (list.length === 1 ? '' : 's') + ' for “' + esc(searchQ) + '” <em>— across the menu</em>') +
        '</p>';
    } else if (single) {
      head = '<div class="menu__cat"><h3>' + esc(catLabel(currentCat)) + '</h3><span>' +
        list.length + (lang === 'ar' ? ' صنف' : (list.length === 1 ? ' item' : ' items')) + '</span></div>';
    }

    grid.innerHTML = head + list.map(function (it) {
      var name = lang === 'ar' ? it.ar : it.en;
      var alt = lang === 'ar' ? it.en : it.ar;
      var desc = lang === 'ar' ? (it.descAr || '') : (it.descEn || '');
      var showTag = it.tag && currentCat !== 'popular';
      var tag = q
        ? '<span class="dish__tag dish__tag--cat">' + esc(catLabel(it.cat)) + '</span>'
        : (showTag ? '<span class="dish__tag dish__tag--' + esc(it.tag) + '">' + esc(tagLabel(it.tag)) + '</span>' : '');
      return '<article class="dish">' + tag +
        '<div class="dish__row">' +
          '<h3 class="dish__name">' + esc(name) + '</h3>' +
          '<span class="dish__dots" aria-hidden="true"></span>' +
          '<span class="dish__price"><b>' + esc(it.price) + '</b><i>' + esc(cur) + '</i></span>' +
        '</div>' +
        '<span class="dish__alt">' + esc(alt) + '</span>' +
        (desc ? '<p class="dish__desc">' + esc(desc) + '</p>' : '') +
      '</article>';
    }).join('');
  }

  function paintSort() {
    var btn = $('#sortBtn');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(!!sortMode));
    var ar, en;
    if (sortMode === 1) { ar = 'الأقل سعرًا'; en = 'Lowest price'; }
    else if (sortMode === -1) { ar = 'الأعلى سعرًا'; en = 'Highest price'; }
    else { ar = 'رتّب بالسعر'; en = 'Sort by price'; }
    $('#sortLabel').innerHTML = '<span class="i18n-ar">' + ar + '</span><span class="i18n-en">' + en + '</span>';
  }

  function initSort() {
    var btn = $('#sortBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      sortMode = sortMode === 0 ? 1 : (sortMode === 1 ? -1 : 0);
      paintSort();
      renderMenu(currentCat);
    });
    paintSort();
  }

  /* the chef's pick rotates every week — deterministic, no storage needed */
  function paintChef() {
    var card = $('#chefPick');
    if (!card) return;
    var picks = PATCHA.items.filter(function (it) { return it.tag === 'chef'; });
    if (!picks.length) { card.hidden = true; return; }

    var week = Math.floor(Date.now() / 6048e5);          /* 7 days in ms */
    var it = picks[week % picks.length];
    var ar = lang === 'ar';

    $('#chefName').textContent = ar ? it.ar : it.en;
    $('#chefDesc').textContent = ar ? (it.descAr || '') : (it.descEn || '');
    $('#chefPrice').textContent = it.price;
    $('#chefCur').textContent = PATCHA.currency[lang] || 'EGP';

    var cat = PATCHA.categories.filter(function (c) { return c.id === it.cat; })[0];
    $('#chefCatAr').textContent = cat ? cat.ar : '';
    $('#chefCatEn').textContent = cat ? cat.en : '';

    card.hidden = false;
  }

  /* --------------------------- mobile action bar --------------------------- */
  function initMobileBar() {
    var bar = $('#mobileBar');
    var hero = $('#home');
    if (!bar) return;
    function onScroll() {
      var past = window.pageYOffset > (hero ? hero.offsetHeight * 0.55 : 420);
      var nearEnd = (window.pageYOffset + window.innerHeight) > (document.body.scrollHeight - 90);
      var on = past && !nearEnd;
      bar.classList.toggle('is-on', on);
      document.body.classList.toggle('has-bar', on);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ------------------------------ quick dates ------------------------------ */
  function initDateQuick() {
    var wrap = $('#dateQuick');
    var inp = $('#f-date');
    if (!wrap || !inp) return;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

    inp.min = iso(new Date());

    $$('button', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var d = new Date();
        d.setDate(d.getDate() + parseInt(b.getAttribute('data-add'), 10));
        inp.value = iso(d);
        var f = inp.closest('.field');
        if (f) f.classList.remove('is-invalid');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        $$('button', wrap).forEach(function (x) { x.classList.toggle('is-on', x === b); });
      });
    });

    inp.addEventListener('input', function () {
      $$('button', wrap).forEach(function (x) { x.classList.remove('is-on'); });
    });
  }

  /* --------------------------- remember the guest -------------------------- */
  function initRemember() {
    var name = $('#f-name'), phone = $('#f-phone');
    if (name) {
      var savedName = store.get('patcha-name');
      if (savedName) name.value = savedName;
      name.addEventListener('change', function () { if (name.value.trim()) store.set('patcha-name', name.value.trim()); });
    }
    if (phone) {
      var savedPhone = store.get('patcha-phone');
      if (savedPhone) phone.value = savedPhone;
      phone.addEventListener('change', function () { if (phone.value.trim()) store.set('patcha-phone', phone.value.trim()); });
    }
  }

  /* -------------------------------- analytics ------------------------------ */
  /* No third-party scripts: events are kept locally and also pushed to
     window.dataLayer / a custom DOM event, so GA4 or Plausible can be wired
     later without touching this file.                                        */
  function track(name) {
    try {
      var log = JSON.parse(store.get('patcha-events') || '[]');
      log.push({ e: name, t: Date.now() });
      store.set('patcha-events', JSON.stringify(log.slice(-80)));
    } catch (e) {}
    if (window.dataLayer && typeof window.dataLayer.push === 'function') {
      window.dataLayer.push({ event: 'patcha_' + name });
    }
    try { document.dispatchEvent(new CustomEvent('patcha:track', { detail: { event: name } })); } catch (e) {}
  }

  function initTracking() {
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-track]') : null;
      if (el) { track(el.getAttribute('data-track')); return; }
      var wa = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"]') : null;
      if (wa) track('whatsapp');
      var tel = e.target && e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
      if (tel) track('call');
    }, true);
  }

  /* exposed for the owner: open the console and run PATCHA.stats() */
  window.PATCHA = {
    stats: function () {
      var log = [];
      try { log = JSON.parse(store.get('patcha-events') || '[]'); } catch (e) {}
      var out = {};
      log.forEach(function (x) { out[x.e] = (out[x.e] || 0) + 1; });
      return out;
    }
  };

  function initSW() {
    var secure = location.protocol === 'https:' ||
                 location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!('serviceWorker' in navigator) || !secure) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  function clearSearch() {
    searchQ = '';
    var inp = $('#menuSearch');
    if (inp && inp.value) inp.value = '';
    var clr = $('#searchClear');
    if (clr) clr.hidden = true;
  }

  function initSearch() {
    var inp = $('#menuSearch');
    if (!inp) return;
    var clr = $('#searchClear');
    var timer;

    inp.addEventListener('input', function () {
      clearTimeout(timer);
      var v = inp.value;
      timer = setTimeout(function () {
        searchQ = v.trim();
        if (clr) clr.hidden = !searchQ;
        renderMenu(currentCat);
      }, 130);
    });

    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        clearSearch();
        renderMenu(currentCat);
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        var grid = $('#dishes');
        if (grid) {
          var top = grid.getBoundingClientRect().top + window.pageYOffset - 110;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      }
    });

    if (clr) {
      clr.addEventListener('click', function () {
        clearSearch();
        renderMenu(currentCat);
        inp.focus();
      });
    }
  }

  /* ----------------------------------------------------------------- header */
  function initHeader() {
    var header = $('#header');
    var footerIn = false;
    function onScroll() {
      var y = window.pageYOffset;
      if (header) header.classList.toggle('is-stuck', y > 40);
      var top = $('#toTop');
      if (top) top.classList.toggle('show', y > 700);
      var fab = $('.fab-wa');
      /* the floating WhatsApp button rests until the hero is behind you,
         and steps aside once the footer's own WhatsApp link is on screen */
      if (fab) fab.classList.toggle('is-hidden', y < window.innerHeight * 0.72 || footerIn);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var footerEl = $('.footer');
    if ('IntersectionObserver' in window && footerEl) {
      new IntersectionObserver(function (entries) {
        footerIn = entries[0].isIntersecting;
        onScroll();
      }, { threshold: 0 }).observe(footerEl);
    }

    var top = $('#toTop');
    if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    /* scroll spy */
    var links = $$('.nav__link');
    var sections = links.map(function (l) { return $(l.getAttribute('href')); }).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var id = '#' + e.target.id;
          links.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      sections.forEach(function (s) { io.observe(s); });
    }
  }

  /* ----------------------------------------------------------------- drawer */
  function initDrawer() {
    var drawer = $('#drawer'), burger = $('#burger');
    if (!drawer || !burger) return;

    function open() {
      drawer.classList.add('is-open');
      document.body.classList.add('is-locked');
      burger.setAttribute('aria-expanded', 'true');
      var first = drawer.querySelector('.drawer__link');
      if (first) first.focus({ preventScroll: true });
    }
    function close() {
      drawer.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      burger.setAttribute('aria-expanded', 'false');
    }
    burger.addEventListener('click', open);
    $$('[data-close-drawer]').forEach(function (el) { el.addEventListener('click', close); });
    $$('.drawer__link, .drawer__foot .btn', drawer).forEach(function (a) {
      a.addEventListener('click', close);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) { close(); burger.focus(); }
    });
  }

  /* --------------------------------------------------------------- gallery */
  var repaintLightbox = null;
  function initLightbox() {
    var lb = $('#lightbox'), img = $('#lbImg'), cap = $('#lbCap');
    var items = $$('.gallery__item');
    if (!lb || !items.length) return;
    var idx = 0;

    function paint() {
      var it = items[idx];
      var source = it.querySelector('img');
      img.src = source.getAttribute('data-full') || source.currentSrc || source.getAttribute('src');
      img.alt = it.getAttribute('data-cap-' + lang) || '';
      img.alt = it.getAttribute('data-cap-' + lang) || '';
      cap.textContent = (it.getAttribute('data-cap-' + lang) || '') + '  ·  ' + (idx + 1) + '/' + items.length;
    }
    function open(i) {
      idx = i; paint();
      lb.classList.add('is-open');
      document.body.classList.add('is-locked');
      lb.querySelector('[data-lb-close]').focus({ preventScroll: true });
    }
    function close() {
      lb.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      items[idx].focus({ preventScroll: true });
    }
    function step(d) { idx = (idx + d + items.length) % items.length; paint(); }

    /* swipe between photos on touch devices */
    var sx = null;
    lb.addEventListener('touchstart', function (e) {
      sx = e.touches.length === 1 ? e.touches[0].clientX : null;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = (e.changedTouches[0] ? e.changedTouches[0].clientX : sx) - sx;
      if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
      sx = null;
    }, { passive: true });

    repaintLightbox = function () {
      if (lb.classList.contains('is-open')) paint();
    };

    items.forEach(function (it, i) { it.addEventListener('click', function () { open(i); }); });
    $$('[data-lb-close]').forEach(function (b) { b.addEventListener('click', close); });
    $('[data-lb-prev]').addEventListener('click', function () { step(-1); });
    $('[data-lb-next]').addEventListener('click', function () { step(1); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(document.documentElement.dir === 'rtl' ? 1 : -1);
      if (e.key === 'ArrowRight') step(document.documentElement.dir === 'rtl' ? -1 : 1);
    });
  }

  function initCopy() {
    var btn = $('#copyAddr');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var text = CONFIG.address[lang];
      function done() { toast(lang === 'ar' ? 'تم نسخ العنوان ✓' : 'Address copied ✓'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* ------------------------------------------------------------------ form */
  function initForm() {
    var form = $('#bookForm');
    if (!form) return;

    var dateEl = $('#f-date');
    var today = new Date();
    var iso = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
    if (dateEl) { dateEl.min = iso; }

    function setErr(field, bad) {
      var wrap = field.closest('.field');
      if (wrap) wrap.classList.toggle('is-invalid', bad);
      field.setAttribute('aria-invalid', String(bad));
    }

    function validName(v) { return v.trim().length >= 2; }
    function validPhone(v) { return /^01[0-9]{9}$/.test(v.replace(/\D/g, '')); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#f-name'), phone = $('#f-phone'), time = $('#f-time'), guests = $('#f-guests');
      var ok = true;
      [name, phone, dateEl, time, guests].forEach(function (f) { setErr(f, false); });

      if (!validName(name.value)) { setErr(name, true); ok = false; }
      if (!validPhone(phone.value)) { setErr(phone, true); ok = false; }
      if (!dateEl.value || dateEl.value < iso) { setErr(dateEl, true); ok = false; }
      if (!time.value) { setErr(time, true); ok = false; }
      if (!guests.value) { setErr(guests, true); ok = false; }

      if (!ok) {
        var bad = form.querySelector('.field.is-invalid input, .field.is-invalid select');
        if (bad) bad.focus({ preventScroll: false });
        return;
      }

      var occasion = $('#f-occasion').value;
      var notes = $('#f-notes').value.trim();
      var d = new Date(dateEl.value + 'T12:00:00');
      var dateTxt = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

      var lines = lang === 'ar'
        ? ['مرحباً باتشا 👋', 'عايز أحجز طاولة:', '',
           '• الاسم: ' + name.value.trim(),
           '• الموبايل: ' + phone.value.trim(),
           '• التاريخ: ' + dateTxt,
           '• الوقت: ' + time.value,
           '• عدد الأفراد: ' + guests.value,
           '• المناسبة: ' + (occasion || 'بدون'),
           '• ملاحظات: ' + (notes || 'لا يوجد')]
        : ['Hello Patcha 👋', "I'd like to book a table:", '',
           '• Name: ' + name.value.trim(),
           '• Mobile: ' + phone.value.trim(),
           '• Date: ' + dateTxt,
           '• Time: ' + time.value,
           '• Guests: ' + guests.value,
           '• Occasion: ' + (occasion || 'None'),
           '• Notes: ' + (notes || 'None')];

      var url = 'https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener');
      track('booking');

      var okBox = $('#formOk');
      if (okBox) {
        okBox.classList.add('show');
        setTimeout(function () { okBox.classList.remove('show'); }, 8000);
      }
    });

    /* live-clear errors */
    $$('#bookForm input, #bookForm select').forEach(function (f) {
      f.addEventListener('input', function () {
        var wrap = f.closest('.field');
        if (wrap && wrap.classList.contains('is-invalid')) setErr(f, false);
      });
    });
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    initLang();
    renderChips();
    renderMenu('popular');
    initHeader();
    initDrawer();
    initLightbox();
    initSearch();
    initSort();
    paintChef();
    initCopy();
    initForm();
    initDateQuick();
    initRemember();
    initMobileBar();
    initTracking();
    initSW();
    paintStatus();
    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    setInterval(paintStatus, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

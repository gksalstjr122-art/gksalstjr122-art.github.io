/* HAN MINSEOK — Portfolio app
   - renders works from window.__WORKS__
   - text-row filters + progressive load
   - cinematic project modal with deep links (#work-<i>)
   - hero cross-fade slideshow, glass header, mobile menu, copy email */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var DATA = window.__WORKS__ || [];
  var PREFIX = window.__ASSET_PREFIX__ || '';
  var INITIAL = 12;
  var STEP = 12;

  var CATS = [
    { key: 'all', label: 'ALL', ko: '전체' },
    { key: 'behind', label: 'BEHIND', ko: '비하인드·제작기' },
    { key: 'live', label: 'LIVE', ko: '라이브·리캡' },
    { key: 'fashion', label: 'FASHION', ko: '패션·광고' },
    { key: 'public', label: 'PUBLIC', ko: '공공·축제' },
    { key: 'brand', label: 'BRAND', ko: '브랜드·홍보' },
    { key: 'wedding', label: 'WEDDING', ko: '웨딩·다큐' }
  ];
  var CAT = {};
  CATS.forEach(function (c) { CAT[c.key] = c; });

  /* Curated opening: entertainment, fashion and public work mixed for a first visit. */
  var FEATURED = [1, 25, 29, 24, 4, 30, 5, 28, 20, 27, 31, 21];

  var ORDER = (function () {
    var byI = {};
    DATA.forEach(function (w) { byI[w.i] = w; });
    var out = [];
    FEATURED.forEach(function (i) { if (byI[i]) { out.push(byI[i]); byI[i] = null; } });
    DATA.forEach(function (w) { if (byI[w.i]) out.push(w); });
    return out;
  })();

  var state = { filter: 'all', shown: INITIAL };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtSize(n) {
    if (!n) return '';
    if (n >= 1073741824) return (n / 1073741824).toFixed(1) + ' GB';
    return Math.max(1, Math.round(n / 1048576)) + ' MB';
  }
  function hostOf(link) { return /youtu\.?be/i.test(link || '') ? 'YouTube' : 'Drive'; }
  function thumbSrc(w) { return PREFIX + w.thumb; }

  var ARROW = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8"/></svg>';
  var PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M2 1.4 12.4 7 2 12.6z"/></svg>';

  /* ── FILTER ROW ─────────────────────────────────────── */
  var counts = { all: DATA.length };
  DATA.forEach(function (w) { counts[w.cat] = (counts[w.cat] || 0) + 1; });
  var filtersEl = document.getElementById('filters');
  var filterBtns = {};
  CATS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'filter';
    b.setAttribute('data-cat', c.key);
    b.setAttribute('aria-pressed', c.key === 'all' ? 'true' : 'false');
    b.setAttribute('aria-label', c.label + ' ' + (counts[c.key] || 0) + '개');
    b.innerHTML = c.label + ' <sup>' + (counts[c.key] || 0) + '</sup>';
    b.addEventListener('click', function () { setFilter(c.key); });
    filtersEl.appendChild(b);
    filterBtns[c.key] = b;
  });

  /* ── CARDS ──────────────────────────────────────────── */
  var grid = document.getElementById('work-grid');
  var cardByI = {};
  var posByI = {};
  var frag = document.createDocumentFragment();

  ORDER.forEach(function (w, pos) {
    posByI[w.i] = pos;
    var card = document.createElement('article');
    card.className = 'card reveal';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('data-i', w.i);
    card.setAttribute('data-cat', w.cat);
    card.setAttribute('aria-label', w.title + ' — ' + w.client + ', 상세 보기');

    var media;
    if (w.thumb) {
      media =
        '<figure class="card-media">' +
          '<img src="' + esc(thumbSrc(w)) + '" alt="' + esc(w.title) + ' 스틸컷" loading="lazy" decoding="async">' +
          '<span class="card-play" aria-hidden="true">' + PLAY + '</span>' +
        '</figure>';
    } else {
      media =
        '<figure class="card-media slate">' +
          '<div class="slate-top"><span>HAN MINSEOK</span><span>' + esc(w.year) + '</span></div>' +
          '<div class="slate-mid">' + esc(w.title) + '</div>' +
          '<div class="slate-top"><span>' + esc(CAT[w.cat].label) + '</span><span>WATCH →</span></div>' +
          '<span class="card-play" aria-hidden="true">' + PLAY + '</span>' +
        '</figure>';
    }
    card.innerHTML = media +
      '<div class="card-body">' +
        '<p class="card-meta">' + esc(w.year) + ' · ' + esc(CAT[w.cat].label) + '</p>' +
        '<h3 class="card-title">' + esc(w.title) + '</h3>' +
        '<p class="card-client">' + esc(w.client) + '</p>' +
      '</div>';

    card.addEventListener('click', function () { openWork(w, 'push'); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openWork(w, 'push'); }
    });
    frag.appendChild(card);
    cardByI[w.i] = card;
  });
  grid.appendChild(frag);

  var revealIO = null;
  if ('IntersectionObserver' in window) {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
  }

  var loadMoreWrap = document.getElementById('load-more');
  var loadMoreBtn = document.getElementById('load-more-btn');

  function applyVisibility() {
    var shown = 0;
    ORDER.forEach(function (w, pos) {
      var card = cardByI[w.i];
      var show = state.filter === 'all' ? pos < state.shown : w.cat === state.filter;
      if (show) {
        card.hidden = false;
        if (shown < 6) card.style.setProperty('--d', shown); else card.style.setProperty('--d', 0);
        if (!revealIO || state.filter !== 'all') card.classList.add('is-in');
        if (revealIO && state.filter === 'all' && !card.classList.contains('is-in')) revealIO.observe(card);
        shown++;
      } else {
        card.hidden = true;
      }
    });
    if (state.filter === 'all' && state.shown < ORDER.length) {
      loadMoreWrap.hidden = false;
      loadMoreBtn.innerHTML = 'LOAD MORE WORKS <span>' + Math.min(state.shown, ORDER.length) + ' / ' + ORDER.length + '</span>';
    } else {
      loadMoreWrap.hidden = true;
    }
  }

  function setFilter(key) {
    if (!counts[key]) key = 'all';
    state.filter = key;
    state.shown = key === 'all' ? INITIAL : ORDER.length;
    Object.keys(filterBtns).forEach(function (k) {
      filterBtns[k].setAttribute('aria-pressed', k === key ? 'true' : 'false');
    });
    applyVisibility();
    try { sessionStorage.setItem('hm_filter', key); } catch (e) {}
  }

  loadMoreBtn.addEventListener('click', function () {
    state.shown += STEP;
    applyVisibility();
  });

  var saved = 'all';
  try { saved = sessionStorage.getItem('hm_filter') || 'all'; } catch (e) {}
  setFilter(saved);

  /* ── MODAL ──────────────────────────────────────────── */
  var modal = document.getElementById('modal');
  var modalScroll = document.getElementById('modal-scroll');
  var modalClose = document.getElementById('modal-close');
  var mMedia = document.getElementById('m-media');
  var mMeta = document.getElementById('m-meta');
  var mTitle = document.getElementById('m-title');
  var mClient = document.getElementById('m-client');
  var mDesc = document.getElementById('m-desc');
  var mPointWrap = document.getElementById('m-point-wrap');
  var mPoint = document.getElementById('m-point');
  var mRoleWrap = document.getElementById('m-role-wrap');
  var mRole = document.getElementById('m-role');
  var mLinks = document.getElementById('m-links');
  var mCount = document.getElementById('m-count');
  var mPos = document.getElementById('m-pos');
  var mPrev = document.getElementById('m-prev');
  var mNext = document.getElementById('m-next');

  var modalOpen = false;
  var currentW = null;
  var pushedByUs = false;
  var lastFocus = null;

  function navList() {
    if (state.filter === 'all') return ORDER;
    return ORDER.filter(function (w) { return w.cat === state.filter; });
  }

  function fillModal(w) {
    currentW = w;
    if (w.thumb) {
      mMedia.className = 'modal-media';
      mMedia.innerHTML = '<img src="' + esc(thumbSrc(w)) + '" alt="' + esc(w.title) + ' 스틸컷">';
    } else {
      mMedia.className = 'modal-media slate';
      mMedia.textContent = w.title;
    }
    mMeta.textContent = w.year + ' · ' + CAT[w.cat].label;
    mTitle.textContent = w.title;
    mClient.textContent = w.client;
    mDesc.textContent = w.desc || '';
    mDesc.hidden = !w.desc;
    if (w.point) { mPoint.textContent = w.point; mPointWrap.hidden = false; } else { mPointWrap.hidden = true; }
    if (w.role) { mRole.textContent = w.role; mRoleWrap.hidden = false; } else { mRoleWrap.hidden = true; }

    var files = w.files || [];
    mCount.textContent = files.length + (files.length === 1 ? ' VERSION' : ' VERSIONS');
    mLinks.innerHTML = files.map(function (f, k) {
      var host = hostOf(f.link);
      var fileLine = (f.name || '') + (f.size ? ' · ' + fmtSize(f.size) : '');
      if (k === 0) {
        return '<a class="m-link primary" href="' + esc(f.link) + '" target="_blank" rel="noopener">' +
          '<span class="m-link-main">' +
            '<span class="m-link-label">' + esc(f.label || '영상 보기') + '</span>' +
            '<span class="m-link-file">' + esc(fileLine) + '</span>' +
          '</span>' +
          '<span class="m-link-side"><svg class="play-tri" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M1.5 1 9 5 1.5 9z" fill="currentColor"/></svg>' + host + ' ↗</span>' +
        '</a>';
      }
      return '<a class="m-link" href="' + esc(f.link) + '" target="_blank" rel="noopener">' +
        '<span class="m-link-main">' +
          '<span class="m-link-label">' + esc(f.label || '영상 보기') + '</span>' +
          '<span class="m-link-file">' + esc(fileLine) + '</span>' +
        '</span>' +
        '<span class="m-link-side">' + host + ' ' + ARROW + '</span>' +
      '</a>';
    }).join('');

    var list = navList();
    var pos = list.indexOf(w);
    mPos.textContent = (pos + 1) + ' / ' + list.length;
    mPrev.disabled = pos <= 0;
    mNext.disabled = pos < 0 || pos >= list.length - 1;
  }

  function openWork(w, mode) {
    if (!modalOpen) lastFocus = document.activeElement;
    modalOpen = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');
    fillModal(w);
    modalScroll.scrollTop = 0;
    if (mode === 'push') {
      try { history.pushState({ work: w.i }, '', '#work-' + w.i); pushedByUs = true; } catch (e) { pushedByUs = false; }
    } else if (mode === 'replace') {
      try { history.replaceState({ work: w.i }, '', '#work-' + w.i); } catch (e) {}
    }
    window.setTimeout(function () { try { modalClose.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }

  function closeModal(fromPop) {
    if (!modalOpen) return;
    modalOpen = false;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('modal-open');
    if (!fromPop) {
      if (pushedByUs) { pushedByUs = false; try { history.back(); } catch (e) {} }
      else if (location.hash.indexOf('#work-') === 0) {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      }
    } else {
      pushedByUs = false;
    }
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function stepWork(dir) {
    if (!currentW) return;
    var list = navList();
    var pos = list.indexOf(currentW);
    var next = list[pos + dir];
    if (!next) return;
    openWork(next, 'replace');
  }

  modalClose.addEventListener('click', function () { closeModal(false); });
  modal.querySelector('.modal-backdrop').addEventListener('click', function () { closeModal(false); });
  mPrev.addEventListener('click', function () { stepWork(-1); });
  mNext.addEventListener('click', function () { stepWork(1); });

  document.addEventListener('keydown', function (e) {
    if (!modalOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(false); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepWork(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepWork(1); }
  });

  window.addEventListener('popstate', function (e) {
    if (modalOpen) {
      if (e.state && e.state.work) return;
      closeModal(true);
      return;
    }
    if (e.state && e.state.work) {
      var list = navList();
      for (var k = 0; k < list.length; k++) {
        if (list[k].i === e.state.work) { openWork(list[k], 'none'); pushedByUs = true; break; }
      }
    }
  });

  function openFromHash() {
    var m = /^#work-(\d+)$/.exec(location.hash || '');
    if (!m) return;
    var i = parseInt(m[1], 10);
    var w = null;
    for (var k = 0; k < DATA.length; k++) if (DATA[k].i === i) w = DATA[k];
    if (!w) return;
    if (state.filter !== 'all' && w.cat !== state.filter) setFilter('all');
    openWork(w, 'none');
  }
  openFromHash();

  /* ── HEADER: glass on scroll ────────────────────────── */
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── MOBILE MENU ────────────────────────────────────── */
  var menu = document.getElementById('menu');
  var menuBtn = document.getElementById('menu-btn');
  var menuClose = document.getElementById('menu-close');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.classList.toggle('modal-open', open || modalOpen);
  }
  menuBtn.addEventListener('click', function () { setMenu(true); });
  menuClose.addEventListener('click', function () { setMenu(false); });
  menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false); });

  /* ── HERO SLIDESHOW + CURTAIN ───────────────────────── */
  var hero = document.getElementById('hero');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.hero-slide'));
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (hero) {
    window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { hero.classList.add('is-in'); }); });
  }
  if (slides.length > 1 && !reduced) {
    var hi = 0;
    window.setInterval(function () {
      if (document.hidden || modalOpen || menu.classList.contains('is-open')) return;
      slides[hi].classList.remove('is-active');
      hi = (hi + 1) % slides.length;
      slides[hi].classList.add('is-active');
    }, 5600);
  }

  /* ── COPY EMAIL ─────────────────────────────────────── */
  var copyBtn = document.getElementById('copy-mail');
  if (copyBtn) {
    var mail = copyBtn.getAttribute('data-mail') || '';
    var copyTimer = null;
    copyBtn.addEventListener('click', function () {
      function done() {
        copyBtn.classList.add('is-done');
        copyBtn.textContent = '복사됨 ✓';
        if (copyTimer) window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(function () { copyBtn.classList.remove('is-done'); copyBtn.textContent = '이메일 복사'; }, 2000);
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = mail; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mail).then(done, fallback);
      } else { fallback(); }
    });
  }

  /* ── REVEAL for static blocks ───────────────────────── */
  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io2.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    document.querySelectorAll('.reveal:not(.card)').forEach(function (el) { io2.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }
})();

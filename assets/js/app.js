/* Bohol Tourist Center — language switch, header state, tour search/filter, hero strip, gallery lightbox */
(function () {
  'use strict';

  var STORE = 'btc-lang';
  var ATTRS = ['placeholder', 'aria-label', 'alt', 'title', 'href'];
  var lang = 'en';

  function queryLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'ko' || q === 'en') return q;
    } catch (e) {}
    return null;
  }

  function initialLang() {
    var q = queryLang();
    if (q) return q;
    try {
      var s = localStorage.getItem(STORE);
      if (s === 'ko' || s === 'en') return s;
    } catch (e) {}
    var n = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return n.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  function applyLang(l) {
    lang = l;
    var root = document.documentElement;
    root.setAttribute('lang', l);
    var t = root.getAttribute(l === 'ko' ? 'data-ko-title' : 'data-en-title');
    if (t) document.title = t;

    var nodes = document.querySelectorAll('[data-en]');
    for (var i = 0; i < nodes.length; i++) {
      var v = l === 'ko' ? nodes[i].getAttribute('data-ko') : nodes[i].getAttribute('data-en');
      if (v !== null) nodes[i].textContent = v;
    }
    ATTRS.forEach(function (attr) {
      var list = document.querySelectorAll('[data-en-' + attr + ']');
      for (var j = 0; j < list.length; j++) {
        var val = l === 'ko' ? list[j].getAttribute('data-ko-' + attr) : list[j].getAttribute('data-en-' + attr);
        if (val !== null) list[j].setAttribute(attr, val);
      }
    });
    var btns = document.querySelectorAll('[data-lang-btn]');
    for (var k = 0; k < btns.length; k++) {
      var on = btns[k].getAttribute('data-lang-btn') === l;
      btns[k].classList.toggle('active', on);
      btns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    try { localStorage.setItem(STORE, l); } catch (e) {}
    document.dispatchEvent(new CustomEvent('btc:lang', { detail: l }));
  }

  /* ---------- header: transparent over the hero, solid after scrolling ---------- */
  function initHeader() {
    var hdr = document.getElementById('siteHeader');
    if (!hdr || !hdr.classList.contains('over-hero')) return;
    function onScroll() {
      if (hdr.classList.contains('is-dark')) return;
      var sc = (window.scrollY || document.documentElement.scrollTop || 0) > 44;
      hdr.classList.toggle('scrolled', sc);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('btc:lang', onScroll);
    onScroll();
  }

  /* ---------- tour search + category tabs (grouped grid) ---------- */
  function initFilters() {
    var wrap = document.getElementById('tourGroups');
    if (!wrap) return;
    var groups = Array.prototype.slice.call(wrap.querySelectorAll('.cat-group'));
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[data-filter]'));
    var input = document.getElementById('tourSearch');
    var countEl = document.getElementById('tourCount');
    var emptyEl = document.getElementById('emptyState');
    var activeCat = 'all';

    function render() {
      var q = input ? (input.value || '').trim().toLowerCase() : '';
      var total = 0;
      groups.forEach(function (g) {
        var cat = g.getAttribute('data-cat');
        var catOk = activeCat === 'all' || activeCat === cat;
        var cards = g.querySelectorAll('.t-card');
        var shown = 0;
        for (var i = 0; i < cards.length; i++) {
          var c = cards[i];
          var hay = (c.getAttribute('data-search') || '').toLowerCase();
          var ok = catOk && (!q || hay.indexOf(q) !== -1);
          c.hidden = !ok;
          if (ok) shown++;
        }
        g.hidden = shown === 0;
        var cnt = g.querySelector('[data-count]');
        if (cnt) cnt.textContent = String(shown);
        total += shown;
      });
      if (countEl) countEl.textContent = String(total);
      if (emptyEl) emptyEl.hidden = total !== 0;
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeCat = tab.getAttribute('data-filter') || 'all';
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        render();
      });
    });
    if (input) input.addEventListener('input', render);
    document.addEventListener('btc:lang', render);
    render();
  }

  /* ---------- hero featured strip ---------- */
  function initHeroStrip() {
    var strip = document.getElementById('heroStrip');
    if (!strip) return;
    var prev = document.getElementById('heroPrev');
    var next = document.getElementById('heroNext');
    var fill = document.getElementById('heroFill');
    var idx = document.getElementById('heroIdx');

    function stepSize() {
      var card = strip.querySelector('.h-card');
      if (!card) return 180;
      var w = card.getBoundingClientRect().width;
      return w + 12;
    }
    function update() {
      var max = strip.scrollWidth - strip.clientWidth;
      var p = max > 0 ? strip.scrollLeft / max : 0;
      if (fill) {
        var visible = strip.scrollWidth > 0 ? strip.clientWidth / strip.scrollWidth : 1;
        fill.style.width = Math.max(12, Math.round(visible * 100)) + '%';
        fill.style.transform = 'translateX(' + (max > 0 ? (p * (100 / Math.max(visible, 0.12) - 100)) : 0) + '%)';
      }
      if (idx) {
        var n = Math.round(strip.scrollLeft / stepSize()) + 1;
        if (n < 1) n = 1;
        if (n > 9) n = 9;
        idx.textContent = ('0' + n).slice(-2);
      }
    }
    function scrollByStep(dir) {
      var s = stepSize();
      var max = strip.scrollWidth - strip.clientWidth;
      var target = strip.scrollLeft + dir * s;
      if (dir > 0 && strip.scrollLeft >= max - 4) target = 0;
      if (dir < 0 && strip.scrollLeft <= 4) target = max;
      try { strip.scrollTo({ left: target, behavior: 'smooth' }); }
      catch (e) { strip.scrollLeft = target; }
    }
    if (prev) prev.addEventListener('click', function () { scrollByStep(-1); });
    if (next) next.addEventListener('click', function () { scrollByStep(1); });
    strip.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- gallery lightbox ---------- */
  function lightbox() {
    var dlg = document.getElementById('lightbox');
    if (!dlg) return null;
    var img = dlg.querySelector('img');
    return {
      open: function (src, alt) {
        if (!src) return;
        img.src = src;
        img.alt = alt || '';
        if (typeof dlg.showModal === 'function') {
          if (!dlg.open) dlg.showModal();
        } else {
          dlg.setAttribute('open', '');
        }
      },
      close: function () {
        if (typeof dlg.close === 'function' && dlg.open) dlg.close();
        else dlg.removeAttribute('open');
      }
    };
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var g = t.closest('.gallery-item');
    if (g) {
      var lb = lightbox();
      if (lb) {
        var im = g.querySelector('img');
        lb.open(g.getAttribute('data-full') || (im ? im.src : ''), im ? im.alt : '');
      }
      return;
    }
    if (t.closest('.lb-close')) {
      var l2 = lightbox();
      if (l2) l2.close();
      return;
    }
    if (t.id === 'lightbox') {
      var l3 = lightbox();
      if (l3) l3.close();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var dlg = document.getElementById('lightbox');
    if (dlg && dlg.open) { var lb = lightbox(); if (lb) lb.close(); }
  });

  window.BTC = {
    applyLang: applyLang,
    getLang: function () { return lang; },
    t: function (en, ko) { return lang === 'ko' ? ko : en; }
  };

  function boot() {
    applyLang(initialLang());
    var btns = document.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        applyLang(this.getAttribute('data-lang-btn'));
      });
    }
    initHeader();
    initFilters();
    initHeroStrip();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

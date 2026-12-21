/* ESOGÜ E-Spor — FOUC Önleyici Erken Tema Başlatıcı & Analytics Kuyruğu (CSP 'self' uyumlu) */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  try {
    var p = new URLSearchParams(window.location.search);
    var t = p.get('theme');
    var d = new Date();
    var y = d.getFullYear();
    var m = d.getMonth();
    var g = d.getDate();
    var isNov10 = (t === 'nov10') || (!t && m === 10 && g === 10);
    var cm = p.get('mode') || window.localStorage.getItem('esogu_color_mode');
    if (!isNov10 && cm === 'light') {
      document.documentElement.classList.add('light-mode');
    }
    var hasCal =
      (m === 10 && g === 10) ||
      (m === 9 && g >= 28 && g <= 30) ||
      (m === 4 && g >= 18 && g <= 20) ||
      (m === 3 && g >= 22 && g <= 24) ||
      (m === 7 && g >= 29 && g <= 31) ||
      (y === 2027 && m === 0 && g >= 4 && g <= 15) ||
      m === 11 ||
      (m === 0 && g <= 7) ||
      (m === 2 && g >= 21) ||
      (m === 3 && g <= 15) ||
      (m === 5 && g >= 21) ||
      m === 6 ||
      m === 7 ||
      (m === 8 && g >= 15) ||
      m === 9 ||
      m === 10;
    if ((t && t !== 'none') || (!t && hasCal)) {
      var l = document.createElement('link');
      l.id = 'seasonal-theme-css';
      l.rel = 'stylesheet';
      l.href = '/themes.css?v=23';
      document.head.appendChild(l);
    }
  } catch (_) {}
})();

/**
 * ESOGÜ E-Spor Kulübü — Yıl Boyu Dönemsel & Milli Gün Tema Motoru
 * Ana sayfa (index.html) ve Dijital Player Pass (pass.html) üzerinde ortak çalışır.
 *
 * Öncelik Sırası:
 *   1. URL önizleme parametresi (?theme=winter, ?theme=oct29, ?theme=sakura vb.)
 *   2. Milli Bayramlar & 10 Kasım (Çakışma halinde HER ZAMAN diğer temaları ezer)
 *   3. data.js içindeki SEASONAL_THEME manuel ayarı ("finals", "tournament", vb.)
 *   4. Takvime bağlı otomatik mevsimsel & üniversite temaları
 */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const VALID_THEMES = [
    'nov10', 'oct29', 'may19', 'apr23', 'aug30',
    'winter', 'sakura', 'spring', 'summer', 'campus', 'autumn', 'halloween',
    'finals', 'tournament', 'none'
  ];

  const THEME_META_COLORS = {
    winter: '#070d1c',
    oct29: '#12070b',
    may19: '#12070b',
    apr23: '#12070b',
    aug30: '#12070b',
    nov10: '#0a0a0d',
    sakura: '#110917',
    spring: '#0d3326',
    summer: '#061824',
    autumn: '#120c08',
    halloween: '#0c0716',
    tournament: '#0c0a07',
    finals: '#0c1118',
    campus: '#090c19'
  };

  const THEME_META_COLORS_LIGHT = {
    none: '#dce4f0',
    winter: '#bed5ea',
    oct29: '#f1d8d8',
    may19: '#f1d8d8',
    apr23: '#f1d8d8',
    aug30: '#f1d8d8',
    nov10: '#0a0a0d',
    sakura: '#f1d4e3',
    spring: '#cbe7f4',
    summer: '#b8e8f5',
    autumn: '#eed8c0',
    halloween: '#e6dac6',
    tournament: '#dcdbd6',
    finals: '#e6ecec',
    campus: '#cceae6'
  };

  const COLOR_MODE_KEY = 'esogu_color_mode';
  function isLightMode() {
    return document.documentElement.classList.contains('light-mode');
  }

  function el(tag, props, children) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v);
    });
    (children || []).forEach(c => c && n.appendChild(c));
    return n;
  }

  // Toast bildirimi: ana sayfada script.js'teki showEsoguToast'u, Player Pass'te yerleşik #toast'u kullanır
  let localToastTimer;
  let localToastHideTimer;
  function showThemeToast(msg) {
    if (typeof window.showEsoguToast === 'function') {
      window.showEsoguToast(msg);
      return;
    }
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;
    clearTimeout(localToastTimer);
    clearTimeout(localToastHideTimer);
    toastEl.innerHTML = '';
    const checkSvg = document.createElementNS(SVG_NS, 'svg');
    checkSvg.setAttribute('class', 'icon');
    checkSvg.setAttribute('viewBox', '0 0 24 24');
    checkSvg.setAttribute('aria-hidden', 'true');
    checkSvg.innerHTML = '<polyline points="20 6 9 17 4 12"/>';
    toastEl.appendChild(checkSvg);
    toastEl.appendChild(document.createTextNode(msg));
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    localToastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      localToastHideTimer = setTimeout(() => { toastEl.hidden = true; }, 190);
    }, 2800);
  }

  // 1. ÖNCELİK: Milli Bayramlar & Özel Anma Günleri (Her zaman diğer temaları ezer)
  function getNationalHolidayTheme(now) {
    const m = now.getMonth(); // 0=Oca, 3=Nis, 4=May, 7=Ağu, 9=Eki, 10=Kas
    const d = now.getDate();
    if (m === 10 && d === 10) return 'nov10';                 // 10 Kasım
    if (m === 9 && d >= 28 && d <= 30) return 'oct29';        // 28–30 Ekim (Cumhuriyet)
    if (m === 4 && d >= 18 && d <= 20) return 'may19';        // 18–20 Mayıs (19 Mayıs)
    if (m === 3 && d >= 22 && d <= 24) return 'apr23';        // 22–24 Nisan (23 Nisan)
    if (m === 7 && d >= 29 && d <= 31) return 'aug30';        // 29–31 Ağustos (30 Ağustos)
    return null;
  }

  // 2. ÖNCELİK: Mevsimsel & Üniversite Dönemleri
  function getSeasonalDateTheme(now) {
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    if (y === 2027 && m === 0 && d >= 4 && d <= 15) return 'finals'; // 4–15 Ocak 2027 (Final Haftası, Kış temasını ezer)
    if (m === 11 || (m === 0 && d <= 7)) return 'winter';          // 1 Aralık – 7 Ocak
    if ((m === 2 && d >= 21) || (m === 3 && d <= 15)) return 'sakura'; // 21 Mart – 15 Nisan
    if ((m === 5 && d >= 21) || m === 6 || m === 7) return 'summer'; // 21 Haziran – 31 Ağustos (29-31 Ağu: 30 Ağustos ezer)
    if ((m === 8 && d >= 15) || (m === 9 && d <= 10)) return 'campus'; // 15 Eylül – 10 Ekim
    if ((m === 9 && d >= 24) || (m === 10 && d <= 2)) return 'halloween'; // 24 Ekim – 2 Kasım (28-30 Eki: 29 Ekim ezer)
    if ((m === 9 && d >= 11) || m === 10) return 'autumn';         // 11 Ekim – 30 Kasım (Cadılar Bayramı & 10 Kasım hariç)
    return 'none';
  }

  const searchParams = new URLSearchParams(window.location.search);
  const urlThemeParam = searchParams.get('theme');
  const urlModeParam = searchParams.get('mode');

  function resolveSeasonalTheme() {
    if (urlThemeParam && VALID_THEMES.includes(urlThemeParam)) return urlThemeParam;

    const cfg = typeof SEASONAL_THEME !== 'undefined' ? SEASONAL_THEME : 'auto';
    if (cfg === 'none') return 'none';

    const now = new Date();
    // Çakışma kuralı: Milli Bayramlar & 10 Kasım HER ZAMAN en önceliklidir
    const national = getNationalHolidayTheme(now);
    if (national) return national;

    if (cfg !== 'auto' && VALID_THEMES.includes(cfg)) return cfg;
    return getSeasonalDateTheme(now);
  }

  const activeTheme = resolveSeasonalTheme();

  // Açık / Koyu Tema Kontrolü (Temasız günlerde de tüm sayfalarda çalışır)
  const metaThemes = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
  function syncMetaThemeColor() {
    if (!metaThemes.length) return;
    const key = activeTheme && activeTheme !== 'none' ? activeTheme : 'none';
    const color = isLightMode()
      ? (THEME_META_COLORS_LIGHT[key] || '#f4f7fc')
      : (THEME_META_COLORS[key] || '#090c19');
    metaThemes.forEach(m => m.setAttribute('content', color));
  }

  const modeToggleBtn = document.getElementById('mode-toggle');
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // 10 Kasım anma günü her zaman saygın koyu monokrom modda kalır (açık moda geçilemez)
  if (activeTheme === 'nov10') {
    document.documentElement.classList.remove('light-mode');
    if (modeToggleBtn) modeToggleBtn.hidden = true;
  } else {
    if (urlModeParam === 'light') document.documentElement.classList.add('light-mode');
    else if (urlModeParam === 'dark') document.documentElement.classList.remove('light-mode');
  }

  function syncModeToggleLabel() {
    if (!modeToggleBtn) return;
    const light = isLightMode();
    modeToggleBtn.setAttribute('aria-pressed', String(light));
    modeToggleBtn.title = light ? 'Koyu temaya geç' : 'Açık temaya geç';
    modeToggleBtn.setAttribute('aria-label', light ? 'Koyu temaya geç' : 'Açık temaya geç');
  }
  syncModeToggleLabel();
  syncMetaThemeColor();

  if (modeToggleBtn && activeTheme !== 'nov10') {
    let activeColorTransition = null;

    modeToggleBtn.addEventListener('click', () => {
      const applyMode = () => {
        const nextLight = !document.documentElement.classList.contains('light-mode');
        document.documentElement.classList.toggle('light-mode', nextLight);
        try {
          localStorage.setItem(COLOR_MODE_KEY, nextLight ? 'light' : 'dark');
        } catch (_) {}
        syncModeToggleLabel();
        syncMetaThemeColor();
        window.dispatchEvent(new CustomEvent('esogu:colormodechange', { detail: { light: nextLight } }));
      };

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (typeof document.startViewTransition === 'function' && !reduceMotion) {
        if (activeColorTransition && typeof activeColorTransition.skipTransition === 'function') {
          try { activeColorTransition.skipTransition(); } catch (_) {}
        }
        const rect = modeToggleBtn.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );
        const vt = document.startViewTransition(applyMode);
        activeColorTransition = vt;
        vt.ready.then(() => {
          if (activeColorTransition !== vt) return;
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`
              ]
            },
            {
              duration: 540,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        }).catch(() => {});
        if (vt.finished && typeof vt.finished.finally === 'function') {
          vt.finished.finally(() => {
            if (activeColorTransition === vt) activeColorTransition = null;
          });
        }
      } else {
        applyMode();
      }
    });
  }

  // ?theme=... veya ?mode=... ile önizleme yapılırken sayfa geçişlerinde parametreleri koru
  const carryTheme = urlThemeParam && VALID_THEMES.includes(urlThemeParam);
  const carryMode = urlModeParam === 'light' || urlModeParam === 'dark';
  if (carryTheme || carryMode) {
    document.querySelectorAll('a[href="/pass"], a[href="/"], a[href="/#katil"], a[href="/linkler"], a[href="/kvkk"], a[href="/#etkinlikler"]').forEach(link => {
      try {
        const u = new URL(link.getAttribute('href'), window.location.origin);
        if (carryTheme) u.searchParams.set('theme', urlThemeParam);
        if (carryMode) u.searchParams.set('mode', urlModeParam);
        link.setAttribute('href', u.pathname + u.search + u.hash);
      } catch (_) {}
    });
  }

  if (!activeTheme || activeTheme === 'none') return;

  // Dönemsel tema CSS dosyasını yalnızca aktif bir tema varsa yükle (normal günlerde 88 KB tasarruf)
  if (!document.getElementById('seasonal-theme-css')) {
    const seasonalLink = document.createElement('link');
    seasonalLink.id = 'seasonal-theme-css';
    seasonalLink.rel = 'stylesheet';
    seasonalLink.href = '/themes.css?v=23';
    document.head.appendChild(seasonalLink);
  }

  const nowInit = new Date();
  const targetYear = nowInit.getMonth() === 11 ? nowInit.getFullYear() + 1 : nowInit.getFullYear();
  const isNational = ['oct29', 'may19', 'apr23', 'aug30'].includes(activeTheme);
  const isPassPage = document.body.classList.contains('pass-page');

  document.body.classList.add('has-season', `theme-${activeTheme}`);
  if (isNational) document.body.classList.add('theme-national');
  syncMetaThemeColor();

  // A) Sadece Kutlama / Özel Günler İçin Üst Başlık (Diğer temalarda gereksiz bar gösterilmez)
  const badgeEl = document.getElementById('season-badge');
  const badgeMap = {
    nov10:  ['', '10 KASIM', '1881–193∞ Saygı ve Özlemle Anıyoruz'],
    oct29:  ['🇹🇷', '29 EKİM', 'Cumhuriyet Bayramımız Kutlu Olsun'],
    may19:  ['🇹🇷', '19 MAYIS', 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı'],
    apr23:  ['🇹🇷', '23 NİSAN', 'Ulusal Egemenlik ve Çocuk Bayramı'],
    aug30:  ['🇹🇷', '30 AĞUSTOS', 'Zafer Bayramımız Kutlu Olsun'],
    winter: ['❄', 'MUTLU YILLAR', `Hoş Geldin ${targetYear}`],
    campus: ['🎓', 'HOŞ GELDİN KAMPÜS', 'ESOGÜ Yeni Dönem Başlıyor'],
    finals: ['☕', 'FİNAL HAFTASI', 'Tüm Üniversite Öğrencilerine Başarılar']
  };
  if (badgeEl && badgeMap[activeTheme]) {
    const [ico, mainTxt, accentTxt] = badgeMap[activeTheme];
    badgeEl.innerHTML = '';
    if (ico) badgeEl.appendChild(el('span', { text: ico }));
    badgeEl.appendChild(el('span', { text: mainTxt }));
    badgeEl.appendChild(el('span', { class: 'season-accent', text: accentTxt }));
    if (activeTheme === 'winter') badgeEl.title = 'Sürpriz için tıkla ❄';
    else if (activeTheme === 'campus') badgeEl.title = 'Kampüs sürprizi için tıkla 🎓';
    else if (isNational) badgeEl.title = 'Bayram kutlaması için tıkla 🇹🇷';
    badgeEl.hidden = false;
  }

  // B) Okunaklı 4 Kutulu Canlı Yılbaşı Geri Sayım Kartı (Sadece Ana Sayfa & Kış)
  const countdownEl = document.getElementById('winter-countdown');
  if (activeTheme === 'winter' && countdownEl) {
    countdownEl.title = 'Sürpriz için tıkla ❄';
    const targetDate = new Date(targetYear, 0, 1, 0, 0, 0);
    const pad2 = n => String(n).padStart(2, '0');
    const renderCountdown = () => {
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) {
        countdownEl.innerHTML = `<span class="countdown-done">❄ Mutlu Yıllar ${targetYear}! — ESOGÜ E-Spor</span>`;
        return false;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      countdownEl.innerHTML = `
        <span class="countdown-title">❄ ${targetYear}'ye Kalan Süre</span>
        <div class="countdown-units">
          <div class="cd-box"><span class="cd-val">${days}</span><span class="cd-lbl">Gün</span></div>
          <span class="cd-sep">:</span>
          <div class="cd-box"><span class="cd-val">${pad2(hours)}</span><span class="cd-lbl">Saat</span></div>
          <span class="cd-sep">:</span>
          <div class="cd-box"><span class="cd-val">${pad2(mins)}</span><span class="cd-lbl">Dakika</span></div>
          <span class="cd-sep">:</span>
          <div class="cd-box"><span class="cd-val">${pad2(secs)}</span><span class="cd-lbl">Saniye</span></div>
        </div>`;
      return true;
    };
    countdownEl.hidden = false;
    if (renderCountdown()) {
      const cdTimer = setInterval(() => {
        if (!renderCountdown()) clearInterval(cdTimer);
      }, 1000);
    }
  }

  // C) Üst Menü Altı Kavisli Süsleme Şeridi (Ana Sayfa & Player Pass)
  const lightsEl = document.getElementById('season-lights');
  if (lightsEl && (activeTheme === 'winter' || activeTheme === 'halloween' || isNational || activeTheme === 'sakura' || activeTheme === 'spring' || activeTheme === 'summer' || activeTheme === 'campus' || activeTheme === 'autumn')) {
    const swags = isPassPage ? 5 : 8;
    const step = 1200 / swags;
    let dPath = 'M0 1';
    for (let s = 0; s < swags; s++) {
      const cx = s * step + step / 2;
      const ex = (s + 1) * step;
      dPath += ` Q${cx} 14, ${ex} 1`;
    }
    const wireSvg = document.createElementNS(SVG_NS, 'svg');
    wireSvg.setAttribute('class', 'season-lights-wire');
    wireSvg.setAttribute('viewBox', '0 0 1200 18');
    wireSvg.setAttribute('preserveAspectRatio', 'none');
    const wirePath = document.createElementNS(SVG_NS, 'path');
    wirePath.setAttribute('d', dPath);
    wirePath.setAttribute('fill', 'none');
    wirePath.setAttribute('stroke',
      isNational ? 'rgba(255, 255, 255, 0.32)'
        : activeTheme === 'sakura' ? 'rgba(249, 168, 212, 0.3)'
          : activeTheme === 'spring' ? 'rgba(74, 222, 128, 0.32)'
            : activeTheme === 'summer' ? 'rgba(250, 204, 21, 0.38)'
              : activeTheme === 'campus' ? 'rgba(94, 234, 212, 0.36)'
                : activeTheme === 'autumn' ? 'rgba(245, 158, 11, 0.32)'
                  : 'rgba(205, 234, 255, 0.24)'
    );
    wirePath.setAttribute('stroke-width', '1.2');
    wireSvg.appendChild(wirePath);
    lightsEl.appendChild(wireSvg);

    const isNarrow = window.innerWidth < 640;

    if (isNational) {
      const flagCount = isPassPage ? (isNarrow ? 7 : 11) : (isNarrow ? 9 : 16);
      for (let i = 0; i < flagCount; i++) {
        const swagPos = ((i + 0.5) / flagCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 3 + Math.sin(frac * Math.PI) * 7;
        const flag = document.createElementNS(SVG_NS, 'svg');
        flag.setAttribute('class', 'season-flag');
        flag.setAttribute('viewBox', '0 0 30 20');
        flag.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        flag.style.setProperty('--bulb-dur', `${(3.2 + (i % 4) * 0.45).toFixed(2)}s`);
        flag.style.setProperty('--bulb-delay', `${((i % 5) * 0.4).toFixed(2)}s`);
        flag.innerHTML = '<rect width="30" height="20" rx="2" fill="#E30A17"/><circle cx="11.5" cy="10" r="5" fill="#fff"/><circle cx="12.9" cy="10" r="4" fill="#E30A17"/><polygon fill="#fff" points="19,7.2 19.9,9.3 22.1,9.4 20.4,10.8 21,13 19,11.7 17,13 17.6,10.8 15.9,9.4 18.1,9.3"/>';
        lightsEl.appendChild(flag);
      }
    } else if (activeTheme === 'sakura') {
      const flowerCount = isPassPage ? (isNarrow ? 8 : 13) : (isNarrow ? 10 : 18);
      for (let i = 0; i < flowerCount; i++) {
        const swagPos = ((i + 0.5) / flowerCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 3 + Math.sin(frac * Math.PI) * 7;
        const fl = document.createElementNS(SVG_NS, 'svg');
        fl.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        fl.style.setProperty('--bulb-dur', `${(3.6 + (i % 4) * 0.5).toFixed(2)}s`);
        fl.style.setProperty('--bulb-delay', `${((i % 5) * 0.45).toFixed(2)}s`);
        if (i % 3 === 1) {
          // Japon kağıt feneri (Chōchin)
          fl.setAttribute('class', 'season-lantern');
          fl.setAttribute('viewBox', '0 0 20 28');
          fl.innerHTML = '<rect x="7" y="1" width="6" height="3" rx="1" fill="#831843"/><ellipse cx="10" cy="13" rx="8" ry="10" fill="#f9a8d4"/><ellipse cx="10" cy="13" rx="5.5" ry="8" fill="#fdf2f8" opacity="0.55"/><line x1="3" y1="10" x2="17" y2="10" stroke="#be185d" stroke-width="0.8" opacity="0.45"/><line x1="3" y1="16" x2="17" y2="16" stroke="#be185d" stroke-width="0.8" opacity="0.45"/><rect x="7" y="22" width="6" height="2.5" rx="1" fill="#831843"/><line x1="10" y1="24.5" x2="10" y2="27.5" stroke="#fde68a" stroke-width="1.4"/>';
        } else {
          fl.setAttribute('class', 'season-blossom');
          fl.setAttribute('viewBox', '0 0 24 24');
          const col = i % 2 === 0 ? '#f9a8d4' : '#fbcfe8';
          fl.innerHTML = `<g transform="translate(12,12)"><ellipse cy="-6" rx="3.5" ry="5.5" fill="${col}"/><ellipse cx="5.7" cy="-1.8" rx="3.5" ry="5.5" transform="rotate(72 5.7 -1.8)" fill="${col}"/><ellipse cx="3.5" cy="4.8" rx="3.5" ry="5.5" transform="rotate(144 3.5 4.8)" fill="${col}"/><ellipse cx="-3.5" cy="4.8" rx="3.5" ry="5.5" transform="rotate(216 -3.5 4.8)" fill="${col}"/><ellipse cx="-5.7" cy="-1.8" rx="3.5" ry="5.5" transform="rotate(288 -5.7 -1.8)" fill="${col}"/><circle r="2.3" fill="#fde68a"/></g>`;
        }
        lightsEl.appendChild(fl);
      }
    } else if (activeTheme === 'spring') {
      const springCount = isPassPage ? (isNarrow ? 8 : 13) : (isNarrow ? 10 : 18);
      for (let i = 0; i < springCount; i++) {
        const swagPos = ((i + 0.5) / springCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 3 + Math.sin(frac * Math.PI) * 7;
        const elSvg = document.createElementNS(SVG_NS, 'svg');
        elSvg.setAttribute('class', 'season-blossom');
        elSvg.setAttribute('viewBox', '0 0 24 24');
        elSvg.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        elSvg.style.setProperty('--bulb-dur', `${(3.6 + (i % 4) * 0.5).toFixed(2)}s`);
        elSvg.style.setProperty('--bulb-delay', `${((i % 5) * 0.45).toFixed(2)}s`);
        if (i % 3 === 1) {
          elSvg.innerHTML = '<g transform="translate(12,12)"><ellipse cy="-5.8" rx="2.3" ry="4.8" fill="#ffffff"/><ellipse cx="5" cy="-2.9" rx="2.3" ry="4.8" transform="rotate(60 5 -2.9)" fill="#f8fafc"/><ellipse cx="5" cy="2.9" rx="2.3" ry="4.8" transform="rotate(120 5 2.9)" fill="#ffffff"/><ellipse cy="5.8" rx="2.3" ry="4.8" fill="#f8fafc"/><ellipse cx="-5" cy="2.9" rx="2.3" ry="4.8" transform="rotate(60 -5 2.9)" fill="#ffffff"/><ellipse cx="-5" cy="-2.9" rx="2.3" ry="4.8" transform="rotate(120 -5 -2.9)" fill="#f8fafc"/><circle r="2.8" fill="#facc15"/></g>';
        } else {
          const col = i % 2 === 0 ? '#4ade80' : '#22c55e';
          elSvg.innerHTML = `<path fill="${col}" d="M12 3 C18 6, 19 14, 12 21 C5 14, 6 6, 12 3 Z"/><path d="M12 5 L12 19" stroke="rgba(220,252,231,0.55)" stroke-width="1.2" stroke-linecap="round"/>`;
        }
        lightsEl.appendChild(elSvg);
      }
    } else if (activeTheme === 'summer') {
      const seaCount = isPassPage ? (isNarrow ? 8 : 13) : (isNarrow ? 10 : 18);
      for (let i = 0; i < seaCount; i++) {
        const swagPos = ((i + 0.5) / seaCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 3 + Math.sin(frac * Math.PI) * 7;
        const item = document.createElementNS(SVG_NS, 'svg');
        item.setAttribute('viewBox', '0 0 24 24');
        item.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        item.style.setProperty('--bulb-dur', `${(3.5 + (i % 4) * 0.48).toFixed(2)}s`);
        item.style.setProperty('--bulb-delay', `${((i % 5) * 0.42).toFixed(2)}s`);
        if (i % 2 === 0) {
          // Deniz Yıldızı (Mercan & Güneş Sarısı)
          item.setAttribute('class', 'season-seastar');
          const fillCol = i % 4 === 0 ? '#fb923c' : '#facc15';
          const rimCol = i % 4 === 0 ? '#fed7aa' : '#fef08a';
          item.innerHTML = `<g transform="translate(12,12)"><path d="M0 -9.5 C2 -3.4, 3.3 -2.6, 9.2 -3.1 C4 0.8, 3.8 2.2, 5.8 8 C1.4 4.1, -1.4 4.1, -5.8 8 C-3.8 2.2, -4 0.8, -9.2 -3.1 C-3.3 -2.6, -2 -3.4, 0 -9.5 Z" fill="${fillCol}" stroke="${rimCol}" stroke-width="0.9" stroke-linejoin="round"/><circle r="1.5" fill="#fffbeb"/></g>`;
        } else {
          // Deniz Kabuğu (Tarak Kabuğu — İnci Sarısı & Turkuaz)
          item.setAttribute('class', 'season-seashell');
          const shellFill = i % 4 === 1 ? '#fde68a' : '#7dd3fc';
          const shellStroke = i % 4 === 1 ? '#d97706' : '#0284c7';
          item.innerHTML = `<g transform="translate(12,13)"><path d="M-8.5 1.5 C-9.2 -5.8, -4.2 -9.5, 0 -9.5 C4.2 -9.5, 9.2 -5.8, 8.5 1.5 L3.2 5.2 L-3.2 5.2 Z" fill="${shellFill}" stroke="${shellStroke}" stroke-width="1" stroke-linejoin="round"/><path d="M0 4.4 L-4.6 -6.5 M0 4.4 L0 -8 M0 4.4 L4.6 -6.5" stroke="${shellStroke}" stroke-width="0.85" stroke-linecap="round" opacity="0.7"/></g>`;
        }
        lightsEl.appendChild(item);
      }
    } else if (activeTheme === 'campus') {
      const pennantCount = isPassPage ? (isNarrow ? 8 : 13) : (isNarrow ? 10 : 18);
      const pennantCols = ['#2b41a6', '#5eead4', '#fb923c', '#facc15'];
      for (let i = 0; i < pennantCount; i++) {
        const swagPos = ((i + 0.5) / pennantCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 3 + Math.sin(frac * Math.PI) * 7;
        const pn = document.createElementNS(SVG_NS, 'svg');
        pn.setAttribute('class', 'season-pennant');
        pn.setAttribute('viewBox', '0 0 20 26');
        pn.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        pn.style.setProperty('--bulb-dur', `${(3.4 + (i % 4) * 0.45).toFixed(2)}s`);
        pn.style.setProperty('--bulb-delay', `${((i % 5) * 0.42).toFixed(2)}s`);
        const col = pennantCols[i % pennantCols.length];
        pn.innerHTML = `<polygon points="2,2 18,2 10,24" fill="${col}" stroke="rgba(255,255,255,0.45)" stroke-width="1" stroke-linejoin="round"/><line x1="4" y1="6" x2="16" y2="6" stroke="rgba(15,23,42,0.28)" stroke-width="1.3" stroke-linecap="round"/>`;
        lightsEl.appendChild(pn);
      }
    } else if (activeTheme === 'autumn') {
      const leafCount = isPassPage ? (isNarrow ? 8 : 13) : (isNarrow ? 10 : 18);
      const leafCols = ['#fbbf24', '#ea580c', '#dc2626', '#f59e0b'];
      for (let i = 0; i < leafCount; i++) {
        const swagPos = ((i + 0.5) / leafCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 3 + Math.sin(frac * Math.PI) * 7;
        const lf = document.createElementNS(SVG_NS, 'svg');
        lf.setAttribute('class', 'season-blossom');
        lf.setAttribute('viewBox', '0 0 24 24');
        lf.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        lf.style.setProperty('--bulb-dur', `${(3.6 + (i % 4) * 0.5).toFixed(2)}s`);
        lf.style.setProperty('--bulb-delay', `${((i % 5) * 0.45).toFixed(2)}s`);
        const col = leafCols[i % leafCols.length];
        if (i % 2 === 0) {
          // Organik kıvrımlı 3 loblu sonbahar yaprağı
          lf.innerHTML = `<path fill="${col}" d="M12 20 C8 19, 4 17, 3 12 C6 11, 7 9.5, 5.5 6.5 C8.5 6, 10.2 4.5, 12 2 C13.8 4.5, 15.5 6, 18.5 6.5 C17 9.5, 18 11, 21 12 C20 17, 16 19, 12 20 Z"/><path d="M12 23 L12 5 M12 13 L7 10 M12 13 L17 10" stroke="rgba(254,243,199,0.58)" stroke-width="1.15" stroke-linecap="round" fill="none"/>`;
        } else {
          // Zarif kıvrımlı meşe/huş sonbahar yaprağı
          lf.innerHTML = `<path fill="${col}" d="M12 19.5 C7.2 17, 5 11.5, 7 6.8 C8.6 3.8, 10.6 2.4, 12 1.8 C13.4 2.4, 15.4 3.8, 17 6.8 C19 11.5, 16.8 17, 12 19.5 Z"/><path d="M12 22.8 C11.8 17, 12 10, 12 4.2 M12 13.5 L8.6 10.8 M12 10.5 L15.4 8" stroke="rgba(254,243,199,0.58)" stroke-width="1.15" stroke-linecap="round" fill="none"/>`;
        }
        lightsEl.appendChild(lf);
      }
    } else {
      const palette = activeTheme === 'winter'
        ? [
          { color: '#F4A261', glow: 'rgba(244, 162, 97, 0.72)', soft: 'rgba(244, 162, 97, 0.26)' },
          { color: '#7dd3fc', glow: 'rgba(125, 211, 252, 0.72)', soft: 'rgba(125, 211, 252, 0.24)' },
          { color: '#fde68a', glow: 'rgba(253, 230, 138, 0.72)', soft: 'rgba(253, 230, 138, 0.24)' },
          { color: '#f87171', glow: 'rgba(248, 113, 113, 0.65)', soft: 'rgba(248, 113, 113, 0.22)' }
        ]
        : [
          { color: '#F4A261', glow: 'rgba(244, 162, 97, 0.8)', soft: 'rgba(244, 162, 97, 0.3)' },
          { color: '#a78bfa', glow: 'rgba(167, 139, 250, 0.78)', soft: 'rgba(167, 139, 250, 0.28)' },
          { color: '#34d399', glow: 'rgba(52, 211, 153, 0.65)', soft: 'rgba(52, 211, 153, 0.22)' }
        ];
      const bulbCount = isPassPage ? (isNarrow ? 10 : 16) : (isNarrow ? 12 : 24);
      for (let i = 0; i < bulbCount; i++) {
        const c = palette[i % palette.length];
        const bulb = document.createElement('span');
        bulb.className = 'season-bulb';
        const swagPos = ((i + 0.5) / bulbCount) * swags;
        const frac = swagPos - Math.floor(swagPos);
        const dropPx = 4 + Math.sin(frac * Math.PI) * 7;
        bulb.style.setProperty('--bulb-color', c.color);
        bulb.style.setProperty('--bulb-glow', c.glow);
        bulb.style.setProperty('--bulb-glow-soft', c.soft);
        bulb.style.setProperty('--bulb-drop', `${dropPx.toFixed(1)}px`);
        bulb.style.setProperty('--bulb-dur', `${(3.2 + (i % 4) * 0.55).toFixed(2)}s`);
        bulb.style.setProperty('--bulb-delay', `${((i % 5) * 0.55).toFixed(2)}s`);
        lightsEl.appendChild(bulb);
      }
    }
    lightsEl.hidden = false;
  }

  // C2) Turnuva Modu: Sade & Özelleştirilebilir Espor Yayın Bandı (data.js -> TOURNAMENT_TICKER)
  const tickerEl = document.getElementById('tournament-ticker');
  if (tickerEl && activeTheme === 'tournament') {
    const fallbackItems = ['WORLDS', 'VCT CHAMPIONS', 'LEAGUE OF LEGENDS', 'VALORANT', 'TEAMFIGHT TACTICS', 'ESOGÜ E-SPOR'];
    const items = (typeof TOURNAMENT_TICKER !== 'undefined' && Array.isArray(TOURNAMENT_TICKER) && TOURNAMENT_TICKER.length)
      ? TOURNAMENT_TICKER
      : fallbackItems;
    const repeated = items.concat(items, items, items);
    tickerEl.innerHTML = '';
    const tag = el('div', { class: 'ticker-stage' }, [
      el('span', { class: 'ticker-stage-dot' }),
      document.createTextNode('STAGE')
    ]);
    const track = el('div', { class: 'ticker-track' }, repeated.map(txt => el('span', { text: String(txt) })));
    tickerEl.appendChild(tag);
    tickerEl.appendChild(track);
    tickerEl.hidden = false;
  }

  // D) Zengin Tematik Canvas Atmosferi
  const canvasThemes = ['winter', 'sakura', 'spring', 'summer', 'autumn', 'tournament', 'campus', 'halloween', 'oct29', 'may19', 'apr23', 'aug30'];
  const canvas = document.getElementById('season-canvas');
  let spawnThemeBurst = null;
  let spawnShootingStar = null;
  let windGust = 0;

  if (canvasThemes.includes(activeTheme) && canvas && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ctx = canvas.getContext('2d');
    canvas.hidden = false;
    let width = 0, height = 0, rafId = null, tick = 0;
    const particles = [];
    const bats = [];
    const bees = [];
    const butterflies = [];
    const springFireflies = [];
    const yakamozGlints = [];
    const waterRipples = [];
    const nightStars = [];
    const shootingStars = [];
    let meteorCooldown = 45;
    const sparkles = [];
    const bursts = [];

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const isMobile = window.innerWidth < 768;

    function drawFivePointStar(cx, cy, outerR, innerR, rot) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    function drawSakuraPetal(sz) {
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.bezierCurveTo(sz * 0.85, -sz * 0.85, sz * 0.9, sz * 0.45, 0, sz);
      ctx.bezierCurveTo(-sz * 0.9, sz * 0.45, -sz * 0.85, -sz * 0.85, 0, -sz);
      ctx.closePath();
      ctx.fill();
    }

    function drawSpringLeaf(sz) {
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.bezierCurveTo(sz * 0.78, -sz * 0.45, sz * 0.72, sz * 0.55, 0, sz);
      ctx.bezierCurveTo(-sz * 0.72, sz * 0.55, -sz * 0.78, -sz * 0.45, 0, -sz);
      ctx.closePath();
      ctx.fill();
    }

    function drawDaisy(sz, alpha, petalTint, light) {
      const a = light ? Math.min(0.95, alpha + 0.25) : alpha;
      ctx.fillStyle = `rgba(${petalTint}, ${a.toFixed(2)})`;
      ctx.strokeStyle = light ? `rgba(15, 23, 42, ${(a * 0.22).toFixed(2)})` : 'transparent';
      ctx.lineWidth = light ? 0.7 : 0;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -sz * 0.55, sz * 0.24, sz * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        if (light) ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = `rgba(234, 179, 8, ${Math.min(1, a + 0.12).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawBee(sz, dir, wingPhase, alpha, light) {
      const a = light ? Math.min(0.92, alpha + 0.22) : alpha;
      ctx.save();
      if (dir < 0) ctx.scale(-1, 1);
      const wingTilt = Math.sin(wingPhase) * 0.45;
      ctx.fillStyle = light ? `rgba(148, 163, 184, ${(a * 0.48).toFixed(2)})` : `rgba(220, 252, 231, ${(a * 0.75).toFixed(2)})`;
      ctx.save();
      ctx.translate(-sz * 0.08, -sz * 0.28);
      ctx.rotate(-0.4 + wingTilt);
      ctx.beginPath();
      ctx.ellipse(0, -sz * 0.34, sz * 0.22, sz * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(sz * 0.14, -sz * 0.24);
      ctx.rotate(0.3 - wingTilt);
      ctx.beginPath();
      ctx.ellipse(0, -sz * 0.28, sz * 0.18, sz * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = `rgba(${light ? '234, 179, 8' : '250, 204, 21'}, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 0.58, sz * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(12, 16, 14, ${(a * 0.92).toFixed(2)})`;
      ctx.fillRect(-sz * 0.28, -sz * 0.29, sz * 0.15, sz * 0.58);
      ctx.fillRect(sz * 0.02, -sz * 0.31, sz * 0.15, sz * 0.62);
      ctx.beginPath();
      ctx.arc(sz * 0.52, -sz * 0.04, sz * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawButterfly(sz, flap, primaryRgb, accentRgb, alpha, light) {
      const a = light ? Math.min(0.92, alpha + 0.22) : alpha;
      const spread = 0.34 + Math.abs(Math.sin(flap)) * 0.66;
      ctx.save();
      // Üst & alt kanatlar (iki yanda simetrik)
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * spread, 1);
        ctx.fillStyle = `rgba(${primaryRgb}, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(sz * 0.48, -sz * 0.24, sz * 0.56, sz * 0.36, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${accentRgb}, ${(a * 0.88).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(sz * 0.36, sz * 0.28, sz * 0.4, sz * 0.28, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // İnce gövde
      ctx.fillStyle = light ? `rgba(20, 40, 28, ${(a * 0.85).toFixed(2)})` : `rgba(240, 253, 244, ${(a * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 0.1, sz * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawDandelionSeed(sz, alpha, light) {
      const a = light ? Math.min(0.75, alpha + 0.18) : alpha;
      const col = light ? '21, 128, 61' : '254, 249, 195';
      ctx.strokeStyle = `rgba(${col}, ${a.toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.7);
      ctx.lineTo(0, -sz * 0.15);
      for (let i = -2; i <= 2; i++) {
        const ang = -Math.PI / 2 + i * 0.36;
        ctx.moveTo(0, -sz * 0.15);
        ctx.lineTo(Math.cos(ang) * sz * 0.72, -sz * 0.15 + Math.sin(ang) * sz * 0.72);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(${light ? '180, 83, 9' : '250, 204, 21'}, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, sz * 0.72, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawSnowflake(r, alpha, light, detailed) {
      const a = light ? Math.min(0.95, alpha + 0.34) : Math.min(0.96, alpha + 0.14);
      const drawArms = () => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          // Ana kristal kolu
          ctx.moveTo(0, 0);
          ctx.lineTo(ca * r, sa * r);
          // Dış V kristal dalları
          const bx = ca * r * 0.58, by = sa * r * 0.58;
          const branchLen = r * 0.36;
          const a1 = ang + 0.68, a2 = ang - 0.68;
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a1) * branchLen, by + Math.sin(a1) * branchLen);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a2) * branchLen, by + Math.sin(a2) * branchLen);
          // Yakın katmandaki büyük kar tanelerine ek iç kristal dalları
          if (detailed) {
            const ix = ca * r * 0.32, iy = sa * r * 0.32;
            const innerLen = r * 0.24;
            ctx.moveTo(ix, iy);
            ctx.lineTo(ix + Math.cos(a1) * innerLen, iy + Math.sin(a1) * innerLen);
            ctx.moveTo(ix, iy);
            ctx.lineTo(ix + Math.cos(a2) * innerLen, iy + Math.sin(a2) * innerLen);
          }
        }
        ctx.stroke();
      };

      ctx.lineCap = 'round';
      if (light) {
        // Açık kış gökyüzünde ince buz-mavi kenar + bembeyaz kristal kar tanesi
        ctx.strokeStyle = `rgba(3, 105, 161, ${(a * 0.38).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, r * 0.23);
        drawArms();
        ctx.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.lineWidth = Math.max(0.95, r * 0.13);
        drawArms();
      } else {
        ctx.strokeStyle = `rgba(232, 246, 255, ${a.toFixed(2)})`;
        ctx.lineWidth = Math.max(0.9, r * 0.14);
        drawArms();
      }
      // Merkez buz kristali çekirdeği
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.85, r * 0.14), 0, Math.PI * 2);
      ctx.fillStyle = light
        ? `rgba(255, 255, 255, ${a.toFixed(2)})`
        : `rgba(240, 249, 255, ${Math.min(1, a + 0.12).toFixed(2)})`;
      ctx.fill();
    }

    function drawAutumnLeaf(sz, variant, alpha, light) {
      const s = sz / 12;
      ctx.beginPath();
      if (variant === 0) {
        // Organik 3 loblu yumuşak kıvrımlı çınar / akçaağaç sonbahar yaprağı
        ctx.moveTo(0, 8.5 * s);
        ctx.bezierCurveTo(-4.5 * s, 7.5 * s, -9.5 * s, 6.2 * s, -11.5 * s, 1.2 * s);
        ctx.bezierCurveTo(-8.2 * s, 0.2 * s, -7 * s, -1.8 * s, -8.5 * s, -5.2 * s);
        ctx.bezierCurveTo(-4.8 * s, -5.8 * s, -2.6 * s, -8.8 * s, 0, -13.5 * s);
        ctx.bezierCurveTo(2.6 * s, -8.8 * s, 4.8 * s, -5.8 * s, 8.5 * s, -5.2 * s);
        ctx.bezierCurveTo(7 * s, -1.8 * s, 8.2 * s, 0.2 * s, 11.5 * s, 1.2 * s);
        ctx.bezierCurveTo(9.5 * s, 6.2 * s, 4.5 * s, 7.5 * s, 0, 8.5 * s);
      } else if (variant === 1) {
        // Kıvrımlı meşe / kestane sonbahar yaprağı
        ctx.moveTo(0, 9.5 * s);
        ctx.bezierCurveTo(-5.5 * s, 8 * s, -9 * s, 3.2 * s, -7.8 * s, -1.2 * s);
        ctx.bezierCurveTo(-9.2 * s, -4.5 * s, -6.2 * s, -9.2 * s, 0, -13 * s);
        ctx.bezierCurveTo(6.2 * s, -9.2 * s, 9.2 * s, -4.5 * s, 7.8 * s, -1.2 * s);
        ctx.bezierCurveTo(9 * s, 3.2 * s, 5.5 * s, 8 * s, 0, 9.5 * s);
      } else {
        // Zarif sivri uçlu huş / ıhlamur yaprağı
        ctx.moveTo(0, 9 * s);
        ctx.bezierCurveTo(-6.8 * s, 5.8 * s, -8.5 * s, -2.5 * s, -4.5 * s, -8.2 * s);
        ctx.quadraticCurveTo(-1.8 * s, -11.5 * s, 0, -13.2 * s);
        ctx.quadraticCurveTo(1.8 * s, -11.5 * s, 4.5 * s, -8.2 * s);
        ctx.bezierCurveTo(8.5 * s, -2.5 * s, 6.8 * s, 5.8 * s, 0, 9 * s);
      }
      ctx.closePath();
      ctx.fill();

      // Kıvrık yaprak sapı ve ince orta/yan damarlar
      const veinAlpha = Math.min(0.65, alpha * 0.65);
      ctx.strokeStyle = light
        ? `rgba(120, 53, 15, ${veinAlpha.toFixed(2)})`
        : `rgba(254, 243, 199, ${veinAlpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(0.7, 0.85 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Sap + orta damar
      ctx.moveTo(1.2 * s, 12.6 * s);
      ctx.quadraticCurveTo(-0.3 * s, 10.4 * s, 0, 8.2 * s);
      ctx.lineTo(0, -10.2 * s);
      // Yan damarlar
      ctx.moveTo(0, 2.2 * s);
      ctx.lineTo(-4.8 * s, -1.2 * s);
      ctx.moveTo(0, 2.2 * s);
      ctx.lineTo(4.8 * s, -1.2 * s);
      ctx.moveTo(0, -3.2 * s);
      ctx.lineTo(-3.4 * s, -6.2 * s);
      ctx.moveTo(0, -3.2 * s);
      ctx.lineTo(3.4 * s, -6.2 * s);
      ctx.stroke();
    }

    function drawBat(sz, flap) {
      const wy = Math.sin(flap) * sz * 0.42;
      const tipY = wy - sz * 0.16;
      const elbowY = wy * 0.55 - sz * 0.46;
      ctx.beginPath();
      // Baş ve iki sivri yarasa kulağı
      ctx.moveTo(0, -sz * 0.2);
      ctx.lineTo(-sz * 0.11, -sz * 0.38);
      ctx.lineTo(-sz * 0.2, -sz * 0.16);
      // Sol kanat üst dirsek & kanat ucu
      ctx.quadraticCurveTo(-sz * 0.48, elbowY, -sz * 0.66, elbowY + sz * 0.06);
      ctx.quadraticCurveTo(-sz * 0.88, elbowY + sz * 0.18, -sz * 1.15, tipY);
      // Sol kanat alt 3 taraklı membran kıvrımı
      ctx.quadraticCurveTo(-sz * 0.88, wy * 0.5 + sz * 0.18, -sz * 0.72, wy * 0.35 + sz * 0.3);
      ctx.quadraticCurveTo(-sz * 0.56, wy * 0.25 + sz * 0.12, -sz * 0.42, wy * 0.2 + sz * 0.28);
      ctx.quadraticCurveTo(-sz * 0.26, sz * 0.14, -sz * 0.16, sz * 0.24);
      // Sivri kuyruk
      ctx.lineTo(0, sz * 0.36);
      // Sağ kanat alt 3 taraklı membran kıvrımı
      ctx.lineTo(sz * 0.16, sz * 0.24);
      ctx.quadraticCurveTo(sz * 0.26, sz * 0.14, sz * 0.42, wy * 0.2 + sz * 0.28);
      ctx.quadraticCurveTo(sz * 0.56, wy * 0.25 + sz * 0.12, sz * 0.72, wy * 0.35 + sz * 0.3);
      ctx.quadraticCurveTo(sz * 0.88, wy * 0.5 + sz * 0.18, sz * 1.15, tipY);
      // Sağ kanat üst dirsek & sağ kulak
      ctx.quadraticCurveTo(sz * 0.88, elbowY + sz * 0.18, sz * 0.66, elbowY + sz * 0.06);
      ctx.quadraticCurveTo(sz * 0.48, elbowY, sz * 0.2, -sz * 0.16);
      ctx.lineTo(sz * 0.11, -sz * 0.38);
      ctx.closePath();
      ctx.fill();
    }

    const burstPalettes = {
      winter: ['244, 162, 97', '253, 230, 138', '186, 230, 253', '104, 182, 186', '255, 255, 255'],
      national: ['227, 10, 23', '255, 255, 255', '254, 202, 202', '248, 113, 113'],
      sakura: ['249, 168, 212', '244, 114, 182', '255, 241, 248', '253, 230, 138'],
      spring: ['74, 222, 128', '34, 197, 94', '250, 204, 21', '255, 255, 255'],
      summer: ['250, 204, 21', '254, 240, 138', '56, 189, 248', '251, 146, 60'],
      campus: ['94, 234, 212', '251, 146, 60', '250, 204, 21', '56, 189, 248', '255, 255, 255'],
      autumn: ['251, 191, 36', '234, 88, 12', '220, 38, 38', '245, 158, 11'],
      halloween: ['244, 162, 97', '167, 139, 250', '139, 92, 246', '52, 211, 153']
    };
    const burstColors = isNational ? burstPalettes.national : (burstPalettes[activeTheme] || burstPalettes.winter);
    spawnThemeBurst = (originX, originY) => {
      for (let i = 0; i < 40; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.9 + Math.random() * 5.4;
        bursts.push({
          x: originX, y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.9,
          size: 2.8 + Math.random() * 4.2,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.12,
          variant: i % 3,
          life: 1, decay: 0.014 + Math.random() * 0.013,
          kind: isNational ? (i % 2 === 0 ? 'star5' : 'orb')
            : activeTheme === 'sakura' ? 'petal'
              : activeTheme === 'spring' ? (i % 3 === 0 ? 'orb' : 'sleaf')
                : activeTheme === 'autumn' ? 'autumnleaf'
                  : activeTheme === 'campus' ? (i % 2 === 0 ? 'diamond' : 'orb')
                    : (i % 3 === 0 ? 'orb' : 'star'),
          tint: burstColors[i % burstColors.length]
        });
      }
    };

    if (['winter', 'sakura', 'spring', 'summer', 'campus', 'autumn', 'halloween'].includes(activeTheme) || isNational) {
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let lastSpawn = 0;
        const cursorTints = isNational ? ['227, 10, 23', '255, 255, 255']
          : activeTheme === 'sakura' ? ['249, 168, 212', '255, 241, 248']
            : activeTheme === 'spring' ? ['74, 222, 128', '250, 204, 21']
              : activeTheme === 'summer' ? ['250, 204, 21', '56, 189, 248']
                : activeTheme === 'campus' ? ['94, 234, 212', '251, 146, 60']
                  : activeTheme === 'autumn' ? ['251, 191, 36', '234, 88, 12']
                    : activeTheme === 'halloween' ? ['244, 162, 97', '167, 139, 250']
                      : ['210, 240, 255', '244, 162, 97'];
        window.addEventListener('mousemove', e => {
          const now = performance.now();
          if (now - lastSpawn < 38) return;
          lastSpawn = now;
          if (sparkles.length > 26) sparkles.shift();
          sparkles.push({
            x: e.clientX + (Math.random() - 0.5) * 10,
            y: e.clientY + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 0.45,
            vy: 0.45 + Math.random() * 0.65,
            size: 2.4 + Math.random() * 2.6,
            life: 1, decay: 0.022 + Math.random() * 0.014,
            tint: cursorTints[Math.random() > 0.45 ? 0 : 1]
          });
        }, { passive: true });
      }
    }

    // Player Pass'te biraz daha sakin yoğunluk (kartı ön planda tutar)
    const densityScale = isPassPage ? 0.72 : 1;

    if (activeTheme === 'winter') {
      const flakeCount = Math.round((isMobile ? 42 : 70) * densityScale);
      for (let i = 0; i < flakeCount; i++) {
        const layer = i % 3;
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          r: layer === 0 ? 2.4 + Math.random() * 1.2 : layer === 1 ? 4.6 + Math.random() * 2.2 : 7.4 + Math.random() * 3.2,
          layer,
          speedY: layer === 0 ? 0.34 + Math.random() * 0.32 : layer === 1 ? 0.58 + Math.random() * 0.44 : 0.85 + Math.random() * 0.52,
          drift: 0.28 + layer * 0.2 + Math.random() * 0.24,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * (layer === 2 ? 0.018 : 0.012),
          alpha: layer === 0 ? 0.3 + Math.random() * 0.16 : layer === 1 ? 0.48 + Math.random() * 0.22 : 0.62 + Math.random() * 0.24
        });
      }
    } else if (isNational) {
      const count = Math.round((isMobile ? 34 : 58) * densityScale);
      for (let i = 0; i < count; i++) {
        const layer = i % 3;
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          size: layer === 0 ? 3.2 + Math.random() * 1.8 : layer === 1 ? 5.0 + Math.random() * 2.2 : 7.0 + Math.random() * 2.5,
          kind: i % 3 === 0 ? 'ribbon' : 'star5',
          speedY: 0.4 + layer * 0.28 + Math.random() * 0.3,
          drift: 0.3 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.025,
          alpha: 0.24 + layer * 0.14 + Math.random() * 0.16,
          tint: i % 2 === 0 ? '227, 10, 23' : '255, 255, 255'
        });
      }
    } else if (activeTheme === 'spring') {
      const count = Math.round((isMobile ? 28 : 48) * densityScale);
      const leafTints = ['74, 222, 128', '34, 197, 94', '134, 239, 172', '16, 185, 129'];
      const flowerTints = ['255, 255, 255', '254, 240, 138', '251, 207, 232', '186, 230, 253'];
      for (let i = 0; i < count; i++) {
        const layer = i % 3;
        const kind = i % 7 === 0 ? 'daisy' : (i % 5 === 0 ? 'seed' : 'sleaf');
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          kind,
          size: kind === 'daisy'
            ? 5.8 + layer * 1.8 + Math.random() * 2.0
            : kind === 'seed'
              ? 6.5 + Math.random() * 3.5
              : (layer === 0 ? 4.2 + Math.random() * 1.8 : layer === 1 ? 6.5 + Math.random() * 2.2 : 9.0 + Math.random() * 2.6),
          layer,
          speedY: kind === 'seed' ? -(0.18 + Math.random() * 0.24) : (0.34 + layer * 0.24 + Math.random() * 0.26),
          speedX: kind === 'seed' ? (0.38 + Math.random() * 0.34) : (0.22 + layer * 0.16 + Math.random() * 0.24),
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.024,
          flip: Math.random() * Math.PI * 2,
          flipSpeed: 0.018 + Math.random() * 0.02,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.28 + layer * 0.14 + Math.random() * 0.16,
          tint: kind === 'daisy' ? flowerTints[i % flowerTints.length] : leafTints[i % leafTints.length]
        });
      }
      const beeCount = isPassPage ? 1 : (isMobile ? 1 : 2);
      for (let i = 0; i < beeCount; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        bees.push({
          x: Math.random() * width,
          y: 110 + Math.random() * (height * 0.5),
          vx: dir * (0.65 + Math.random() * 0.4),
          size: 7.5 + Math.random() * 2.2,
          wing: Math.random() * Math.PI * 2,
          bob: Math.random() * Math.PI * 2,
          bobAmp: 0.45 + Math.random() * 0.35,
          alpha: 0.56 + Math.random() * 0.2
        });
      }
      const bfPalettes = [
        ['250, 204, 21', '245, 158, 11'],
        ['56, 189, 248', '125, 211, 252'],
        ['244, 114, 182', '251, 207, 232']
      ];
      const bfCount = isPassPage ? 1 : (isMobile ? 2 : 3);
      for (let i = 0; i < bfCount; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const pal = bfPalettes[i % bfPalettes.length];
        butterflies.push({
          x: Math.random() * width,
          y: 90 + Math.random() * (height * 0.55),
          vx: dir * (0.55 + Math.random() * 0.45),
          vy: (Math.random() - 0.5) * 0.25,
          size: 9.5 + Math.random() * 3.5,
          flap: Math.random() * Math.PI * 2,
          flapSpeed: 0.18 + Math.random() * 0.08,
          bob: Math.random() * Math.PI * 2,
          primary: pal[0],
          accent: pal[1],
          alpha: 0.62 + Math.random() * 0.2
        });
      }
      // Bahar akşamı altın-yeşil ateş böcekleri & parlayan polen ışıkları (özellikle koyu temada bahar sıcaklığı verir)
      const fireflyCount = Math.round((isMobile ? 16 : 26) * densityScale);
      const ffTints = ['254, 240, 138', '134, 239, 172', '253, 224, 71', '251, 207, 232'];
      for (let i = 0; i < fireflyCount; i++) {
        springFireflies.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.5 + Math.random() * 1.9,
          speedY: -(0.14 + Math.random() * 0.28),
          drift: 0.32 + Math.random() * 0.38,
          phase: Math.random() * Math.PI * 2,
          pulse: Math.random() * Math.PI * 2,
          pulseSpeed: 0.024 + Math.random() * 0.032,
          alpha: 0.42 + Math.random() * 0.4,
          tint: ffTints[i % ffTints.length]
        });
      }
    } else if (activeTheme === 'summer') {
      // Küçük parıldayan sarı güneş ışığı noktaları
      const dotCount = Math.round((isMobile ? 38 : 62) * densityScale);
      const tints = ['250, 204, 21', '254, 240, 138', '253, 224, 71', '245, 158, 11'];
      for (let i = 0; i < dotCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.15 + Math.random() * 1.65,
          speedY: -(0.16 + Math.random() * 0.34),
          drift: 0.22 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          twinkle: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.024 + Math.random() * 0.032,
          alpha: 0.34 + Math.random() * 0.42,
          tint: tints[i % tints.length]
        });
      }
      // Deniz bölgesinde yumuşak su yüzeyi parıltıları
      const glintCount = Math.round((isMobile ? 14 : 24) * densityScale);
      for (let i = 0; i < glintCount; i++) {
        yakamozGlints.push({
          x: Math.random() * width,
          y: height * (0.08 + Math.random() * 0.48),
          w: 14 + Math.random() * 32,
          phase: Math.random() * Math.PI * 2,
          speed: 0.018 + Math.random() * 0.026,
          driftX: (Math.random() - 0.5) * 0.16,
          alpha: 0.16 + Math.random() * 0.28
        });
      }
      // Perseid Yıldız Yağmuru için üst gece gökyüzü yıldızları & kayan yıldız üreteci
      const starCount = Math.round((isMobile ? 20 : 38) * densityScale);
      for (let i = 0; i < starCount; i++) {
        nightStars.push({
          x: Math.random() * width,
          y: 28 + Math.random() * (height * 0.44),
          r: 0.7 + Math.random() * 1.15,
          phase: Math.random() * Math.PI * 2,
          speed: 0.02 + Math.random() * 0.035,
          alpha: 0.35 + Math.random() * 0.55
        });
      }
      spawnShootingStar = () => {
        const startX = width * (0.18 + Math.random() * 0.78);
        const startY = 24 + Math.random() * (height * 0.24);
        const speed = 9.5 + Math.random() * 5.5;
        const angle = Math.PI * (0.68 + Math.random() * 0.14); // Sağ üstten sol alta zarif açı
        shootingStars.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          len: 75 + Math.random() * 65,
          life: 1,
          decay: 0.017 + Math.random() * 0.01
        });
      };
      // Tıklamada su yüzeyinde yayılan ince dalga halkaları
      document.addEventListener('pointerdown', e => {
        if (waterRipples.length > 10) waterRipples.shift();
        waterRipples.push({
          x: e.clientX,
          y: e.clientY,
          r: 8,
          maxR: 62 + Math.random() * 26,
          life: 1
        });
      }, { passive: true });
    } else if (activeTheme === 'sakura' || activeTheme === 'autumn') {
      const leafCount = Math.round((isMobile ? 36 : 62) * densityScale);
      const tints = activeTheme === 'sakura'
        ? ['249, 168, 212', '244, 114, 182', '251, 207, 232', '255, 235, 245']
        : ['251, 191, 36', '234, 88, 12', '217, 119, 6', '185, 28, 28'];
      for (let i = 0; i < leafCount; i++) {
        const layer = i % 3;
        const isAut = activeTheme === 'autumn';
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          size: isAut
            ? (layer === 0 ? 5.4 + Math.random() * 2.0 : layer === 1 ? 8.4 + Math.random() * 2.8 : 11.8 + Math.random() * 3.4)
            : (layer === 0 ? 4.5 + Math.random() * 2.0 : layer === 1 ? 7.0 + Math.random() * 2.6 : 10.2 + Math.random() * 3.2),
          layer,
          variant: i % 3,
          speedY: 0.45 + layer * 0.32 + Math.random() * 0.35,
          speedX: 0.3 + layer * 0.22 + Math.random() * 0.3,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.032,
          flip: Math.random() * Math.PI * 2,
          flipSpeed: 0.022 + Math.random() * 0.024,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.28 + layer * 0.16 + Math.random() * 0.2,
          tint: tints[i % tints.length]
        });
      }
    } else if (activeTheme === 'halloween') {
      const emberCount = Math.round((isMobile ? 34 : 58) * densityScale);
      const tints = ['244, 162, 97', '167, 139, 250', '139, 92, 246', '52, 211, 153'];
      for (let i = 0; i < emberCount; i++) {
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          r: 1.4 + Math.random() * 2.6,
          speedY: -(0.32 + Math.random() * 0.65),
          phase: Math.random() * Math.PI * 2,
          drift: 0.32 + Math.random() * 0.45,
          alpha: 0.24 + Math.random() * 0.45,
          tint: tints[i % tints.length]
        });
      }
      const batCount = isPassPage ? (isMobile ? 3 : 5) : (isMobile ? 4 : 8);
      for (let i = 0; i < batCount; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        bats.push({
          x: Math.random() * width,
          y: 70 + Math.random() * (height * 0.55),
          vx: dir * (0.7 + Math.random() * 0.8),
          size: 11 + Math.random() * 9,
          flap: Math.random() * Math.PI * 2,
          flapSpeed: 0.14 + Math.random() * 0.08,
          bob: Math.random() * Math.PI * 2,
          alpha: 0.22 + Math.random() * 0.22
        });
      }
    } else if (activeTheme === 'campus') {
      const campusCount = Math.round((isMobile ? 28 : 48) * densityScale);
      const tints = ['94, 234, 212', '251, 146, 60', '250, 204, 21', '56, 189, 248'];
      for (let i = 0; i < campusCount; i++) {
        const kind = i % 3 === 0 ? 'diamond' : (i % 3 === 1 ? 'spark4' : 'orb');
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          kind,
          r: kind === 'orb' ? 1.5 + Math.random() * 1.9 : 3.2 + Math.random() * 2.8,
          speedY: -(0.28 + Math.random() * 0.52),
          phase: Math.random() * Math.PI * 2,
          drift: 0.28 + Math.random() * 0.4,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.03,
          alpha: 0.28 + Math.random() * 0.42,
          tint: tints[i % tints.length]
        });
      }
    } else {
      const sparkCount = Math.round((isMobile ? 22 : 36) * densityScale);
      const tints = ['251, 191, 36', '253, 230, 138', '244, 162, 97'];
      for (let i = 0; i < sparkCount; i++) {
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          r: 1.2 + Math.random() * 2.2,
          speedY: -(0.28 + Math.random() * 0.55),
          phase: Math.random() * Math.PI * 2,
          drift: 0.25 + Math.random() * 0.35,
          alpha: 0.2 + Math.random() * 0.4,
          tint: tints[i % tints.length]
        });
      }
    }

    function drawSeasonCanvas() {
      tick += 0.008;
      if (windGust > 0.02) windGust *= 0.975;
      else windGust = 0;
      ctx.clearRect(0, 0, width, height);
      const light = isLightMode();

      if (activeTheme === 'winter') {
        const wind = Math.sin(tick) * 0.28;
        for (const f of particles) {
          f.y += f.speedY;
          f.phase += 0.014;
          f.rot += f.rotSpeed;
          f.x += Math.sin(f.phase) * f.drift + wind * (f.layer + 1) * 0.45;
          if (f.y > height + 16) { f.y = -16; f.x = Math.random() * width; }
          if (f.x > width + 16) f.x = -16;
          if (f.x < -16) f.x = width + 16;

          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          drawSnowflake(f.r, f.alpha, light, f.layer === 2);
          ctx.restore();
        }
      } else if (isNational) {
        for (const p of particles) {
          p.y += p.speedY;
          p.phase += 0.018;
          p.x += Math.sin(p.phase) * p.drift;
          p.rot += p.rotSpeed;
          if (p.y > height + 14) { p.y = -14; p.x = Math.random() * width; }
          if (p.x > width + 14) p.x = -14;
          if (p.x < -14) p.x = width + 14;

          const tint = (light && p.tint === '255, 255, 255') ? '153, 27, 27' : p.tint;
          const a = light ? Math.min(0.75, p.alpha + 0.12) : p.alpha;
          ctx.fillStyle = `rgba(${tint}, ${a.toFixed(2)})`;
          if (p.kind === 'star5') {
            drawFivePointStar(p.x, p.y, p.size, p.size * 0.42, p.rot);
          } else {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillRect(-p.size * 0.7, -p.size * 0.22, p.size * 1.4, p.size * 0.44);
            ctx.restore();
          }
        }
      } else if (activeTheme === 'spring') {
        const breeze = Math.sin(tick * 0.85) * 0.45 + windGust * 0.55;
        // Sıcak bahar poleni / ateş böcekleri (koyu temada zümrüt bahar bahçesini canlandırır)
        for (const ff of springFireflies) {
          ff.y += ff.speedY;
          ff.phase += 0.016;
          ff.pulse += ff.pulseSpeed;
          ff.x += Math.sin(ff.phase) * ff.drift + breeze * 0.22;
          if (ff.y < -14) { ff.y = height + 14; ff.x = Math.random() * width; }
          if (ff.x > width + 14) ff.x = -14;
          if (ff.x < -14) ff.x = width + 14;

          const glowWave = 0.45 + 0.55 * Math.sin(ff.pulse);
          const a = (light ? ff.alpha * 0.45 : Math.min(0.95, ff.alpha + 0.22)) * glowWave;
          const haloR = ff.r * (light ? 2.6 : 4.2);
          const grad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, haloR);
          grad.addColorStop(0, `rgba(${ff.tint}, ${(a * 0.85).toFixed(2)})`);
          grad.addColorStop(1, `rgba(${ff.tint}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, haloR, 0, Math.PI * 2);
          ctx.fill();

          if (!light) {
            ctx.beginPath();
            ctx.arc(ff.x, ff.y, ff.r * 0.72, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 254, 235, ${Math.min(1, a + 0.14).toFixed(2)})`;
            ctx.fill();
          }
        }
        for (const p of particles) {
          p.y += p.speedY;
          p.phase += 0.016;
          p.x += p.speedX + Math.sin(p.phase) * 0.55 + breeze * (p.layer + 1) * 0.3;
          p.rot += p.rotSpeed;
          p.flip += p.flipSpeed;
          if (p.kind === 'seed') {
            if (p.y < -18) { p.y = height + 18; p.x = Math.random() * width; }
          } else if (p.y > height + 18) {
            p.y = -18; p.x = Math.random() * width;
          }
          if (p.x > width + 18) p.x = -18;
          if (p.x < -18) p.x = width + 18;

          ctx.save();
          ctx.translate(p.x, p.y);
          if (p.kind === 'seed') {
            ctx.rotate(Math.sin(p.phase) * 0.25);
            drawDandelionSeed(p.size, p.alpha, light);
          } else {
            ctx.rotate(p.rot);
            if (p.kind === 'daisy') {
              drawDaisy(p.size, p.alpha, p.tint, light);
            } else {
              ctx.scale(1, Math.max(0.32, Math.abs(Math.cos(p.flip))));
              const leafTint = light ? '21, 128, 61' : p.tint;
              const a = light ? Math.min(0.76, p.alpha + 0.16) : p.alpha;
              ctx.fillStyle = `rgba(${leafTint}, ${a.toFixed(2)})`;
              drawSpringLeaf(p.size);
            }
          }
          ctx.restore();
        }
        for (const bee of bees) {
          bee.x += bee.vx;
          bee.bob += 0.045;
          bee.y += Math.sin(bee.bob) * bee.bobAmp;
          bee.wing += 0.55;
          if (bee.vx > 0 && bee.x > width + 24) { bee.x = -24; bee.y = 90 + Math.random() * (height * 0.55); }
          if (bee.vx < 0 && bee.x < -24) { bee.x = width + 24; bee.y = 90 + Math.random() * (height * 0.55); }
          ctx.save();
          ctx.translate(bee.x, bee.y);
          drawBee(bee.size, bee.vx >= 0 ? 1 : -1, bee.wing, bee.alpha, light);
          ctx.restore();
        }
        for (const bf of butterflies) {
          bf.x += bf.vx + breeze * 0.22;
          bf.bob += 0.032;
          bf.y += bf.vy + Math.sin(bf.bob) * 0.65;
          bf.flap += bf.flapSpeed;
          if (bf.vx > 0 && bf.x > width + 28) { bf.x = -28; bf.y = 80 + Math.random() * (height * 0.58); }
          if (bf.vx < 0 && bf.x < -28) { bf.x = width + 28; bf.y = 80 + Math.random() * (height * 0.58); }
          if (bf.y < 60) bf.vy = Math.abs(bf.vy) + 0.08;
          if (bf.y > height * 0.78) bf.vy = -Math.abs(bf.vy) - 0.08;
          ctx.save();
          ctx.translate(bf.x, bf.y);
          ctx.rotate((bf.vx >= 0 ? 0.22 : -0.22) + Math.sin(bf.bob) * 0.14);
          drawButterfly(bf.size, bf.flap, bf.primary, bf.accent, bf.alpha, light);
          ctx.restore();
        }
      } else if (activeTheme === 'sakura' || activeTheme === 'autumn') {
        const breeze = Math.sin(tick * 0.9) * 0.45 + windGust;
        for (const p of particles) {
          p.y += p.speedY + windGust * 0.14;
          p.phase += 0.018;
          p.x += p.speedX + Math.sin(p.phase) * 0.65 + breeze * (p.layer + 1) * 0.38;
          p.rot += p.rotSpeed + windGust * 0.018;
          p.flip += p.flipSpeed;
          if (p.y > height + 18) { p.y = -18; p.x = Math.random() * width; }
          if (p.x > width + 18) p.x = -18;
          if (p.x < -18) p.x = width + 18;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, Math.max(0.28, Math.abs(Math.cos(p.flip))));
          const tint = light
            ? (activeTheme === 'sakura' ? '219, 39, 119' : p.tint)
            : p.tint;
          const a = light ? Math.min(0.76, p.alpha + 0.14) : p.alpha;
          ctx.fillStyle = `rgba(${tint}, ${a.toFixed(2)})`;
          if (activeTheme === 'sakura') drawSakuraPetal(p.size);
          else drawAutumnLeaf(p.size, p.variant || 0, a, light);
          ctx.restore();
        }
      } else if (activeTheme === 'summer') {
        const isSunset = light && document.body.classList.contains('summer-sunset');
        const isMeteor = !light && document.body.classList.contains('summer-meteor');

        // 0) Koyu Mod + Yıldız Yağmuru: Üst gökyüzünde göz kırpan yıldızlar & kayan yıldızlar
        if (isMeteor) {
          for (const st of nightStars) {
            st.phase += st.speed;
            const tw = 0.45 + 0.55 * Math.sin(st.phase);
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(254, 249, 195, ${(st.alpha * tw).toFixed(2)})`;
            ctx.fill();
          }
          meteorCooldown--;
          if (meteorCooldown <= 0 && shootingStars.length < 3 && spawnShootingStar) {
            spawnShootingStar();
            meteorCooldown = 70 + Math.floor(Math.random() * 95);
          }
        }
        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const m = shootingStars[i];
          m.x += m.vx;
          m.y += m.vy;
          m.life -= m.decay;
          if (m.life <= 0 || m.x < -120 || m.y > height + 80) {
            shootingStars.splice(i, 1);
            continue;
          }
          const mag = Math.hypot(m.vx, m.vy) || 1;
          const tailX = m.x - (m.vx / mag) * m.len * m.life;
          const tailY = m.y - (m.vy / mag) * m.len * m.life;
          const trail = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
          trail.addColorStop(0, `rgba(255, 255, 255, ${(m.life * 0.95).toFixed(2)})`);
          trail.addColorStop(0.28, `rgba(254, 240, 138, ${(m.life * 0.65).toFixed(2)})`);
          trail.addColorStop(1, 'rgba(125, 211, 252, 0)');
          ctx.strokeStyle = trail;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(m.x, m.y, 1.9, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, m.life * 1.1).toFixed(2)})`;
          ctx.fill();
        }

        // 1) Deniz yüzeyinde yatay yakamoz parıltıları
        for (const g of yakamozGlints) {
          g.phase += g.speed;
          g.x += g.driftX;
          if (g.x > width + 40) g.x = -40;
          if (g.x < -40) g.x = width + 40;
          const shimmer = Math.max(0, Math.sin(g.phase));
          if (shimmer < 0.08) continue;
          const ga = g.alpha * shimmer * (light ? 1.15 : 0.92);
          const halfW = (g.w * (0.6 + shimmer * 0.55)) / 2;
          const glintRgb = isSunset
            ? '253, 186, 116'
            : (light ? '255, 255, 255' : '186, 230, 253');
          const grad = ctx.createLinearGradient(g.x - halfW, g.y, g.x + halfW, g.y);
          grad.addColorStop(0, `rgba(${glintRgb}, 0)`);
          grad.addColorStop(0.5, `rgba(${glintRgb}, ${Math.min(0.82, ga).toFixed(2)})`);
          grad.addColorStop(1, `rgba(${glintRgb}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = light ? 2.1 : 1.7;
          ctx.beginPath();
          ctx.moveTo(g.x - halfW, g.y);
          ctx.lineTo(g.x + halfW, g.y);
          ctx.stroke();
        }

        // 2) Tıklamayla açılan perspektif su dalgası halkaları
        for (let i = waterRipples.length - 1; i >= 0; i--) {
          const rp = waterRipples[i];
          rp.r += 1.65;
          rp.life = Math.max(0, 1 - rp.r / rp.maxR);
          if (rp.life <= 0) { waterRipples.splice(i, 1); continue; }
          const ringRgb = isSunset
            ? '253, 186, 116'
            : (light ? '255, 255, 255' : '125, 211, 252');
          ctx.save();
          ctx.strokeStyle = `rgba(${ringRgb}, ${(rp.life * 0.52).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.36, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (rp.r > 18) {
            ctx.strokeStyle = `rgba(${ringRgb}, ${(rp.life * 0.28).toFixed(2)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(rp.x, rp.y, rp.r * 0.64, rp.r * 0.23, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 3) Küçük sarı ışık noktaları
        for (const p of particles) {
          p.y += p.speedY;
          p.phase += 0.016;
          p.twinkle += p.twinkleSpeed;
          p.x += Math.sin(p.phase) * p.drift;
          if (p.y < -12) { p.y = height + 12; p.x = Math.random() * width; }
          if (p.x > width + 12) p.x = -12;
          if (p.x < -12) p.x = width + 12;

          const pulse = 0.55 + 0.45 * Math.sin(p.twinkle);
          const a = Math.min(0.96, (light ? p.alpha + 0.2 : p.alpha) * pulse);
          const haloRgb = isSunset ? '251, 146, 60' : (light ? '234, 179, 8' : p.tint);
          const haloR = p.r * (light ? 3.1 : 3.4);
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
          glow.addColorStop(0, `rgba(${haloRgb}, ${(a * 0.72).toFixed(2)})`);
          glow.addColorStop(1, `rgba(${haloRgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = light
            ? `rgba(245, 158, 11, ${Math.min(1, a + 0.18).toFixed(2)})`
            : `rgba(254, 249, 195, ${Math.min(1, a + 0.16).toFixed(2)})`;
          ctx.fill();
        }
      } else if (activeTheme === 'campus') {
        for (const p of particles) {
          p.y += p.speedY;
          p.phase += 0.02;
          p.rot += p.rotSpeed;
          p.x += Math.sin(p.phase) * p.drift;
          if (p.y < -14) { p.y = height + 14; p.x = Math.random() * width; }
          const a = light ? Math.min(0.76, p.alpha + 0.18) : p.alpha;
          const tint = (light && p.tint === '94, 234, 212') ? '15, 118, 110'
            : (light && p.tint === '250, 204, 21') ? '217, 119, 6'
              : p.tint;
          if (p.kind === 'diamond') {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = `rgba(${tint}, ${a.toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(0, -p.r * 1.15);
            ctx.lineTo(p.r * 0.75, 0);
            ctx.lineTo(0, p.r * 1.15);
            ctx.lineTo(-p.r * 0.75, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else if (p.kind === 'spark4') {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = `rgba(${tint}, ${a.toFixed(2)})`;
            ctx.beginPath();
            const rr = p.r * 1.1;
            const ir = p.r * 0.34;
            for (let k = 0; k < 8; k++) {
              const ang = (k * Math.PI) / 4;
              const rad = k % 2 === 0 ? rr : ir;
              const px = Math.cos(ang) * rad;
              const py = Math.sin(ang) * rad;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else {
            const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
            glow.addColorStop(0, `rgba(${tint}, ${a.toFixed(2)})`);
            glow.addColorStop(1, `rgba(${tint}, 0)`);
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        for (const p of particles) {
          p.y += p.speedY;
          p.phase += 0.02;
          p.x += Math.sin(p.phase) * p.drift;
          if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
          const a = light ? Math.min(0.72, p.alpha + 0.16) : p.alpha;
          const sparkTint = (light && activeTheme === 'tournament')
            ? (p.tint === '251, 191, 36' ? '202, 138, 4' : '24, 23, 21')
            : p.tint;
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
          glow.addColorStop(0, `rgba(${sparkTint}, ${a.toFixed(2)})`);
          glow.addColorStop(1, `rgba(${sparkTint}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const bat of bats) {
          bat.x += bat.vx;
          bat.bob += 0.03;
          bat.y += Math.sin(bat.bob) * 0.45;
          bat.flap += bat.flapSpeed;
          if (bat.vx > 0 && bat.x > width + 30) bat.x = -30;
          if (bat.vx < 0 && bat.x < -30) bat.x = width + 30;

          ctx.save();
          ctx.translate(bat.x, bat.y);
          const batColor = light ? '30, 10, 60' : '196, 181, 253';
          const batAlpha = light ? Math.min(0.8, bat.alpha + 0.36) : bat.alpha;
          ctx.fillStyle = `rgba(${batColor}, ${batAlpha.toFixed(2)})`;
          drawBat(bat.size, bat.flap);
          ctx.restore();
        }
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x += s.vx; s.y += s.vy; s.life -= s.decay;
        if (s.life <= 0) { sparkles.splice(i, 1); continue; }
        const a = (s.life * 0.78).toFixed(2);
        const sz = s.size * (0.6 + s.life * 0.4);
        const st = (light && (s.tint === '255, 255, 255' || s.tint === '255, 241, 248' || s.tint === '210, 240, 255'))
          ? '14, 116, 144'
          : s.tint;
        ctx.strokeStyle = `rgba(${st}, ${a})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(s.x - sz, s.y); ctx.lineTo(s.x + sz, s.y);
        ctx.moveTo(s.x, s.y - sz); ctx.lineTo(s.x, s.y + sz);
        ctx.stroke();
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx; b.y += b.vy;
        b.vx *= 0.97; b.vy = b.vy * 0.97 + 0.09;
        b.rot += b.rotSpeed;
        b.life -= b.decay;
        if (b.life <= 0) { bursts.splice(i, 1); continue; }
        const a = Math.min(1, b.life * 1.1).toFixed(2);
        const sz = b.size * (0.55 + b.life * 0.45);
        if (b.kind === 'star5') {
          ctx.fillStyle = `rgba(${b.tint}, ${a})`;
          drawFivePointStar(b.x, b.y, sz * 1.35, sz * 0.56, b.rot);
        } else if (b.kind === 'petal' || b.kind === 'autumnleaf' || b.kind === 'sleaf') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.fillStyle = `rgba(${b.tint}, ${a})`;
          if (b.kind === 'petal') drawSakuraPetal(sz * 1.5);
          else if (b.kind === 'sleaf') drawSpringLeaf(sz * 1.5);
          else drawAutumnLeaf(sz * 1.7, b.variant || 0, parseFloat(a), light);
          ctx.restore();
        } else if (b.kind === 'diamond') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.fillStyle = `rgba(${b.tint}, ${a})`;
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.25);
          ctx.lineTo(sz * 0.78, 0);
          ctx.lineTo(0, sz * 1.25);
          ctx.lineTo(-sz * 0.78, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (b.kind === 'orb') {
          ctx.beginPath();
          ctx.arc(b.x, b.y, sz * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${b.tint}, ${a})`;
          ctx.fill();
        } else {
          ctx.strokeStyle = `rgba(${b.tint}, ${a})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(b.x - sz, b.y); ctx.lineTo(b.x + sz, b.y);
          ctx.moveTo(b.x, b.y - sz); ctx.lineTo(b.x, b.y + sz);
          ctx.moveTo(b.x - sz * 0.65, b.y - sz * 0.65); ctx.lineTo(b.x + sz * 0.65, b.y + sz * 0.65);
          ctx.moveTo(b.x + sz * 0.65, b.y - sz * 0.65); ctx.lineTo(b.x - sz * 0.65, b.y + sz * 0.65);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(drawSeasonCanvas);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(rafId);
      else rafId = requestAnimationFrame(drawSeasonCanvas);
    });
    rafId = requestAnimationFrame(drawSeasonCanvas);
  }

  // E) Tıklama Kutlama Sürprizi (Easter Egg)
  if (['winter', 'sakura', 'spring', 'summer', 'campus', 'autumn', 'halloween'].includes(activeTheme) || isNational) {
    const wishSets = {
      winter: [
        `ESOGÜ E-Spor'dan Mutlu Yıllar ${targetYear}! ❄`,
        'Yeni yılda bol zafer ve iyi oyunlar! 🎮',
        `${targetYear}'de kampüste buluşmak üzere! ⚡`
      ],
      oct29: ['29 Ekim Cumhuriyet Bayramımız Kutlu Olsun! 🇹🇷', 'Yaşasın Cumhuriyet! — ESOGÜ E-Spor 🇹🇷'],
      may19: ['19 Mayıs Atatürk\'ü Anma, Gençlik ve Spor Bayramımız Kutlu Olsun! 🇹🇷'],
      apr23: ['23 Nisan Ulusal Egemenlik ve Çocuk Bayramımız Kutlu Olsun! 🇹🇷'],
      aug30: ['30 Ağustos Zafer Bayramımız Kutlu Olsun! 🇹🇷'],
      sakura: ['Bahar kampüse geldi! İyi oyunlar! 🌸', 'Yeni sezonda bol zaferler! 🌸'],
      spring: ['Eskişehir\'e bahar geldi! İyi oyunlar! 🌿', 'Kampüste bahar havası! Bol zaferler! 🌼'],
      summer: ['ESOGÜ E-Spor\'dan iyi tatiller ve bol zaferli bir yaz! ☀️', 'Yaz sezonunda da lobideyiz! İyi oyunlar! 🏖️'],
      campus: ['Hoş geldin ESOGÜ\'lü! Yeni dönemde başarılar! 🎓', 'Meşelik\'te turnuva ve topluluk zamanı! ⚡', 'ESOGÜ E-Spor ailesi seni bekliyor! 🎮'],
      autumn: ['Eskişehir\'e sonbahar geldi! İyi oyunlar! 🍁', 'Güz döneminde kampüste buluşalım! 🍁'],
      halloween: ['Mutlu Cadılar Bayramı! 🎃', 'Karanlıkta bile iyi oyunlar! 👻']
    };
    const wishes = wishSets[activeTheme] || wishSets.winter;
    let wishIdx = 0;
    const heroWrap = document.querySelector('.hero-logo-wrap');
    const activeEmblem = document.querySelector(
      activeTheme === 'winter' ? '.santa-hat'
        : isNational ? '.hero-emblem-tr'
          : activeTheme === 'sakura' ? '.hero-emblem-sakura'
            : activeTheme === 'spring' ? '.hero-emblem-spring'
              : activeTheme === 'summer' ? '.hero-emblem-summer'
                : activeTheme === 'campus' ? '.hero-emblem-campus'
                  : activeTheme === 'autumn' ? '.hero-emblem-autumn'
                    : '.hero-emblem-halloween'
    );

    const triggerSurprise = e => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX || (rect.left + rect.width / 2);
      const y = e.clientY || (rect.top + rect.height / 2);
      if (activeTheme === 'sakura' || activeTheme === 'autumn' || activeTheme === 'spring') {
        windGust = 7.2;
      }
      if (spawnThemeBurst) spawnThemeBurst(x, y);
      if (activeEmblem) {
        activeEmblem.classList.remove('bounce');
        void activeEmblem.offsetWidth;
        activeEmblem.classList.add('bounce');
      }
      showThemeToast(wishes[wishIdx % wishes.length]);
      wishIdx++;
    };

    const bindSurpriseAction = (node, label) => {
      if (!node) return;
      node.setAttribute('role', 'button');
      node.setAttribute('tabindex', '0');
      if (label && !node.getAttribute('aria-label')) node.setAttribute('aria-label', label);
      node.addEventListener('click', triggerSurprise);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerSurprise(e);
        }
      });
    };

    if (heroWrap) heroWrap.addEventListener('click', triggerSurprise);
    if (badgeEl && !badgeEl.hidden) bindSurpriseAction(badgeEl, badgeEl.title || 'Tema sürprizini başlat');
    if (countdownEl && activeTheme === 'winter') bindSurpriseAction(countdownEl, countdownEl.title || 'Yılbaşı sürprizini başlat');

    const footerBeachBall = document.getElementById('footer-beach-ball');
    if (footerBeachBall && activeTheme === 'summer') {
      footerBeachBall.addEventListener('click', e => {
        const rect = footerBeachBall.getBoundingClientRect();
        const x = e.clientX || (rect.left + rect.width * 0.65);
        const y = e.clientY || (rect.top + rect.height * 0.5);
        footerBeachBall.classList.remove('is-bouncing');
        void footerBeachBall.offsetWidth;
        footerBeachBall.classList.add('is-bouncing');
        if (spawnThemeBurst) spawnThemeBurst(x, y);
        showThemeToast(wishes[wishIdx % wishes.length]);
        wishIdx++;
      });
    }
  }

  // F) Kutusuz, Her Temaya Özgü Yerleşimli İnteraktif Özellikler (Ana Sayfa)
  const widgetEl = document.getElementById('season-widget');
  const stageToolEl = document.getElementById('hero-stage-tool');

  const launchFireworks = () => {
    if (!spawnThemeBurst) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnThemeBurst(w * 0.28, h * 0.32);
    setTimeout(() => spawnThemeBurst(w * 0.72, h * 0.28), 240);
    setTimeout(() => spawnThemeBurst(w * 0.5, h * 0.22), 500);
  };

  if (widgetEl && isNational) {
    const quotes = {
      oct29: '“Benim naçiz vücudum elbet bir gün toprak olacaktır, ancak Türkiye Cumhuriyeti ilelebet payidar kalacaktır.”',
      may19: '“Bütün ümidim gençliktedir.”',
      apr23: '“Egemenlik kayıtsız şartsız milletindir.”',
      aug30: '“Zafer, ‘Zafer benimdir’ diyebilenindir.”'
    };
    widgetEl.classList.add('sw-monumental');
    widgetEl.innerHTML = `
      <p class="sw-quote">${quotes[activeTheme] || quotes.oct29}</p>
      <div class="sw-meta-row">
        <span class="sw-author">— Gazi Mustafa Kemal Atatürk</span>
        <button type="button" class="sw-btn" id="sw-firework-btn">🎆 Kutla</button>
      </div>`;
    widgetEl.hidden = false;
    const fwBtn = document.getElementById('sw-firework-btn');
    if (fwBtn) {
      fwBtn.addEventListener('click', () => {
        launchFireworks();
        showThemeToast('Bayramımız kutlu olsun! 🇹🇷');
      });
    }
  } else if (widgetEl && activeTheme === 'nov10') {
    widgetEl.classList.add('sw-monumental');
    widgetEl.innerHTML = `
      <p class="sw-quote">“Beni görmek demek mutlaka yüzümü görmek değildir. Benim fikirlerimi, benim duygularımı anlıyorsanız ve hissediyorsanız bu kafidir.”</p>
      <div class="sw-meta-row">
        <span class="sw-author">1881 – 193∞ • Saygı, sevgi ve özlemle anıyoruz.</span>
        <span class="nov10-clock">09:05</span>
      </div>`;
    widgetEl.hidden = false;
  } else if (widgetEl && activeTheme === 'campus') {
    const passParams = new URLSearchParams();
    if (carryTheme) passParams.set('theme', urlThemeParam);
    if (carryMode) passParams.set('mode', urlModeParam);
    const passHref = '/pass' + (passParams.toString() ? `?${passParams.toString()}` : '');
    const stepsData = [
      { num: '01', name: 'Üye Kaydı', desc: 'Kulübe resmi olarak katıl', href: '/kayit', external: true },
      { num: '02', name: 'WhatsApp Topluluğu', desc: 'Anlık duyuruları kaçırma', href: '/whatsapp', external: true },
      { num: '03', name: 'Sesli İletişim Kanalı', desc: 'Takım arkadaşı ve lobiler', href: '/sesli-kanal', external: true },
      { num: '04', name: 'Dijital Player Pass', desc: 'Üye kartını hemen oluştur', href: passHref, external: false }
    ];

    widgetEl.classList.add('sw-campus');
    widgetEl.innerHTML = `
      <div class="campus-guide-head">
        <span class="campus-guide-title">🎓 YENİ DÖNEM HIZLI BAŞLANGIÇ</span>
        <span class="campus-guide-sub">ESOGÜ E-Spor</span>
      </div>
      <div class="campus-grid">
        ${stepsData.map(s => `
          <a class="campus-step-card" href="${s.href}"${s.external ? ' target="_blank" rel="noopener"' : ''}>
            <span class="campus-step-num" aria-hidden="true">${s.num}</span>
            <span class="campus-step-body">
              <span class="campus-step-name"><span>${s.name}</span><span class="campus-step-arrow" aria-hidden="true">↗</span></span>
              <span class="campus-step-desc">${s.desc}</span>
            </span>
          </a>
        `).join('')}
      </div>`;
    widgetEl.hidden = false;
  }

  // Göz Hizasında Etkileşimli Araçlar (Hero Logosu Altında — Anında Fark Edilir)
  if (stageToolEl && activeTheme === 'finals') {
    let isBreak = false;
    let secsLeft = 25 * 60;
    let pomoTimer = null;
    const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    stageToolEl.innerHTML = `
      <span class="dock-label" id="pomo-mode-lbl">⏱ ODAK</span>
      <span class="dock-time" id="pomo-time">25:00</span>
      <button type="button" class="dock-btn" id="pomo-toggle">▶ Başlat</button>
      <button type="button" class="dock-btn" id="pomo-switch">5 dk Mola</button>
      <button type="button" class="dock-btn" id="pomo-reset" aria-label="Sıfırla">↺</button>`;
    stageToolEl.hidden = false;

    const timeEl = document.getElementById('pomo-time');
    const modeLbl = document.getElementById('pomo-mode-lbl');
    const toggleBtn = document.getElementById('pomo-toggle');
    const switchBtn = document.getElementById('pomo-switch');
    const resetBtn = document.getElementById('pomo-reset');

    const syncPomoFloat = () => {
      stageToolEl.classList.toggle('is-floating', Boolean(pomoTimer) && window.scrollY > 360);
    };
    window.addEventListener('scroll', syncPomoFloat, { passive: true });

    const renderPomo = () => {
      if (timeEl) timeEl.textContent = fmt(secsLeft);
      if (modeLbl) modeLbl.textContent = isBreak ? '☕ MOLA' : '⏱ ODAK';
      if (switchBtn) switchBtn.textContent = isBreak ? '25 dk Ders' : '5 dk Mola';
      if (toggleBtn) {
        toggleBtn.textContent = pomoTimer ? '⏸ Duraklat' : '▶ Başlat';
        toggleBtn.classList.toggle('is-active', Boolean(pomoTimer));
      }
      syncPomoFloat();
    };
    const stopPomo = () => {
      if (pomoTimer) { clearInterval(pomoTimer); pomoTimer = null; }
      renderPomo();
    };
    toggleBtn.addEventListener('click', () => {
      if (pomoTimer) { stopPomo(); return; }
      pomoTimer = setInterval(() => {
        secsLeft--;
        if (secsLeft <= 0) {
          stopPomo();
          isBreak = !isBreak;
          secsLeft = isBreak ? 5 * 60 : 25 * 60;
          renderPomo();
          showThemeToast(isBreak ? 'Süre doldu! 5 dakikalık molayı hak ettin ☕' : 'Mola bitti! Yeni odak turuna hazırsın 💪');
          return;
        }
        renderPomo();
      }, 1000);
      renderPomo();
    });
    switchBtn.addEventListener('click', () => {
      stopPomo();
      isBreak = !isBreak;
      secsLeft = isBreak ? 5 * 60 : 25 * 60;
      renderPomo();
    });
    resetBtn.addEventListener('click', () => {
      stopPomo();
      secsLeft = isBreak ? 5 * 60 : 25 * 60;
      renderPomo();
    });
  } else if (stageToolEl && activeTheme === 'halloween') {
    const overlay = document.getElementById('flashlight-overlay');
    const canFlashlight = window.matchMedia('(hover: hover) and (pointer: fine)').matches && overlay;
    stageToolEl.innerHTML = canFlashlight
      ? '<button type="button" class="dock-btn" id="sw-flash-btn">🔦 Fener Modunu Aç</button>'
      : '<button type="button" class="dock-btn" id="sw-spook-btn">🎃 Cadılar Bayramı Sürprizi</button>';
    stageToolEl.hidden = false;

    if (canFlashlight) {
      let flashOn = false;
      const flashBtn = document.getElementById('sw-flash-btn');
      const stageToolParent = stageToolEl.parentNode;
      const moveFlash = e => {
        overlay.style.setProperty('--fx', `${e.clientX}px`);
        overlay.style.setProperty('--fy', `${e.clientY}px`);
      };
      const setFlash = on => {
        flashOn = on;
        overlay.hidden = !on;
        if (on) {
          document.body.appendChild(stageToolEl);
        } else if (stageToolParent && stageToolEl.parentNode !== stageToolParent) {
          stageToolParent.appendChild(stageToolEl);
        }
        stageToolEl.classList.toggle('is-floating', on);
        flashBtn.classList.toggle('is-active', on);
        flashBtn.textContent = on ? '💡 Işıkları Yak (ESC)' : '🔦 Fener Modunu Aç';
        if (on) window.addEventListener('mousemove', moveFlash, { passive: true });
        else window.removeEventListener('mousemove', moveFlash);
      };
      flashBtn.addEventListener('click', e => {
        overlay.style.setProperty('--fx', `${e.clientX}px`);
        overlay.style.setProperty('--fy', `${e.clientY}px`);
        setFlash(!flashOn);
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && flashOn) setFlash(false);
      });
    } else {
      const spBtn = document.getElementById('sw-spook-btn');
      if (spBtn) spBtn.addEventListener('click', () => {
        const r = spBtn.getBoundingClientRect();
        if (spawnThemeBurst) spawnThemeBurst(r.left + r.width / 2, r.top);
        showThemeToast('Mutlu Cadılar Bayramı! 👻');
      });
    }
  } else if (activeTheme === 'spring') {
    const meadowWrap = document.getElementById('footer-meadow');
    const meadow = document.getElementById('meadow-flowers');
    const plantBtn = document.getElementById('meadow-plant-btn');
    const bloomIcons = ['🌼', '🌷', '🌻', '🍀', '🌺', '🪻'];
    let bloomCount = 10;
    const addBloom = (leftPct, iconChar) => {
      if (!meadow) return;
      const sp = document.createElement('span');
      sp.className = 'meadow-bloom';
      sp.textContent = iconChar || bloomIcons[Math.floor(Math.random() * bloomIcons.length)];
      sp.style.left = `${Math.max(2, Math.min(97, leftPct))}%`;
      sp.style.bottom = `${10 + Math.floor(Math.random() * 24)}px`;
      sp.style.setProperty('--bloom-sz', `${15 + Math.floor(Math.random() * 7)}px`);
      sp.style.setProperty('--sway-dur', `${(3.4 + Math.random() * 2.2).toFixed(2)}s`);
      sp.style.setProperty('--sway-delay', `${(Math.random() * 1.5).toFixed(2)}s`);
      meadow.appendChild(sp);
    };
    [5, 14, 24, 35, 46, 56, 66, 76, 85, 93].forEach((pos, idx) => addBloom(pos, bloomIcons[idx % bloomIcons.length]));

    const updateBloomCount = () => {
      const cntEl = document.getElementById('sw-bloom-cnt');
      if (cntEl) cntEl.textContent = String(bloomCount);
    };

    if (meadowWrap) {
      meadowWrap.addEventListener('click', e => {
        const rect = meadowWrap.getBoundingClientRect();
        const pct = ((e.clientX - rect.left) / rect.width) * 100;
        bloomCount++;
        addBloom(pct);
        updateBloomCount();
        if (spawnThemeBurst) spawnThemeBurst(e.clientX, e.clientY);
      });
    }

    if (plantBtn) {
      plantBtn.addEventListener('click', e => {
        e.stopPropagation();
        bloomCount++;
        addBloom(4 + Math.random() * 92);
        updateBloomCount();
        if (spawnThemeBurst) spawnThemeBurst(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight - 60);
      });
    }
  } else if (stageToolEl && activeTheme === 'summer') {
    // Yaz Temasına Özgü Ayırt Edici Araç:
    // Açık Modda: Öğle Güneşi ↔ Gün Batımı | Koyu Modda: Yaz Gecesi ↔ Yıldız Yağmuru
    stageToolEl.innerHTML = `
      <button type="button" class="dock-btn is-noon-active" id="summer-primary-btn" aria-pressed="true"></button>
      <button type="button" class="dock-btn" id="summer-alt-btn" aria-pressed="false"></button>`;
    stageToolEl.hidden = false;

    const primaryBtn = document.getElementById('summer-primary-btn');
    const altBtn = document.getElementById('summer-alt-btn');
    let isAltActive = false;

    const syncSummerDock = () => {
      const light = isLightMode();
      primaryBtn.textContent = light ? '☀️ Öğle Güneşi' : '🌙 Yaz Gecesi';
      altBtn.textContent = light ? '🌅 Gün Batımı' : '🌠 Yıldız Yağmuru';

      document.body.classList.toggle('summer-sunset', light && isAltActive);
      document.body.classList.toggle('summer-meteor', !light && isAltActive);

      primaryBtn.classList.toggle('is-noon-active', !isAltActive);
      primaryBtn.setAttribute('aria-pressed', String(!isAltActive));

      altBtn.classList.toggle('is-sunset-active', light && isAltActive);
      altBtn.classList.toggle('is-meteor-active', !light && isAltActive);
      altBtn.setAttribute('aria-pressed', String(isAltActive));
    };

    syncSummerDock();
    window.addEventListener('esogu:colormodechange', () => {
      isAltActive = false;
      syncSummerDock();
    });

    const setAltMode = nextAlt => {
      if (isAltActive === nextAlt) return;
      isAltActive = nextAlt;
      syncSummerDock();
      const light = isLightMode();
      if (!light && isAltActive && typeof spawnShootingStar === 'function') {
        spawnShootingStar();
        setTimeout(() => { if (isAltActive && !isLightMode()) spawnShootingStar(); }, 480);
      }
      if (light) {
        showThemeToast(isAltActive ? 'Ege sahilinde gün batımı başladı 🌅' : 'Güneş yeniden tepede ☀️');
      } else {
        showThemeToast(isAltActive ? 'Perseid yıldız yağmuru başladı 🌠' : 'Sakin yaz gecesi ve ay ışığı 🌙');
      }
    };

    primaryBtn.addEventListener('click', () => setAltMode(false));
    altBtn.addEventListener('click', () => setAltMode(true));
  }
})();

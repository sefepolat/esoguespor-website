(function () {
  'use strict';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  function icon(name) {
    const s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('class', 'icon');
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(SVG_NS, 'use');
    u.setAttribute('href', '#i-' + name);
    s.appendChild(u);
    return s;
  }

  // Mobil menü
  const navHeader = document.querySelector('.nav');
  const menuBtn = document.querySelector('.menu-btn');
  const navEl = document.querySelector('.nav nav');
  function closeMenu(restoreFocus = false) {
    if (!navEl.classList.contains('open')) return;
    navEl.classList.remove('open');
    document.body.classList.remove('menu-open');
    document.documentElement.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Menüyü aç');
    if (restoreFocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', () => {
    const open = navEl.classList.toggle('open');
    document.body.classList.toggle('menu-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && navEl.classList.contains('open')) closeMenu(false);
  });
  navEl.addEventListener('click', () => closeMenu(false));
  document.addEventListener('click', e => {
    if (navEl.classList.contains('open') && navHeader && !navHeader.contains(e.target)) {
      closeMenu(false);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navEl.classList.contains('open')) closeMenu(true);
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Duyurular (Yayın Kalitesinde Sabit Yükseklikli 16:9 Vitrin)
  const slider = document.querySelector('.slider');
  const track = slider.querySelector('.slides');
  const dotsEl = slider.querySelector('.dots');
  const controlsEl = slider.querySelector('.slider-controls');
  const counterEl = document.getElementById('slider-counter');
  const liveEl = document.getElementById('slider-live');
  const pauseBtn = document.getElementById('slider-pause');
  function parseAnnouncementBound(raw, isEnd) {
    const str = String(raw || '').trim();
    if (!str) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (m) {
      return isEnd
        ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999).getTime()
        : new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0).getTime();
    }
    const t = new Date(str).getTime();
    return Number.isNaN(t) ? null : t;
  }

  function isAnnouncementActive(a, nowMs) {
    if (!a) return false;
    const startMs = parseAnnouncementBound(a.startDate, false);
    if (startMs !== null && nowMs < startMs) return false;
    const endMs = parseAnnouncementBound(a.endDate, true);
    if (endMs !== null && nowMs > endMs) return false;
    return true;
  }

  const nowAnnMs = Date.now();
  const announcements = (typeof ANNOUNCEMENTS !== 'undefined' && Array.isArray(ANNOUNCEMENTS) ? ANNOUNCEMENTS : [])
    .filter(a => isAnnouncementActive(a, nowAnnMs));

  announcements.forEach((a, i) => {
    const hasLink = Boolean(a.link);
    const hasImg = Boolean(a.image);
    const slideTitle = a.title || 'Duyuru';
    const slide = el('div', {
      class: 'slide' + (hasLink ? ' clickable' : '') + (hasImg ? '' : ' slide--no-media'),
      role: 'group',
      'aria-roledescription': 'slide',
      'aria-label': `${i + 1} / ${announcements.length}`
    });

    if (hasImg) {
      const imgAttrs = { class: 'slide-img', src: a.image, alt: a.alt || slideTitle };
      if (a.width) imgAttrs.width = a.width;
      if (a.height) imgAttrs.height = a.height;
      const img = el('img', imgAttrs);
      if (i > 0) img.loading = 'lazy';
      img.addEventListener('error', () => {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = '1';
        img.src = 'img/duyurular/genelduyuru.webp';
      });
      slide.appendChild(el('div', { class: 'slide-media' }, [img]));
    }
    const ctaText = a.linkText || 'Detaylar';
    slide.appendChild(el('div', { class: 'slide-text' }, [
      a.tag ? el('span', { class: 'tag', text: a.tag }) : null,
      el('h3', { text: slideTitle, title: slideTitle }),
      a.text ? el('p', { text: a.text, title: a.text }) : null,
      hasLink ? el('a', {
        class: 'btn-3d primary slide-cta',
        href: a.link,
        target: '_blank',
        rel: 'noopener',
        'aria-label': `${slideTitle} — ${ctaText}`
      }, [
        el('span', { class: 'btn-top' }, [
          document.createTextNode(ctaText),
          icon('arrow')
        ])
      ]) : null
    ]));
    track.appendChild(slide);
  });

  const count = announcements.length;
  if (count === 0) {
    document.getElementById('duyurular').hidden = true;
    const navAnnouncements = document.querySelector('#menu a[href="#duyurular"]');
    if (navAnnouncements) navAnnouncements.hidden = true;
  } else {
    let index = 0, timer;
    let isHoverPaused = false;
    let isFocusPaused = false;
    let isHiddenPaused = false;
    let isTouchPaused = false;
    let isUserPaused = reducedMotion;

    const dots = announcements.map((_, i) => {
      const b = el('button', { type: 'button', 'aria-label': `Duyuru ${i + 1}` }, [
        el('span', { class: 'dot-track', 'aria-hidden': 'true' })
      ]);
      b.addEventListener('click', () => { go(i, true, 'click'); restart(false); });
      dotsEl.appendChild(b);
      return b;
    });

    const isPausedNow = () =>
      isUserPaused || isHoverPaused || isFocusPaused || isHiddenPaused || isTouchPaused;

    const triggerDotFill = () => {
      dots.forEach(d => d.classList.remove('is-filling'));
      if (count > 1 && !reducedMotion && !isUserPaused) {
        const activeDot = dots[index];
        if (activeDot) {
          void activeDot.offsetWidth;
          activeDot.classList.add('is-filling');
        }
      }
    };

    const syncPauseBtn = () => {
      if (!pauseBtn) return;
      if (reducedMotion) {
        pauseBtn.hidden = true;
        return;
      }
      pauseBtn.classList.toggle('is-paused', isUserPaused);
      pauseBtn.setAttribute('aria-pressed', String(isUserPaused));
    };

    const go = (i, manual = false, source = 'auto') => {
      index = (i + count) % count;
      track.classList.toggle('is-keyboard', source === 'keyboard');
      track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
      dots.forEach((d, n) => {
        const isCurrent = n === index;
        d.classList.toggle('active', isCurrent);
        if (isCurrent) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      Array.from(track.children).forEach((s, n) => s.toggleAttribute('inert', n !== index));
      if (counterEl) counterEl.textContent = `${index + 1} / ${count}`;
      if (manual && liveEl && announcements[index]) {
        liveEl.textContent = `Duyuru ${index + 1} / ${count}: ${announcements[index].title || 'Duyuru'}`;
      }
      triggerDotFill();
    };

    const restart = (retriggerFill = false) => {
      clearInterval(timer);
      timer = null;
      if (count > 1 && !isPausedNow() && !reducedMotion) {
        if (retriggerFill) triggerDotFill();
        timer = setInterval(() => go(index + 1, false, 'auto'), 6000);
      }
    };

    const syncPauseState = (retriggerOnResume = true) => {
      const paused = isPausedNow();
      slider.classList.toggle('is-paused', paused);
      if (paused) {
        clearInterval(timer);
        timer = null;
      } else {
        restart(retriggerOnResume);
      }
    };

    if (count < 2 && controlsEl) controlsEl.hidden = true;

    if (pauseBtn) {
      syncPauseBtn();
      pauseBtn.addEventListener('click', () => {
        isUserPaused = !isUserPaused;
        syncPauseBtn();
        if (isUserPaused) {
          clearInterval(timer);
          timer = null;
          slider.classList.add('is-paused');
          dots.forEach(d => d.classList.remove('is-filling'));
        } else {
          // Kullanıcı açıkça oynat'a bastığında buton odağının slaytı kilitlemesini önle
          isFocusPaused = false;
          syncPauseState(true);
        }
      });
    }

    slider.querySelector('.prev').addEventListener('click', () => { go(index - 1, true, 'click'); restart(false); });
    slider.querySelector('.next').addEventListener('click', () => { go(index + 1, true, 'click'); restart(false); });
    slider.setAttribute('tabindex', '0');
    slider.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1, true, 'keyboard'); restart(false); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1, true, 'keyboard'); restart(false); }
    });
    slider.addEventListener('mouseenter', () => { isHoverPaused = true; syncPauseState(false); });
    slider.addEventListener('mouseleave', () => { isHoverPaused = false; syncPauseState(true); });
    slider.addEventListener('focusin', () => { isFocusPaused = true; syncPauseState(false); });
    slider.addEventListener('focusout', e => {
      if (!slider.contains(e.relatedTarget)) {
        isFocusPaused = false;
        syncPauseState(true);
      }
    });
    document.addEventListener('visibilitychange', () => {
      isHiddenPaused = document.hidden;
      syncPauseState(!document.hidden);
    });

    // 1:1 Dokunmatik Sürükleme (Kenar Koruması, Net Eksen Kilidi, Uç Sürtünmesi, Hız Bazlı Geçiş)
    const viewportEl = slider.querySelector('.slider-viewport') || slider;
    let startX = null;
    let startY = null;
    let startTime = 0;
    let lastDx = 0;
    let dragAxis = null;
    let suppressClickUntil = 0;

    viewportEl.addEventListener('click', e => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    viewportEl.addEventListener('touchstart', e => {
      if (count < 2 || e.touches.length !== 1) return;
      const touchX = e.touches[0].clientX;
      if (touchX < 20 || touchX > window.innerWidth - 20) return;
      startX = touchX;
      startY = e.touches[0].clientY;
      startTime = performance.now();
      lastDx = 0;
      dragAxis = null;
      isTouchPaused = true;
      syncPauseState(false);
    }, { passive: true });

    viewportEl.addEventListener('touchmove', e => {
      if (startX === null || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (dragAxis === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          dragAxis = 'x';
          track.classList.remove('is-keyboard');
          track.classList.add('is-dragging');
        } else if (Math.abs(dy) >= 10) {
          dragAxis = 'y';
          return;
        } else {
          return;
        }
      }
      if (dragAxis !== 'x') return;

      e.preventDefault();
      lastDx = dx;
      const atEdge = (index === 0 && dx > 0) || (index === count - 1 && dx < 0);
      const effectiveDx = atEdge ? dx * 0.28 : dx;
      track.style.transform = `translate3d(calc(-${index * 100}% + ${effectiveDx.toFixed(1)}px), 0, 0)`;
    }, { passive: false });

    const finishDrag = (cancelled) => {
      if (startX === null) return;
      const wasHorizontal = dragAxis === 'x';
      const dx = lastDx;
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = Math.abs(dx) / elapsed;
      let didNavigate = false;

      track.classList.remove('is-dragging');
      startX = null;
      startY = null;
      dragAxis = null;
      lastDx = 0;

      if (wasHorizontal) {
        if (Math.abs(dx) > 10) suppressClickUntil = performance.now() + 140;
        const shouldAdvance = !cancelled && (Math.abs(dx) > 48 || velocity > 0.3);
        if (shouldAdvance && dx < 0 && index < count - 1) {
          go(index + 1, true, 'touch');
          didNavigate = true;
        } else if (shouldAdvance && dx > 0 && index > 0) {
          go(index - 1, true, 'touch');
          didNavigate = true;
        } else {
          track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
        }
      }
      isTouchPaused = false;
      syncPauseState(!didNavigate);
    };

    viewportEl.addEventListener('touchend', () => finishDrag(false));
    viewportEl.addEventListener('touchcancel', () => finishDrag(true));
    go(0, false, 'auto');
    restart(false);
  }

  // ==========================================================================
  // Turnuva & Etkinlik Takvimi + Hero Sıradaki Etkinlik Kartı
  // ==========================================================================
  function parseEventDate(raw) {
    const str = String(raw || '').trim();
    if (!str) return null;
    const hasTime = str.includes('T');
    let d;
    if (!hasTime) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
      d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999) : new Date(str);
    } else {
      d = new Date(str);
    }
    if (Number.isNaN(d.getTime())) return null;
    return { date: d, hasTime };
  }

  const events = (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS) ? EVENTS : [])
    .filter(ev => ev && !Number.isNaN(new Date(ev.date).getTime()) && parseEventDate(ev.date) !== null)
    .sort((a, b) => parseEventDate(a.date).date - parseEventDate(b.date).date);

  const calEl = document.getElementById('etkinlikler');
  if (calEl) {
    const navEvents = document.getElementById('nav-events');
    const heroNextEl = document.getElementById('hero-next-event');
    const monthTitle = document.getElementById('cal-month-title');
    const daysContainer = document.getElementById('cal-days');
    const monthEmptyEl = document.getElementById('cal-month-empty');
    const legendEl = document.getElementById('cal-legend');
    const prevBtn = document.getElementById('cal-prev');
    const nextBtn = document.getElementById('cal-next');
    const filterLabel = document.getElementById('cal-filter-label');
    const resetFilterBtn = document.getElementById('cal-reset-filter');
    const eventsList = document.getElementById('calendar-events-list');

    const GAME_LABELS = { lol: 'LoL', val: 'VALORANT', tft: 'TFT', gen: 'Genel' };
    let selectedDateKey = null;
    let selectedGameCode = null;

    const fmtMonthLong = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
    const fmtMonthShort = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
    const fmtDayFull = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const fmtTime = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

    function toKey(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function formatYearReturnLabel(d) {
      const raw = fmtMonthLong.format(d);
      const cap = raw.charAt(0).toUpperCase() + raw.slice(1);
      const lastDigit = d.getFullYear() % 10;
      const suffix = lastDigit === 6 ? "'ya"
        : (lastDigit === 2 || lastDigit === 7 ? "'ye"
          : (lastDigit === 1 || lastDigit === 3 || lastDigit === 4 || lastDigit === 5 || lastDigit === 8 ? "'e" : "'a"));
      return `${cap}${suffix} dön`;
    }

    function getCountdownMeta(d, hasTime) {
      const now = new Date();
      const diffMs = d.getTime() - now.getTime();
      if (Number.isNaN(diffMs)) return null;

      const startDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dayDiff = Math.round((startDay - todayDay) / 86400000);

      if (!hasTime) {
        if (dayDiff < 0) return { cls: 'cd-past', text: 'Tamamlandı', isPast: true };
        if (dayDiff === 0) return { cls: 'cd-soon', text: 'Bugün', isPast: false };
        if (dayDiff === 1) return { cls: 'cd-soon', text: 'Yarın', isPast: false };
        return { cls: 'cd-upcoming', text: `${dayDiff} gün kaldı`, isPast: false };
      }

      if (diffMs < -3 * 3600000) return { cls: 'cd-past', text: 'Tamamlandı', isPast: true };
      if (diffMs <= 0) return { cls: 'cd-live', text: 'Canlı', isPast: false };

      if (dayDiff === 0) {
        const hrs = Math.floor(diffMs / 3600000);
        const mins = Math.max(1, Math.ceil((diffMs % 3600000) / 60000));
        return {
          cls: 'cd-soon',
          text: hrs >= 1 ? `Bugün, ${hrs} sa kaldı` : `Bugün, ${mins} dk kaldı`,
          isPast: false
        };
      }
      if (dayDiff === 1) {
        return {
          cls: 'cd-soon',
          text: `Yarın, ${fmtTime.format(d)}`,
          isPast: false
        };
      }
      return { cls: 'cd-upcoming', text: `${dayDiff} gün kaldı`, isPast: false };
    }

    const upcoming = events.find(ev => {
      const parsed = parseEventDate(ev.date);
      const meta = parsed ? getCountdownMeta(parsed.date, parsed.hasTime) : null;
      return meta && !meta.isPast;
    });
    const firstEvent = upcoming || events[0] || null;
    const firstDate = firstEvent ? parseEventDate(firstEvent.date).date : new Date();
    let viewYear = firstDate.getFullYear();
    let viewMonth = firstDate.getMonth();

    // Hero içinde yumuşak, tema uyumlu "Sıradaki Etkinlik" kartını doldur
    if (heroNextEl && upcoming) {
      const parsedUp = parseEventDate(upcoming.date);
      const ud = parsedUp.date;
      const hasTime = parsedUp.hasTime;
      const meta = getCountdownMeta(ud, hasTime);
      const kickerText = meta ? `Sıradaki etkinlik (${meta.text})` : 'Sıradaki etkinlik';
      const subParts = [
        hasTime ? fmtTime.format(ud) : null,
        upcoming.place || null
      ].filter(Boolean);
      const placeSummary = subParts.join(' — ');

      heroNextEl.innerHTML = '';
      heroNextEl.appendChild(el('span', { class: 'hne-date' }, [
        el('b', { text: String(ud.getDate()) }),
        el('span', { text: fmtMonthShort.format(ud) })
      ]));
      heroNextEl.appendChild(el('span', { class: 'hne-body' }, [
        el('span', { class: 'hne-kicker' }, [
          el('span', { class: 'hne-dot', 'aria-hidden': 'true' }),
          document.createTextNode(kickerText)
        ]),
        el('span', { class: 'hne-title', text: upcoming.title, title: upcoming.title }),
        placeSummary ? el('span', { class: 'hne-place', text: placeSummary, title: placeSummary }) : null
      ]));
      const arrowIcon = icon('arrow');
      arrowIcon.classList.add('hne-arrow');
      heroNextEl.appendChild(arrowIcon);
      heroNextEl.hidden = false;
    }

    // Etkinlikleri tarihlere göre haritala
    const eventsByDate = {};
    events.forEach(ev => {
      const key = toKey(parseEventDate(ev.date).date);
      if (!eventsByDate[key]) eventsByDate[key] = [];
      eventsByDate[key].push(ev);
    });

    function getFilteredEvents() {
      let list = events;
      if (selectedGameCode) {
        list = list.filter(ev => (ev.gameCode || 'gen') === selectedGameCode);
      }
      if (selectedDateKey) {
        list = list.filter(ev => toKey(parseEventDate(ev.date).date) === selectedDateKey);
      }
      return list;
    }

    function getFilterTitle() {
      const gamePart = selectedGameCode ? `${GAME_LABELS[selectedGameCode] || selectedGameCode} ` : '';
      if (selectedDateKey) {
        const [y, m, d] = selectedDateKey.split('-').map(Number);
        const dt = new Date(y, m - 1, d);
        return `${fmtDayFull.format(dt)} ${gamePart}Etkinlikleri`;
      }
      return selectedGameCode ? `${gamePart}Turnuva & Etkinlikleri` : 'Tüm Yaklaşan Turnuvalar';
    }

    function syncCalendarSelection() {
      daysContainer.querySelectorAll('button.cal-day[data-date]').forEach(btn => {
        const active = btn.getAttribute('data-date') === selectedDateKey;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function refreshView(animateCards = false) {
      renderCalendar();
      renderEventCards(getFilteredEvents(), getFilterTitle(), animateCards);
    }

    // Takvim Izgarasını Çiz
    let calDaysAnim = null;
    let calEmptyAnim = null;

    function renderCalendar(stepDir = 0) {
      const emptyWasHidden = monthEmptyEl ? monthEmptyEl.hidden : true;
      daysContainer.innerHTML = '';
      const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

      const rawTitle = fmtMonthLong.format(firstDayOfMonth);
      monthTitle.textContent = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

      let startDay = firstDayOfMonth.getDay() - 1;
      if (startDay === -1) startDay = 6;

      const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
      for (let i = startDay - 1; i >= 0; i--) {
        daysContainer.appendChild(el('div', { class: 'cal-day other-month', text: String(prevMonthDays - i) }));
      }

      const todayKey = toKey(new Date());
      let monthMatchCount = 0;

      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const currentDate = new Date(viewYear, viewMonth, dayNum);
        const dateKey = toKey(currentDate);
        const allDayEvents = eventsByDate[dateKey] || [];
        const dayEvents = selectedGameCode
          ? allDayEvents.filter(ev => (ev.gameCode || 'gen') === selectedGameCode)
          : allDayEvents;
        const hasAny = allDayEvents.length > 0;
        const hasMatch = dayEvents.length > 0;
        if (hasMatch) monthMatchCount++;

        const isSelected = selectedDateKey === dateKey;
        const isToday = dateKey === todayKey;

        let dayClass = 'cal-day';
        if (hasMatch) dayClass += ' has-events';
        else if (hasAny && selectedGameCode) dayClass += ' is-dimmed';
        if (isSelected) dayClass += ' is-selected';
        if (isToday) dayClass += ' is-today';

        const dayEl = el(hasMatch ? 'button' : 'div', hasMatch ? {
          type: 'button',
          class: dayClass,
          'data-date': dateKey,
          'aria-label': `${fmtDayFull.format(currentDate)}, ${dayEvents.length} etkinlik`,
          'aria-pressed': String(isSelected),
          text: String(dayNum)
        } : {
          class: dayClass,
          'data-date': dateKey,
          text: String(dayNum)
        });

        if (hasMatch) {
          const dotsWrap = el('span', { class: 'cal-dots', 'aria-hidden': 'true' });
          dayEvents.slice(0, 3).forEach(ev => {
            const code = ev.gameCode || 'gen';
            dotsWrap.appendChild(el('span', { class: `dot dot-${code}` }));
          });
          dayEl.appendChild(dotsWrap);

          dayEl.addEventListener('click', () => {
            selectedDateKey = selectedDateKey === dateKey ? null : dateKey;
            syncCalendarSelection();
            renderEventCards(getFilteredEvents(), getFilterTitle(), true);
          });
        }

        daysContainer.appendChild(dayEl);
      }

      // Boş aylarda en yakın etkinlik ayına hızlı dönüş kestirmesi
      if (monthEmptyEl) {
        if (monthMatchCount === 0) {
          const pool = selectedGameCode
            ? events.filter(ev => (ev.gameCode || 'gen') === selectedGameCode)
            : events;
          const poolUpcoming = pool.find(ev => {
            const p = parseEventDate(ev.date);
            const m = p ? getCountdownMeta(p.date, p.hasTime) : null;
            return m && !m.isPast;
          });
          const jumpTarget = pool.length ? parseEventDate((poolUpcoming || pool[0]).date).date : firstDate;
          monthEmptyEl.innerHTML = '';
          monthEmptyEl.appendChild(el('span', {
            text: selectedGameCode && pool.length === 0
              ? 'Bu oyun için planlı etkinlik yok.'
              : 'Bu ayda planlı etkinlik yok.'
          }));
          if (pool.length > 0) {
            const jumpBtn = el('button', {
              type: 'button',
              class: 'cal-jump-btn',
              text: formatYearReturnLabel(jumpTarget)
            });
            jumpBtn.addEventListener('click', () => {
              const currentStamp = viewYear * 12 + viewMonth;
              const targetStamp = jumpTarget.getFullYear() * 12 + jumpTarget.getMonth();
              const jumpDir = targetStamp >= currentStamp ? 1 : -1;
              viewYear = jumpTarget.getFullYear();
              viewMonth = jumpTarget.getMonth();
              renderCalendar(jumpDir);
              if (prevBtn) prevBtn.focus();
            });
            monthEmptyEl.appendChild(jumpBtn);
          }
          monthEmptyEl.hidden = false;
          if (emptyWasHidden && typeof monthEmptyEl.animate === 'function') {
            if (calEmptyAnim) {
              calEmptyAnim.cancel();
              calEmptyAnim = null;
            }
            const isReduced = reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
            calEmptyAnim = isReduced
              ? monthEmptyEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease' })
              : monthEmptyEl.animate(
                [
                  { opacity: 0, transform: 'translateY(-4px)' },
                  { opacity: 1, transform: 'translateY(0)' }
                ],
                { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
              );
          }
        } else {
          if (calEmptyAnim) {
            calEmptyAnim.cancel();
            calEmptyAnim = null;
          }
          monthEmptyEl.hidden = true;
        }
      }

      if (stepDir !== 0 && typeof daysContainer.animate === 'function') {
        if (calDaysAnim) {
          calDaysAnim.cancel();
          calDaysAnim = null;
        }
        const isReduced = reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
        const shiftX = stepDir > 0 ? 12 : -12;
        calDaysAnim = isReduced
          ? daysContainer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease' })
          : daysContainer.animate(
            [
              { opacity: 0, transform: `translateX(${shiftX}px)` },
              { opacity: 1, transform: 'translateX(0)' }
            ],
            { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
          );
      }
    }

    // Google Takvim bağlantısı üretici (saatli: UTC, saatsiz: tüm gün YYYYMMDD/YYYYMMDD+1)
    function buildGoogleCalUrl(ev) {
      const parsed = parseEventDate(ev.date);
      if (!parsed) return '#etkinlikler';
      let datesParam;
      if (!parsed.hasTime) {
        const startDay = new Date(parsed.date.getFullYear(), parsed.date.getMonth(), parsed.date.getDate());
        const nextDay = new Date(startDay.getFullYear(), startDay.getMonth(), startDay.getDate() + 1);
        const fmtAllDay = dt => `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`;
        datesParam = `${fmtAllDay(startDay)}/${fmtAllDay(nextDay)}`;
      } else {
        const start = parsed.date;
        const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
        const fmtUtc = dt => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
        datesParam = `${fmtUtc(start)}/${fmtUtc(end)}`;
      }
      const detailsParts = [];
      if (ev.game) detailsParts.push(`Oyun: ${ev.game}`);
      if (ev.prize) detailsParts.push(`Ödül: ${ev.prize}`);
      if (ev.link) detailsParts.push(`Kayıt & Detaylar: ${ev.link}`);
      if (ev.placeLink) detailsParts.push(`Harita: ${ev.placeLink}`);
      const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: ev.title,
        dates: datesParam,
        details: detailsParts.join('\n'),
        location: ev.place || ''
      });
      return `https://calendar.google.com/calendar/render?${params.toString()}`;
    }

    function buildCountdownBadge(d, hasTime) {
      const meta = getCountdownMeta(d, hasTime);
      if (!meta) return null;
      return el('span', { class: `event-countdown ${meta.cls}`, text: meta.text });
    }

    // Turnuva Kartlarını Listele
    function renderEventCards(items, label, animate = false) {
      eventsList.classList.toggle('is-filtering', Boolean(animate));
      eventsList.innerHTML = '';
      filterLabel.textContent = `${label} (${items.length})`;
      resetFilterBtn.hidden = !(selectedDateKey || selectedGameCode);

      if (!items || items.length === 0) {
        eventsList.appendChild(el('li', {
          class: 'no-events-box',
          text: events.length === 0
            ? 'Şu an planlanmış yaklaşan turnuva veya etkinlik bulunmuyor. Yeni etkinlikler açıklandığında burada yer alacak.'
            : 'Seçilen filtrede planlanmış turnuva bulunmuyor. Diğer oyunları veya tarihleri inceleyebilirsiniz.'
        }));
        return;
      }

      items.forEach(ev => {
        const parsed = parseEventDate(ev.date);
        if (!parsed) return;
        const d = parsed.date;
        const hasTime = parsed.hasTime;
        const code = ev.gameCode || 'gen';

        const placeEl = ev.place
          ? (ev.placeLink
            ? el('a', { class: 'event-place-link', href: ev.placeLink, target: '_blank', rel: 'noopener', title: 'Konumu haritada aç' }, [
                icon('pin'),
                document.createTextNode(ev.place)
              ])
            : el('span', {}, [icon('pin'), document.createTextNode(ev.place)]))
          : null;

        const metaSpans = [
          el('span', {}, [icon('clock'), document.createTextNode(hasTime ? fmtTime.format(d) : 'Saat Açıklanacak')]),
          placeEl,
          ev.prize ? el('span', { class: 'prize' }, [icon('trophy'), document.createTextNode(ev.prize)]) : null
        ].filter(Boolean);

        const card = el('li', { class: 'spotlight-card' }, [
          el('div', { class: 'event-date' }, [
            el('b', { text: String(d.getDate()) }),
            el('span', { text: fmtMonthShort.format(d) })
          ]),
          el('div', { class: 'event-info' }, [
            el('div', { class: 'event-top-row' }, [
              el('span', { class: `event-game-badge badge-${code}`, text: ev.game || 'Espor' }),
              buildCountdownBadge(d, hasTime),
              ev.status ? el('span', { class: 'event-status', text: ev.status }) : null
            ]),
            el('h3', { text: ev.title }),
            el('div', { class: 'event-meta' }, metaSpans)
          ]),
          el('div', { class: 'event-action' }, [
            ev.link ? el('a', { class: 'btn-3d primary', href: ev.link, target: '_blank', rel: 'noopener' }, [
              el('span', { class: 'btn-top', text: ev.linkText || 'Kayıt Ol' })
            ]) : null,
            el('a', {
              class: 'event-cal-add',
              href: buildGoogleCalUrl(ev),
              target: '_blank',
              rel: 'noopener',
              title: 'Google Takvimine hatırlatıcı olarak ekle'
            }, [
              icon('calendar'),
              document.createTextNode('Takvime Ekle')
            ])
          ])
        ]);

        eventsList.appendChild(card);
      });
    }

    // Etkileşimli Oyun Filtreleri (LoL / VALORANT / TFT / Genel)
    if (legendEl) {
      const legendBtns = Array.from(legendEl.querySelectorAll('.legend-btn[data-game]'));
      const syncLegendButtons = () => {
        legendBtns.forEach(b => {
          const active = b.getAttribute('data-game') === selectedGameCode;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      };
      legendBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const code = btn.getAttribute('data-game');
          selectedGameCode = selectedGameCode === code ? null : code;
          selectedDateKey = null;
          syncLegendButtons();
          refreshView(true);
        });
      });

      resetFilterBtn.addEventListener('click', () => {
        const hadGameFilter = Boolean(selectedGameCode);
        selectedDateKey = null;
        selectedGameCode = null;
        syncLegendButtons();
        if (hadGameFilter) {
          refreshView(true);
        } else {
          syncCalendarSelection();
          renderEventCards(getFilteredEvents(), getFilterTitle(), true);
        }
        if (legendBtns[0]) legendBtns[0].focus();
      });
    } else {
      resetFilterBtn.addEventListener('click', () => {
        selectedDateKey = null;
        selectedGameCode = null;
        syncCalendarSelection();
        renderEventCards(getFilteredEvents(), getFilterTitle(), true);
        if (prevBtn) prevBtn.focus();
      });
    }

    // Ay Değiştirme Butonları
    prevBtn.addEventListener('click', () => {
      viewMonth--;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear--;
      }
      renderCalendar(-1);
    });

    nextBtn.addEventListener('click', () => {
      viewMonth++;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear++;
      }
      renderCalendar(1);
    });

    refreshView();

    calEl.hidden = false;
    navEvents.hidden = false;
    navEvents.textContent = 'Takvim';
  }

  // ==========================================================================
  // Sıkça Sorulan Sorular (SSS Akordeon)
  // ==========================================================================
  const faqs = typeof FAQS !== 'undefined' && Array.isArray(FAQS) ? FAQS : [];
  const faqSection = document.getElementById('sss');
  const faqList = document.getElementById('faq-list');
  if (faqSection && faqList && faqs.length) {
    faqs.forEach((item, i) => {
      const btnId = `faq-btn-${i}`;
      const panelId = `faq-panel-${i}`;

      const btn = el('button', {
        type: 'button',
        class: 'faq-trigger',
        id: btnId,
        'aria-expanded': 'false',
        'aria-controls': panelId
      }, [
        el('span', { class: 'faq-q', text: item.q }),
        el('span', { class: 'faq-icon', 'aria-hidden': 'true' }, [icon('plus')])
      ]);

      const panel = el('div', {
        class: 'faq-panel',
        id: panelId,
        role: 'region',
        'aria-labelledby': btnId
      }, [
        el('div', { class: 'faq-panel-inner' }, [
          el('p', { text: item.a })
        ])
      ]);

      const heading = el('h3', { class: 'faq-heading' }, [btn]);

      const card = el('article', { class: 'faq-item spotlight-card' }, [
        el('span', { class: 'faq-accent', 'aria-hidden': 'true' }),
        heading,
        panel
      ]);

      btn.addEventListener('click', () => {
        const willOpen = !card.classList.contains('open');
        card.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', String(willOpen));
      });

      faqList.appendChild(card);
    });

    faqSection.hidden = false;
  } else {
    const navFaq = document.querySelector('#menu a[href="#sss"]');
    if (navFaq) navFaq.hidden = true;
  }

  // ==========================================================================
  // Çevik Görünüm & Mikro Etkileşimler (3D Tilt, Delegated Spotlight, Magnetic)
  // ==========================================================================

  // Kaydırınca beliren bölümler (Tek-geçişli çevik giriş)
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    items.forEach(i => io.observe(i));
  } else {
    items.forEach(i => i.classList.add('visible'));
  }

  // Masaüstü için Mikro Etkileşimler (Hover ve Pointer kontrolleri — mobilde scroll kasmaz)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    // 1. Delegated Spotlight Cursor Tracking (Dinamik takvim kartları dahil, rAF + rect önbellekli)
    let spotCard = null;
    let spotRect = null;
    let spotRaf = 0;
    let spotX = 0;
    let spotY = 0;

    const invalidateSpotRect = () => {
      spotRect = null;
    };
    window.addEventListener('scroll', invalidateSpotRect, { passive: true });
    window.addEventListener('resize', invalidateSpotRect, { passive: true });

    document.addEventListener('pointerenter', e => {
      const target = e.target;
      if (target && target.classList && target.classList.contains('spotlight-card')) {
        spotCard = target;
        spotRect = target.getBoundingClientRect();
      }
    }, { capture: true, passive: true });

    document.addEventListener('pointerleave', e => {
      if (e.target === spotCard) {
        spotCard = null;
        spotRect = null;
      }
    }, { capture: true, passive: true });

    document.addEventListener('pointermove', e => {
      const card = e.target && e.target.closest ? e.target.closest('.spotlight-card') : null;
      if (!card) return;
      if (card !== spotCard) {
        spotCard = card;
        spotRect = card.getBoundingClientRect();
      } else if (!spotRect) {
        spotRect = card.getBoundingClientRect();
      }
      spotX = e.clientX;
      spotY = e.clientY;
      if (spotRaf) return;
      spotRaf = requestAnimationFrame(() => {
        spotRaf = 0;
        if (!spotCard || !spotRect) return;
        spotCard.style.setProperty('--mouse-x', `${(spotX - spotRect.left).toFixed(1)}px`);
        spotCard.style.setProperty('--mouse-y', `${(spotY - spotRect.top).toFixed(1)}px`);
      });
    }, { passive: true });

    // 2. 3D Interactive Tilt (Hero Logo & Oyun Kartları — takip/bırakış transition ayrıştırılmış)
    if (!reducedMotion) {
      const tiltElements = document.querySelectorAll('.tilt-element');
      tiltElements.forEach(el => {
        const isHeroLogo = el.classList.contains('hero-logo-wrap') || el.classList.contains('hero-logo');
        const maxRot = isHeroLogo ? 18 : 5;
        const maxScale = isHeroLogo ? 1.05 : 1.015;
        let tiltRaf = 0;
        let lastEvent = null;

        el.addEventListener('mouseenter', () => {
          el.classList.add('is-tilting');
        });
        el.addEventListener('mousemove', e => {
          lastEvent = e;
          if (tiltRaf) return;
          tiltRaf = requestAnimationFrame(() => {
            tiltRaf = 0;
            if (!lastEvent) return;
            const r = el.getBoundingClientRect();
            const x = lastEvent.clientX - r.left - r.width / 2;
            const y = lastEvent.clientY - r.top - r.height / 2;
            const rotX = -(y / (r.height / 2)) * maxRot;
            const rotY = (x / (r.width / 2)) * maxRot;
            el.style.transform = isHeroLogo
              ? `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${maxScale}, ${maxScale}, ${maxScale})`
              : `perspective(900px) translateY(-4px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${maxScale}, ${maxScale}, ${maxScale})`;
          });
        });
        el.addEventListener('mouseleave', () => {
          lastEvent = null;
          if (tiltRaf) {
            cancelAnimationFrame(tiltRaf);
            tiltRaf = 0;
          }
          el.classList.remove('is-tilting');
          el.style.transform = '';
        });
      });

      // 3. Magnetic Button (Hero Ana Buton — rAF + maks ±6px sınır)
      const magneticBtns = document.querySelectorAll('.magnetic-btn');
      magneticBtns.forEach(btn => {
        let magRaf = 0;
        let lastEvent = null;

        btn.addEventListener('mouseenter', () => {
          btn.classList.add('is-magnet');
        });
        btn.addEventListener('mousemove', e => {
          lastEvent = e;
          if (magRaf) return;
          magRaf = requestAnimationFrame(() => {
            magRaf = 0;
            if (!lastEvent) return;
            const r = btn.getBoundingClientRect();
            const x = lastEvent.clientX - r.left - r.width / 2;
            const y = lastEvent.clientY - r.top - r.height / 2;
            const tx = Math.max(-6, Math.min(6, x * 0.14));
            const ty = Math.max(-6, Math.min(6, y * 0.14));
            btn.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
          });
        });
        btn.addEventListener('mouseleave', () => {
          lastEvent = null;
          if (magRaf) {
            cancelAnimationFrame(magRaf);
            magRaf = 0;
          }
          btn.classList.remove('is-magnet');
          btn.style.transform = '';
        });
      });
    }
  }

  // 5. E-posta Tek Tık Kopyalama + Bildirim (Toast)
  const toastEl = document.getElementById('toast');
  let toastTimer;
  let toastHideTimer;
  function showToast(msg) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastEl.innerHTML = '';
    toastEl.appendChild(icon('check'));
    toastEl.appendChild(document.createTextNode(msg));
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastHideTimer = setTimeout(() => { toastEl.hidden = true; }, 190);
    }, 2800);
  }
  window.showEsoguToast = showToast;

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    fallbackCopy(text);
    return Promise.resolve();
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    ta.remove();
  }

  // Ayrı "E-posta Adresini Kopyala" butonları (mailto: bağlantıları engellenmez)
  document.querySelectorAll('[data-copy-email]').forEach(btn => {
    let copyResetTimer = null;
    btn.addEventListener('click', () => {
      const email = (btn.getAttribute('data-copy-email') || '').trim();
      if (email) {
        copyText(email).then(() => {
          clearTimeout(copyResetTimer);
          btn.classList.add('is-copied');
          copyResetTimer = setTimeout(() => {
            btn.classList.remove('is-copied');
          }, 2000);
          showToast(`${email} panoya kopyalandı!`);
        });
      }
    });
  });

  // 6. Scroll İlerleme Çubuğu, Yüzen Ada Navbar, Parallax Grid, Scroll-Spy & Yukarı Çık
  const headerNav = document.querySelector('.nav');
  const progressBar = document.querySelector('.scroll-progress-bar');
  const parallaxGrid = document.querySelector('.bg-grid-parallax');
  const backToTopBtn = document.getElementById('back-to-top');
  const bttRingProgress = document.getElementById('btt-ring-progress');
  const BTT_RING_CIRC = 131.95;
  const spyLinks = Array.from(document.querySelectorAll('#menu a:not(.nav-cta):not(.nav-pass)'))
    .map(a => {
      const href = a.getAttribute('href');
      const sec = href && href.startsWith('#') ? document.querySelector(href) : null;
      return sec ? { a, sec } : null;
    })
    .filter(Boolean);

  // Kayan Aktif Bölüm Kapsülü (.nav-pill)
  let navPill = null;
  let hoveredNavLink = null;
  let currentActiveSpyLink = null;
  if (navEl) {
    navPill = document.createElement('span');
    navPill.className = 'nav-pill';
    navPill.setAttribute('aria-hidden', 'true');
    navEl.insertBefore(navPill, navEl.firstChild);

    const sectionNavLinks = Array.from(navEl.querySelectorAll('a:not(.nav-cta):not(.nav-pass)'));
    sectionNavLinks.forEach(a => {
      a.addEventListener('mouseenter', () => {
        hoveredNavLink = a;
        positionNavPill(a);
      });
    });
    navEl.addEventListener('mouseleave', () => {
      hoveredNavLink = null;
      positionNavPill(currentActiveSpyLink);
    });
  }

  function positionNavPill(targetLink) {
    if (!navPill || !navEl) return;
    if (window.innerWidth <= 1024 || !targetLink || targetLink.hidden || targetLink.offsetWidth === 0) {
      navPill.classList.remove('is-visible');
      return;
    }
    const wasVisible = navPill.classList.contains('is-visible');
    if (!wasVisible) navPill.style.transition = 'none';
    navPill.style.width = `${targetLink.offsetWidth}px`;
    navPill.style.transform = `translate3d(${targetLink.offsetLeft}px, -50%, 0)`;
    if (!wasVisible) {
      void navPill.offsetWidth;
      navPill.style.transition = '';
    }
    navPill.classList.add('is-visible');
  }
  window.addEventListener('resize', () => positionNavPill(hoveredNavLink || currentActiveSpyLink));
  if (headerNav) {
    headerNav.addEventListener('transitionend', e => {
      if (e.target === headerNav && (e.propertyName === 'width' || e.propertyName === 'padding-left')) {
        positionNavPill(hoveredNavLink || currentActiveSpyLink);
      }
    });
  }

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  function getParallaxTileY() {
    const cl = document.body.classList;
    if (cl.contains('theme-winter')) return 76;
    if (cl.contains('theme-sakura')) return 36;
    if (cl.contains('theme-spring')) return 56;
    if (cl.contains('theme-halloween')) return 84;
    if (cl.contains('theme-autumn')) return 72;
    if (cl.contains('theme-finals')) return 32;
    if (cl.contains('theme-tournament')) return 99;
    if (cl.contains('theme-summer') || cl.contains('theme-national')) return 0;
    return 52;
  }

  function updateOnScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    // Yüzen Ada Navbar (.is-scrolled — masaüstü ve mobilde her zaman görünür)
    if (headerNav) {
      const scrolled = scrollTop > 44;
      headerNav.classList.toggle('is-scrolled', scrolled);
      document.body.classList.toggle('is-nav-scrolled', scrolled);
    }
    if (docHeight > 0) {
      const ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      if (progressBar) {
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (bttRingProgress) {
        bttRingProgress.style.strokeDashoffset = `${(BTT_RING_CIRC * (1 - ratio)).toFixed(2)}`;
      }
    }
    // Sonsuz tekrarlı GPU hızlandırmalı parallax katman kayması (translate3d)
    if (parallaxGrid && !reducedMotion) {
      const tileY = getParallaxTileY();
      if (tileY > 0) {
        const offsetY = -((scrollTop * 0.28) % tileY);
        parallaxGrid.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
      }
    }
    // Yukarı çık butonu görünürlüğü
    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollTop > 420);
    }
    // Navbar Scroll-Spy (Sayfa içi gerçek dikey sıraya göre aktif bölüm vurgusu)
    const visibleSpy = spyLinks
      .filter(({ sec }) => !sec.hidden)
      .sort((x, y) => x.sec.getBoundingClientRect().top - y.sec.getBoundingClientRect().top);
    let activeLink = null;
    const atBottom = scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 40;
    if (atBottom && visibleSpy.length) {
      activeLink = visibleSpy[visibleSpy.length - 1].a;
    } else {
      const probeY = scrollTop + Math.min(260, window.innerHeight * 0.32);
      for (const item of visibleSpy) {
        const secTop = item.sec.getBoundingClientRect().top + scrollTop;
        if (secTop <= probeY) {
          activeLink = item.a;
        }
      }
    }
    currentActiveSpyLink = activeLink;
    spyLinks.forEach(({ a }) => a.classList.toggle('active', a === activeLink));
    if (!hoveredNavLink) positionNavPill(activeLink);
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateOnScroll();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
  updateOnScroll();

  // 7. Yapısal Veri: Yalnızca kulüp organizasyonu işaretli yaklaşan etkinlikler için Event JSON-LD
  function injectJsonLd(data) {
    try {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
      document.head.appendChild(s);
    } catch (_) {}
  }

  function formatEventIso(raw) {
    const str = String(raw || '').trim();
    if (!str) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str)) return `${str}:00+03:00`;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(str)) return `${str}+03:00`;
    return Number.isNaN(new Date(str).getTime()) ? null : str;
  }

  if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS) && EVENTS.length) {
    const nowMs = Date.now() - 86400000;
    const validEvents = EVENTS.filter(ev => {
      if (!ev || ev.clubOrganized !== true || !ev.date || !ev.title) return false;
      const startIso = formatEventIso(ev.date);
      if (!startIso) return false;
      const t = new Date(startIso).getTime();
      return !Number.isNaN(t) && t >= nowMs;
    });
    if (validEvents.length) {
      const eventNodes = validEvents.map(ev => {
        const startIso = formatEventIso(ev.date);
        const endIso = ev.endDate ? formatEventIso(ev.endDate) : null;
        const isOnline = /online|çevrimiçi|sesli/i.test(ev.place || '');
        const imageUrl = ev.image
          ? (/^https?:\/\//i.test(ev.image) ? ev.image : `https://esoguespor.org/${String(ev.image).replace(/^\/+/, '')}`)
          : 'https://esoguespor.org/img/marka/og-image.jpg?v=2';
        const node = {
          '@type': 'Event',
          name: ev.title,
          startDate: startIso,
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: isOnline
            ? 'https://schema.org/OnlineEventAttendanceMode'
            : 'https://schema.org/OfflineEventAttendanceMode',
          location: isOnline
            ? { '@type': 'VirtualLocation', url: ev.link || 'https://esoguespor.org/#etkinlikler' }
            : {
              '@type': 'Place',
              name: ev.place || 'Eskişehir',
              address: { '@type': 'PostalAddress', addressLocality: 'Eskişehir', addressCountry: 'TR' }
            },
          image: imageUrl,
          description: [ev.game, ev.prize].filter(Boolean).join(' — ') || 'ESOGÜ E-Spor Kulübü turnuva ve topluluk etkinliği.',
          organizer: {
            '@id': 'https://esoguespor.org/#organization'
          }
        };
        if (endIso) {
          node.endDate = endIso;
        }
        if (ev.link) {
          node.url = ev.link;
        }
        if (ev.isFree === true) {
          node.offers = {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'TRY',
            availability: 'https://schema.org/InStock',
            url: ev.link || 'https://esoguespor.org/#etkinlikler'
          };
        }
        return node;
      });
      injectJsonLd({
        '@context': 'https://schema.org',
        '@graph': eventNodes
      });
    }
  }
})();

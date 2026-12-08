(function () {
  'use strict';
  const SVG_NS = 'http://www.w3.org/2000/svg';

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
  const menuBtn = document.querySelector('.menu-btn');
  const navEl = document.querySelector('.nav nav');
  function closeMenu() { navEl.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    const open = navEl.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  navEl.addEventListener('click', closeMenu);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Duyurular
  const slider = document.querySelector('.slider');
  const track = slider.querySelector('.slides');
  const dotsEl = slider.querySelector('.dots');
  const announcements = typeof ANNOUNCEMENTS !== 'undefined' ? ANNOUNCEMENTS : [];

  announcements.forEach((a, i) => {
    const hasLink = Boolean(a.link);
    const slide = el(hasLink ? 'a' : 'div', {
      class: 'slide' + (hasLink ? ' clickable' : ''),
      role: 'group', 'aria-roledescription': 'slide',
      'aria-label': `${i + 1} / ${announcements.length}`
    });
    if (hasLink) { slide.href = a.link; slide.target = '_blank'; slide.rel = 'noopener'; }

    if (a.image) {
      // Görsel kırpılmadan orijinal en-boy oranıyla tam gösterilir; metin görselin altında yer alır
      const imgAttrs = { class: 'slide-img', src: a.image, alt: a.alt || a.title };
      if (a.width) imgAttrs.width = a.width;
      if (a.height) imgAttrs.height = a.height;
      const img = el('img', imgAttrs);
      if (i > 0) img.loading = 'lazy';
      slide.appendChild(img);
    }
    slide.appendChild(el('div', { class: 'slide-text' }, [
      a.tag ? el('span', { class: 'tag', text: a.tag }) : null,
      el('h3', { text: a.title }),
      a.text ? el('p', { text: a.text }) : null,
      hasLink ? el('span', { class: 'btn-3d primary slide-cta' }, [
        el('span', { class: 'btn-top' }, [
          document.createTextNode(a.linkText || 'Detaylar'),
          icon('arrow')
        ])
      ]) : null
    ]));
    track.appendChild(slide);
  });

  const count = announcements.length;
  if (count === 0) {
    document.getElementById('duyurular').hidden = true;
  } else {
    let index = 0, timer;
    const dots = announcements.map((_, i) => {
      const b = el('button', { 'aria-label': `Duyuru ${i + 1}` });
      b.addEventListener('click', () => { go(i); restart(); });
      dotsEl.appendChild(b);
      return b;
    });
    const syncSliderHeight = () => {
      const activeSlide = track.children[index];
      if (activeSlide && activeSlide.offsetHeight > 0) {
        track.style.height = `${activeSlide.offsetHeight}px`;
      }
    };
    track.querySelectorAll('.slide-img').forEach(img => {
      img.addEventListener('load', syncSliderHeight);
    });
    window.addEventListener('resize', syncSliderHeight);

    let isSliderPaused = false;
    const triggerDotFill = () => {
      dots.forEach(d => d.classList.remove('is-filling'));
      if (count > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const activeDot = dots[index];
        if (activeDot) {
          void activeDot.offsetWidth;
          activeDot.classList.add('is-filling');
        }
      }
    };
    const pauseSlider = () => {
      isSliderPaused = true;
      clearInterval(timer);
      slider.classList.add('is-paused');
    };
    const resumeSlider = () => {
      isSliderPaused = false;
      slider.classList.remove('is-paused');
      restart();
    };

    const go = i => {
      index = (i + count) % count;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, n) => d.classList.toggle('active', n === index));
      Array.from(track.children).forEach((s, n) => s.toggleAttribute('inert', n !== index));
      syncSliderHeight();
      triggerDotFill();
    };
    const restart = () => {
      clearInterval(timer);
      if (count > 1 && !isSliderPaused && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        triggerDotFill();
        timer = setInterval(() => go(index + 1), 6000);
      }
    };
    if (count < 2) slider.querySelectorAll('.arrow, .dots').forEach(n => n.hidden = true);

    slider.querySelector('.prev').addEventListener('click', () => { go(index - 1); restart(); });
    slider.querySelector('.next').addEventListener('click', () => { go(index + 1); restart(); });
    slider.setAttribute('tabindex', '0');
    slider.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); restart(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); restart(); }
    });
    slider.addEventListener('mouseenter', pauseSlider);
    slider.addEventListener('mouseleave', resumeSlider);
    slider.addEventListener('focusin', pauseSlider);
    slider.addEventListener('focusout', resumeSlider);
    document.addEventListener('visibilitychange', () => document.hidden ? pauseSlider() : resumeSlider());

    let startX = null;
    slider.addEventListener('touchstart', e => { startX = e.touches[0].clientX; pauseSlider(); }, { passive: true });
    slider.addEventListener('touchend', e => {
      if (startX !== null) {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        startX = null;
      }
      resumeSlider();
    });
    go(0); restart();
  }

  // ==========================================================================
  // Turnuva & Etkinlik Takvimi Motoru
  // ==========================================================================
  const events = (typeof EVENTS !== 'undefined' ? EVENTS : []).slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (events.length) {
    const calEl = document.getElementById('etkinlikler');
    const navEvents = document.getElementById('nav-events');
    const monthTitle = document.getElementById('cal-month-title');
    const daysContainer = document.getElementById('cal-days');
    const prevBtn = document.getElementById('cal-prev');
    const nextBtn = document.getElementById('cal-next');
    const filterLabel = document.getElementById('cal-filter-label');
    const resetFilterBtn = document.getElementById('cal-reset-filter');
    const eventsList = document.getElementById('calendar-events-list');

    // Başlangıç ayı: ilk etkinliğin ayı veya geçerli ay
    const firstDate = new Date(events[0].date);
    let viewYear = firstDate.getFullYear();
    let viewMonth = firstDate.getMonth(); // 0-indexed (10 = Kasım)
    let selectedDateKey = null;

    const fmtMonthLong = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
    const fmtMonthShort = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
    const fmtDayFull = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const fmtTime = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

    // Tarih formatlayıcı: YYYY-MM-DD
    function toKey(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    // Etkinlikleri tarihlere göre haritala
    const eventsByDate = {};
    events.forEach(ev => {
      const key = toKey(new Date(ev.date));
      if (!eventsByDate[key]) eventsByDate[key] = [];
      eventsByDate[key].push(ev);
    });

    // Takvim Izgarasını Çiz
    function renderCalendar() {
      daysContainer.innerHTML = '';
      const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

      // Ay başlığı (Örn: Kasım 2026)
      const rawTitle = fmtMonthLong.format(firstDayOfMonth);
      monthTitle.textContent = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

      // Pazartesi başlangıçlı gün indeksi (0: Pt, 6: Pz)
      let startDay = firstDayOfMonth.getDay() - 1;
      if (startDay === -1) startDay = 6;

      // Önceki aydan taşan boşluklar
      const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
      for (let i = startDay - 1; i >= 0; i--) {
        const d = el('div', { class: 'cal-day other-month', text: String(prevMonthDays - i) });
        daysContainer.appendChild(d);
      }

      const todayKey = toKey(new Date());

      // Ayın günleri
      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const currentDate = new Date(viewYear, viewMonth, dayNum);
        const dateKey = toKey(currentDate);
        const dayEvents = eventsByDate[dateKey] || [];
        const hasEvents = dayEvents.length > 0;
        const isSelected = selectedDateKey === dateKey;
        const isToday = dateKey === todayKey;

        let dayClass = 'cal-day';
        if (hasEvents) dayClass += ' has-events';
        if (isSelected) dayClass += ' is-selected';
        if (isToday) dayClass += ' is-today';

        const dayEl = el('div', {
          class: dayClass,
          'data-date': dateKey,
          text: String(dayNum)
        });

        // Etkinlik noktaları (dots)
        if (hasEvents) {
          const dotsWrap = el('div', { class: 'cal-dots' });
          dayEvents.forEach(ev => {
            const code = ev.gameCode || 'gen';
            dotsWrap.appendChild(el('span', { class: `dot dot-${code}` }));
          });
          dayEl.appendChild(dotsWrap);

          dayEl.addEventListener('click', () => {
            if (selectedDateKey === dateKey) {
              // Tıklanan güne tekrar tıklanırsa filtreyi kaldır
              selectedDateKey = null;
              renderCalendar();
              renderEventCards(events, 'Tüm Yaklaşan Turnuvalar');
            } else {
              selectedDateKey = dateKey;
              renderCalendar();
              renderEventCards(dayEvents, `${fmtDayFull.format(currentDate)} Turnuvaları`);
            }
          });
        }

        daysContainer.appendChild(dayEl);
      }
    }

    // Google Takvim bağlantısı üretici (UTC biçimi: YYYYMMDDTHHMMSSZ)
    function buildGoogleCalUrl(ev) {
      const start = new Date(ev.date);
      const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
      const fmtUtc = dt => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
      const detailsParts = [];
      if (ev.game) detailsParts.push(`Oyun: ${ev.game}`);
      if (ev.prize) detailsParts.push(`Ödül: ${ev.prize}`);
      if (ev.link) detailsParts.push(`Kayıt & Detaylar: ${ev.link}`);
      if (ev.placeLink) detailsParts.push(`Harita: ${ev.placeLink}`);
      const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: ev.title,
        dates: `${fmtUtc(start)}/${fmtUtc(end)}`,
        details: detailsParts.join('\n'),
        location: ev.place || ''
      });
      return `https://calendar.google.com/calendar/render?${params.toString()}`;
    }

    // Etkinlik tarihine göre otomatik canlı geri sayım rozeti üretici
    function buildCountdownBadge(d, hasTime) {
      const now = new Date();
      const diffMs = d.getTime() - now.getTime();
      if (Number.isNaN(diffMs)) return null;

      if (diffMs < -3 * 3600000) {
        return el('span', { class: 'event-countdown cd-past', text: 'Tamamlandı' });
      }
      if (diffMs <= 0) {
        return el('span', { class: 'event-countdown cd-live', text: '🔴 Canlı / Başladı' });
      }

      const startDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dayDiff = Math.round((startDay - todayDay) / 86400000);

      if (dayDiff === 0) {
        const hrs = Math.floor(diffMs / 3600000);
        const mins = Math.max(1, Math.ceil((diffMs % 3600000) / 60000));
        const txt = hrs >= 1 ? `🔥 Bugün · ${hrs} sa kaldı` : `🔥 Bugün · ${mins} dk kaldı`;
        return el('span', { class: 'event-countdown cd-soon', text: txt });
      }
      if (dayDiff === 1) {
        const txt = hasTime ? `🔥 Yarın · ${fmtTime.format(d)}` : '🔥 Yarın';
        return el('span', { class: 'event-countdown cd-soon', text: txt });
      }
      return el('span', { class: 'event-countdown cd-upcoming', text: `⏳ ${dayDiff} gün kaldı` });
    }

    // Turnuva Kartlarını Listele
    function renderEventCards(items, label) {
      eventsList.innerHTML = '';
      filterLabel.textContent = `${label} (${items.length})`;
      resetFilterBtn.hidden = !selectedDateKey;

      if (!items || items.length === 0) {
        eventsList.appendChild(el('div', {
          class: 'no-events-box',
          text: 'Seçilen tarihte planlanmış turnuva bulunmuyor. Diğer günlerdeki etkinliklerimizi inceleyebilirsiniz.'
        }));
        return;
      }

      items.forEach(ev => {
        const d = new Date(ev.date);
        const hasTime = String(ev.date).includes('T');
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
          // Sol Tarih Bloğu
          el('div', { class: 'event-date' }, [
            el('b', { text: String(d.getDate()) }),
            el('span', { text: fmtMonthShort.format(d) })
          ]),
          // Orta Bilgi Alanı
          el('div', { class: 'event-info' }, [
            el('div', { class: 'event-top-row' }, [
              el('span', { class: `event-game-badge badge-${code}`, text: ev.game || 'Espor' }),
              buildCountdownBadge(d, hasTime),
              ev.status ? el('span', { class: 'event-status', text: `// ${ev.status}` }) : null
            ]),
            el('h3', { text: ev.title }),
            el('div', { class: 'event-meta' }, metaSpans)
          ]),
          // Sağ Butonlar (Kayıt Ol + Google Takvime Ekle)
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

    // Ay Değiştirme Butonları
    prevBtn.addEventListener('click', () => {
      viewMonth--;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear--;
      }
      renderCalendar();
    });

    nextBtn.addEventListener('click', () => {
      viewMonth++;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear++;
      }
      renderCalendar();
    });

    // Filtreyi Sıfırla Butonu
    resetFilterBtn.addEventListener('click', () => {
      selectedDateKey = null;
      renderCalendar();
      renderEventCards(events, 'Tüm Yaklaşan Turnuvalar');
    });

    // İlk Çalıştırma
    renderCalendar();
    renderEventCards(events, 'Tüm Yaklaşan Turnuvalar');

    calEl.hidden = false;
    navEvents.hidden = false;
    navEvents.textContent = 'Turnuva Takvimi';
  }

  // ==========================================================================
  // Sıkça Sorulan Sorular (SSS Akordeon)
  // ==========================================================================
  const faqs = typeof FAQS !== 'undefined' ? FAQS : [];
  const faqSection = document.getElementById('sss');
  const faqList = document.getElementById('faq-list');
  if (faqSection && faqList && faqs.length) {
    const faqItems = [];
    faqs.forEach((item, i) => {
      const btnId = `faq-btn-${i}`;
      const panelId = `faq-panel-${i}`;
      const num = String(i + 1).padStart(2, '0');

      const btn = el('button', {
        type: 'button',
        class: 'faq-trigger',
        id: btnId,
        'aria-expanded': 'false',
        'aria-controls': panelId
      }, [
        el('span', { class: 'faq-idx', text: num }),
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

      const card = el('article', { class: 'faq-item spotlight-card' }, [
        el('span', { class: 'faq-accent', 'aria-hidden': 'true' }),
        btn,
        panel
      ]);

      btn.addEventListener('click', () => {
        const willOpen = !card.classList.contains('open');
        faqItems.forEach(({ card: c, btn: b }) => {
          c.classList.remove('open');
          b.setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          card.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });

      faqItems.push({ card, btn });
      faqList.appendChild(card);
    });

    faqSection.hidden = false;

    // Google FAQPage JSON-LD yapısal verisini FAQS dizisinden otomatik üret
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(item => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a
        }
      }))
    };
    const faqLdScript = document.createElement('script');
    faqLdScript.type = 'application/ld+json';
    faqLdScript.textContent = JSON.stringify(faqSchema);
    document.head.appendChild(faqLdScript);
  }

  // ==========================================================================
  // Studio Animasyonları: Scramble, 3D Tilt, Magnetic, Progress & Parallax
  // ==========================================================================

  // 1. Text Scramble / Decoder (Alternatif C: Harf Harf Soldan Sağa Ritmik Çözücü)
  function scrambleText(element) {
    if (element._scrambling) return;
    const original = element.textContent;
    const chars = '01/<>[]+*';
    const len = original.length;
    let frame = 0;
    const speed = 3; // Her harf için 3 kare (~50ms)
    const cyclesPerLetter = 4;
    const totalFrames = len * speed + cyclesPerLetter * 2;
    element._scrambling = true;
    // Animasyon sırasında satır taşması ve alt metin kaymasını tamamen engelle
    element.style.height = `${element.offsetHeight}px`;
    element.style.overflow = 'hidden';

    function update() {
      let output = '';
      const currentIndex = Math.floor(frame / speed);
      for (let i = 0; i < len; i++) {
        if (original[i] === ' ') {
          output += ' ';
          continue;
        }
        if (i < currentIndex - cyclesPerLetter) {
          // Çözülmüş, yerine kilitlenmiş orijinal harf
          output += original[i];
        } else if (i <= currentIndex) {
          // O an çözülmekte olan aktif siber karakter
          output += chars[Math.floor(Math.random() * chars.length)];
        } else {
          // Henüz sırası gelmemiş harf
          output += original[i];
        }
      }
      element.textContent = output;
      frame++;
      if (frame <= totalFrames) {
        requestAnimationFrame(update);
      } else {
        element.textContent = original;
        element.style.height = '';
        element.style.overflow = '';
        element._scrambling = false;
      }
    }
    requestAnimationFrame(update);
  }

  // Kaydırınca beliren bölümler (Yumuşak kademeli geçiş)
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -48px 0px' });
    items.forEach(i => io.observe(i));
  } else {
    items.forEach(i => i.classList.add('visible'));
  }

  // Masaüstü için Mikro Etkileşimler (Hover ve Pointer kontrolleri — mobilde scroll kasmaz)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    // 1. Scramble sadece masaüstü hover anında çalışır (scroll tetiklemesi kapalı)
    const scrambleElements = document.querySelectorAll('[data-scramble]');
    scrambleElements.forEach(el => {
      el.addEventListener('mouseenter', () => scrambleText(el));
    });

    // 2. Spotlight Cursor Tracking (Kart üstü dinamik ışık)
    const spotlightCards = document.querySelectorAll('.spotlight-card');
    spotlightCards.forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      });
    });

    // 3. 3D Interactive Tilt (Hero Logo & Oyun Kartları - Belirgin ve Güçlü)
    const tiltElements = document.querySelectorAll('.tilt-element');
    tiltElements.forEach(el => {
      const isHeroLogo = el.classList.contains('hero-logo-wrap') || el.classList.contains('hero-logo');
      const maxRot = isHeroLogo ? 18 : 8; // Hero logosunda 18 derece belirgin eğim
      const maxScale = isHeroLogo ? 1.05 : 1.02;

      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        const rotX = -(y / (r.height / 2)) * maxRot;
        const rotY = (x / (r.width / 2)) * maxRot;
        el.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${maxScale}, ${maxScale}, ${maxScale})`;
        if (isHeroLogo) {
          el.style.filter = `drop-shadow(${(-rotY * 2).toFixed(1)}px ${(rotX * 2 + 25).toFixed(1)}px 40px rgba(0, 0, 0, 0.75))`;
        }
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
        if (isHeroLogo) {
          el.style.filter = 'drop-shadow(0 20px 40px rgba(0, 0, 0, 0.65))';
        }
      });
    });

    // 4. Magnetic Button (Hero Ana Buton Mıknatıs Çekimi)
    const magneticBtns = document.querySelectorAll('.magnetic-btn');
    magneticBtns.forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.28}px, ${y * 0.28}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate(0px, 0px)';
      });
    });
  }

  // 5. E-posta Tek Tık Kopyalama + Bildirim (Toast)
  const toastEl = document.getElementById('toast');
  let toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.innerHTML = '';
    toastEl.appendChild(icon('check'));
    toastEl.appendChild(document.createTextNode(msg));
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastEl.hidden = true; }, 260);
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

  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    link.addEventListener('click', e => {
      const email = link.getAttribute('href').replace(/^mailto:/i, '').split('?')[0];
      if (email) {
        e.preventDefault();
        copyText(email).then(() => showToast(`${email} panoya kopyalandı!`));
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
    if (window.innerWidth <= 860 || !targetLink || targetLink.hidden || targetLink.offsetWidth === 0) {
      navPill.classList.remove('is-visible');
      return;
    }
    navPill.style.width = `${targetLink.offsetWidth}px`;
    navPill.style.transform = `translate3d(${targetLink.offsetLeft}px, -50%, 0)`;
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function updateOnScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    // Yüzen Ada Navbar (.is-scrolled — masaüstü ve mobilde her zaman görünür)
    if (headerNav) {
      headerNav.classList.toggle('is-scrolled', scrollTop > 44);
    }
    if (docHeight > 0) {
      const ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      if (progressBar) {
        progressBar.style.width = `${ratio * 100}%`;
      }
      if (bttRingProgress) {
        bttRingProgress.style.strokeDashoffset = `${(BTT_RING_CIRC * (1 - ratio)).toFixed(2)}`;
      }
    }
    // Sonsuz tekrarlı gerçek parallax katman kayması (Asla altı boş kalmaz)
    if (parallaxGrid) {
      parallaxGrid.style.backgroundPositionY = `${-(scrollTop * 0.28)}px`;
    }
    // Yukarı çık butonu görünürlüğü
    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollTop > 420);
    }
    // Navbar Scroll-Spy (Aktif bölüm vurgusu — en alttaki SSS dahil)
    const visibleSpy = spyLinks.filter(({ sec }) => !sec.hidden);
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

  // 7. Zengin Google Sonuçları: Dinamik FAQPage & Event JSON-LD (data.js ile otomatik senkron)
  function injectJsonLd(data) {
    try {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify(data);
      document.head.appendChild(s);
    } catch (_) {}
  }

  if (typeof FAQS !== 'undefined' && Array.isArray(FAQS) && FAQS.length) {
    injectJsonLd({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.filter(f => f && f.q && f.a).map(f => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))
    });
  }

  if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS) && EVENTS.length) {
    const nowMs = Date.now() - 86400000;
    const validEvents = EVENTS.filter(ev => {
      if (!ev || !ev.date || !ev.title) return false;
      const t = new Date(ev.date).getTime();
      return !Number.isNaN(t) && t >= nowMs;
    });
    if (validEvents.length) {
      const eventNodes = validEvents.map(ev => {
        const startIso = ev.date.includes('T')
          ? (ev.date.length === 16 ? `${ev.date}:00+03:00` : ev.date)
          : `${ev.date}T12:00:00+03:00`;
        const isOnline = /online|çevrimiçi|sesli/i.test(ev.place || '');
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
          image: 'https://esoguespor.org/img/og-image.jpg',
          description: [ev.game, ev.prize].filter(Boolean).join(' — ') || 'ESOGÜ E-Spor Kulübü turnuva ve topluluk etkinliği.',
          organizer: {
            '@type': 'Organization',
            name: 'ESOGÜ E-Spor Kulübü',
            url: 'https://esoguespor.org/'
          }
        };
        if (ev.link) {
          node.url = ev.link;
          node.offers = {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'TRY',
            availability: 'https://schema.org/InStock',
            url: ev.link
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

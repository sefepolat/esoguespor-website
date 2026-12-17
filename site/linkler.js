/* ESOGÜ E-Spor Kulübü — Linkler (/linkler) Sıradaki Etkinlik Canlı Şeridi (CSP 'self' uyumlu) */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var slot = document.getElementById('hub-next-event');
  if (!slot || typeof EVENTS === 'undefined' || !Array.isArray(EVENTS) || !EVENTS.length) return;

  function parseEventDate(raw) {
    var str = String(raw || '').trim();
    if (!str) return null;
    var hasTime = str.indexOf('T') !== -1;
    var d;
    if (!hasTime) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
      d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999) : new Date(str);
    } else {
      d = new Date(str);
    }
    if (Number.isNaN(d.getTime())) return null;
    return { date: d, hasTime: hasTime };
  }

  var now = new Date();
  var todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var fmtMonthShort = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
  var fmtTime = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

  var sorted = EVENTS.filter(function (ev) {
    return ev && !Number.isNaN(new Date(ev.date).getTime()) && parseEventDate(ev.date) !== null;
  }).sort(function (a, b) {
    return parseEventDate(a.date).date - parseEventDate(b.date).date;
  });

  var upcoming = sorted.find(function (ev) {
    var parsed = parseEventDate(ev.date);
    if (!parsed) return false;
    if (!parsed.hasTime) {
      var evDay = new Date(parsed.date.getFullYear(), parsed.date.getMonth(), parsed.date.getDate());
      return Math.round((evDay - todayDay) / 86400000) >= 0;
    }
    return parsed.date.getTime() - now.getTime() >= -3 * 3600000;
  });
  if (!upcoming) return;

  var parsedUp = parseEventDate(upcoming.date);
  var d = parsedUp.date;
  var hasTime = parsedUp.hasTime;
  var diffMs = d.getTime() - now.getTime();
  var startDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  var dayDiff = Math.round((startDay - todayDay) / 86400000);
  var badgeText = '';

  if (!hasTime) {
    if (dayDiff === 0) badgeText = 'Bugün';
    else if (dayDiff === 1) badgeText = 'Yarın';
    else badgeText = dayDiff + ' gün kaldı';
  } else if (diffMs <= 0) {
    badgeText = 'Canlı';
  } else if (dayDiff === 0) {
    var hrs = Math.floor(diffMs / 3600000);
    var mins = Math.max(1, Math.ceil((diffMs % 3600000) / 60000));
    badgeText = hrs >= 1 ? 'Bugün, ' + hrs + ' sa kaldı' : 'Bugün, ' + mins + ' dk kaldı';
  } else if (dayDiff === 1) {
    badgeText = 'Yarın, ' + fmtTime.format(d);
  } else {
    badgeText = dayDiff + ' gün kaldı';
  }

  function makeEl(tag, cls, text, title) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (title) n.title = title;
    return n;
  }

  if (upcoming.link) {
    slot.href = upcoming.link;
    slot.target = '_blank';
    slot.rel = 'noopener';
  }

  var dateBox = makeEl('span', 'hub-ne-date');
  dateBox.appendChild(makeEl('b', '', String(d.getDate())));
  dateBox.appendChild(makeEl('span', '', fmtMonthShort.format(d)));

  var body = makeEl('span', 'hub-ne-body');
  var kicker = makeEl('span', 'hub-ne-kicker');
  var dot = makeEl('span', 'hub-ne-dot');
  dot.setAttribute('aria-hidden', 'true');
  kicker.appendChild(dot);
  kicker.appendChild(document.createTextNode('Sıradaki etkinlik (' + badgeText + ')'));
  body.appendChild(kicker);
  body.appendChild(makeEl('span', 'hub-ne-title', upcoming.title, upcoming.title));

  var metaParts = [];
  if (hasTime) metaParts.push(fmtTime.format(d));
  if (upcoming.place) metaParts.push(upcoming.place);
  if (metaParts.length) {
    var metaText = metaParts.join(' — ');
    body.appendChild(makeEl('span', 'hub-ne-meta', metaText, metaText));
  }

  var arrow = document.createElementNS(SVG_NS, 'svg');
  arrow.setAttribute('class', 'hub-ne-arrow');
  arrow.setAttribute('viewBox', '0 0 24 24');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.innerHTML = '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>';

  slot.innerHTML = '';
  slot.appendChild(dateBox);
  slot.appendChild(body);
  slot.appendChild(arrow);
  slot.hidden = false;
})();

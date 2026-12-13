/* ESOGÜ E-Spor Kulübü — Linkler (/linkler) Sıradaki Etkinlik Canlı Şeridi (CSP 'self' uyumlu) */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var slot = document.getElementById('hub-next-event');
  if (!slot || typeof EVENTS === 'undefined' || !Array.isArray(EVENTS) || !EVENTS.length) return;

  var now = new Date();
  var fmtMonthShort = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
  var fmtTime = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });

  var sorted = EVENTS.slice().sort(function (a, b) {
    return new Date(a.date) - new Date(b.date);
  });

  var upcoming = sorted.find(function (ev) {
    var t = new Date(ev.date).getTime();
    return !Number.isNaN(t) && t - now.getTime() >= -3 * 3600000;
  });
  if (!upcoming) return;

  var d = new Date(upcoming.date);
  var hasTime = String(upcoming.date).indexOf('T') !== -1;
  var diffMs = d.getTime() - now.getTime();
  var badgeText = '';

  if (diffMs <= 0) {
    badgeText = 'Canlı';
  } else {
    var startDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var dayDiff = Math.round((startDay - todayDay) / 86400000);
    if (dayDiff === 0) {
      var hrs = Math.floor(diffMs / 3600000);
      var mins = Math.max(1, Math.ceil((diffMs % 3600000) / 60000));
      badgeText = hrs >= 1 ? 'Bugün, ' + hrs + ' sa kaldı' : 'Bugün, ' + mins + ' dk kaldı';
    } else if (dayDiff === 1) {
      badgeText = hasTime ? 'Yarın, ' + fmtTime.format(d) : 'Yarın';
    } else {
      badgeText = dayDiff + ' gün kaldı';
    }
  }

  function makeEl(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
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
  body.appendChild(makeEl('span', 'hub-ne-title', upcoming.title));

  var metaParts = [];
  if (hasTime) metaParts.push(fmtTime.format(d));
  if (upcoming.place) metaParts.push(upcoming.place);
  if (metaParts.length) {
    body.appendChild(makeEl('span', 'hub-ne-meta', metaParts.join(' — ')));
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

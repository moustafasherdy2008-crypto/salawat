/*
  © 2026 مصطفي هاني شردي (Mustafa Hany Sherdy) — كل الحقوق محفوظة.
  هذا الملف مِلك صاحبه، ومحمي بملف LICENSE في جذر المستودع.
*/
(function () {
  'use strict';

  var STORE = 'salawat.v1';
  var $ = function (id) { return document.getElementById(id); };

  var CITIES = [
    { id: 'alexandria', name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
    { id: 'cairo', name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
    { id: 'giza', name: 'الجيزة', lat: 30.0131, lng: 31.2089 },
    { id: 'tanta', name: 'طنطا', lat: 30.7865, lng: 31.0004 },
    { id: 'mansoura', name: 'المنصورة', lat: 31.0409, lng: 31.3785 },
    { id: 'damietta', name: 'دمياط', lat: 31.4165, lng: 31.8133 },
    { id: 'portsaid', name: 'بورسعيد', lat: 31.2653, lng: 32.3019 },
    { id: 'ismailia', name: 'الإسماعيلية', lat: 30.5965, lng: 32.2715 },
    { id: 'fayoum', name: 'الفيوم', lat: 29.3084, lng: 30.8428 },
    { id: 'minya', name: 'المنيا', lat: 28.1099, lng: 30.7503 },
    { id: 'asyut', name: 'أسيوط', lat: 27.1809, lng: 31.1837 },
    { id: 'sohag', name: 'سوهاج', lat: 26.5591, lng: 31.6957 },
    { id: 'luxor', name: 'الأقصر', lat: 25.6872, lng: 32.6396 },
    { id: 'aswan', name: 'أسوان', lat: 24.0889, lng: 32.8998 }
  ];

  var PRAYERS = [
    { id: 'fajr', name: 'الفجر' },
    { id: 'dhuhr', name: 'الظهر' },
    { id: 'asr', name: 'العصر' },
    { id: 'maghrib', name: 'المغرب' },
    { id: 'isha', name: 'العشاء' }
  ];

  var ADHKAR = [
    { text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّد', src: '' },
    { text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيد', src: 'رواه البخاري ومسلم' },
    { text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَأَزْوَاجِهِ وَذُرِّيَّتِهِ، كَمَا صَلَّيْتَ عَلَى آلِ إِبْرَاهِيمَ، وَبَارِكْ عَلَى مُحَمَّدٍ وَأَزْوَاجِهِ وَذُرِّيَّتِهِ، كَمَا بَارَكْتَ عَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيد', src: 'رواه البخاري ومسلم' },
    { text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّم', src: '' },
    { text: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', src: '' },
    { text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ النَّبِيِّ الأُمِّيِّ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّم', src: '' }
  ];

  var DAYS_TABLE = 400;

  var state = load();
  var table = null;
  var tableKey = '';
  var nextMs = null;
  var lastPct = 0;

  function defaults() {
    return {
      total: 0,
      day: dayKey(new Date()),
      dayCount: 0,
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      interval: 0,
      quiet: true,
      city: 'alexandria',
      method: 'egypt',
      dhikrCounts: []
    };
  }

  function load() {
    var d = defaults();
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var s = JSON.parse(raw);
        for (var k in d) if (s[k] !== undefined) d[k] = s[k];
        if (!d.prayers) d.prayers = defaults().prayers;
      }
    } catch (e) {}
    return d;
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------- helpers ---------- */
  function dayKey(d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function toAr(n) {
    var map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).replace(/\d/g, function (c) { return map[+c]; });
  }
  function fmtClock(ms) {
    var d = new Date(ms);
    var h = d.getHours();
    var m = d.getMinutes();
    var suffix = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return toAr(h12) + ':' + toAr(m < 10 ? '0' + m : m) + ' ' + suffix;
  }
  function fmtDur(ms) {
    var mins = Math.max(0, Math.round(ms / 60000));
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h > 0 && m > 0) return 'بعد ' + toAr(h) + ' س ' + toAr(m) + ' د';
    if (h > 0) return 'بعد ' + toAr(h) + ' س';
    return 'بعد ' + toAr(m) + ' د';
  }
  function city() {
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].id === state.city) return CITIES[i];
    return CITIES[0];
  }

  /* ---------- prayer table ---------- */
  function getTable() {
    var c = city();
    var key = dayKey(new Date()) + '|' + c.id + '|' + state.method;
    if (table && tableKey === key) return table;
    table = PrayerTimes.buildTable(new Date(), DAYS_TABLE, c.lat, c.lng, state.method);
    tableKey = key;
    return table;
  }

  function isQuiet(ms) {
    if (!state.quiet) return false;
    var h = new Date(ms).getHours();
    return h >= 0 && h < 5;
  }

  function upcoming(now, limit) {
    var list = [];
    var tb = getTable();
    for (var i = 0; i < tb.length && list.length < limit; i++) {
      for (var j = 0; j < PRAYERS.length; j++) {
        var p = PRAYERS[j];
        if (!state.prayers[p.id]) continue;
        var t = tb[i][p.id];
        if (!t || t <= now) continue;
        list.push({ ms: t, label: p.name, kind: 'prayer' });
      }
    }
    if (state.interval > 0) {
      var step = state.interval * 60000;
      var next = Math.ceil((now + 1000) / step) * step;
      for (var k = 0; k < 20 && list.length < limit + 20; k++) {
        var t2 = next + k * step;
        if (!isQuiet(t2)) list.push({ ms: t2, label: 'تذكير', kind: 'interval' });
      }
    }
    list.sort(function (a, b) { return a.ms - b.ms; });
    return list.slice(0, limit);
  }

  /* ---------- counting ---------- */
  function addCount(n) {
    var today = dayKey(new Date());
    if (state.day !== today) { state.day = today; state.dayCount = 0; }
    state.dayCount += n;
    state.total += n;
    save();
    renderCounts();
    renderNext();
    var orb = $('countBtn');
    orb.classList.remove('pulse');
    void orb.offsetWidth;
    orb.classList.add('pulse');
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
  }

  /* ---------- native bridge ---------- */
  function bridge() { return window.AndroidBridge || null; }

  function payload() {
    var b = bridge();
    var tb = getTable();
    var rows = tb.map(function (r) {
      return { d: r.d, fajr: r.fajr, dhuhr: r.dhuhr, asr: r.asr, maghrib: r.maghrib, isha: r.isha };
    });
    return {
      v: 1,
      prayers: state.prayers,
      interval: state.interval,
      quiet: state.quiet,
      quietFrom: 0,
      quietTo: 5,
      city: state.city,
      adhkar: ADHKAR.map(function (a) { return a.text; }),
      table: rows
    };
  }

  function syncNative() {
    var b = bridge();
    if (!b) return;
    try { b.syncSchedule(JSON.stringify(payload())); } catch (e) {}
  }

  function pullNativePending() {
    var b = bridge();
    if (!b) return;
    try {
      var n = parseInt(b.takePending(), 10) || 0;
      if (n > 0) addCount(n);
    } catch (e) {}
  }

  /* ---------- rendering ---------- */
  function renderCounts() {
    var today = dayKey(new Date());
    if (state.day !== today) { state.day = today; state.dayCount = 0; save(); }
    $('orbNum').textContent = toAr(state.dayCount);
    $('statToday').textContent = toAr(state.dayCount);
    $('statTotal').textContent = toAr(state.total);
  }

  function renderNext() {
    var now = Date.now();
    var list = upcoming(now, 1);
    if (!list.length) {
      $('nextName').textContent = 'مفيش';
      $('nextTime').textContent = '—';
      $('countdown').textContent = 'شغّل تذكير من صفحة التذكيرات';
      $('nextBar').style.width = '0%';
      nextMs = null;
      return;
    }
    var item = list[0];
    nextMs = item.ms;
    $('nextName').textContent = item.label;
    $('nextTime').textContent = fmtClock(item.ms);
    $('countdown').textContent = fmtDur(item.ms - now);
    var span = 3 * 3600000;
    if (item.kind === 'prayer') span = 4 * 3600000;
    var pct = 100 - Math.min(100, Math.max(0, ((item.ms - now) / span) * 100));
    $('nextBar').style.width = pct.toFixed(1) + '%';
  }

  function renderPrayerRows() {
    var tb = getTable();
    var today = tb[0];
    var ul = $('prayerRows');
    ul.innerHTML = '';
    PRAYERS.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'row' + (state.prayers[p.id] ? ' on' : '');
      var ms = today[p.id];
      li.innerHTML =
        '<div class="row-main"><span class="row-name">' + p.name + '</span>' +
        '<span class="row-time">' + (ms ? fmtClock(ms) : '—') + '</span></div>' +
        '<label class="switch-row" style="margin:0"><input type="checkbox" data-prayer="' + p.id + '"' +
        (state.prayers[p.id] ? ' checked' : '') + '><i class="switch"></i></label>';
      ul.appendChild(li);
    });
    ul.querySelectorAll('input[data-prayer]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        state.prayers[inp.getAttribute('data-prayer')] = inp.checked;
        save();
        renderPrayerRows();
        renderNext();
        syncNative();
      });
    });
  }

  function renderInterval() {
    var seg = $('intervalSeg');
    seg.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', parseInt(b.getAttribute('data-min'), 10) === state.interval);
    });
  }

  function renderCities() {
    var sel = $('citySelect');
    sel.innerHTML = '';
    CITIES.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.id; o.textContent = c.name;
      if (c.id === state.city) o.selected = true;
      sel.appendChild(o);
    });
  }

  var notifState = 'granted';

  function renderNotify() {
    var b = bridge();
    var el = $('notifyStatus');
    if (b) {
      var st = 'granted';
      try { st = b.notificationState(); } catch (e) {}
      notifState = st;
      if (st === 'granted') {
        el.textContent = 'الإشعارات شغالة، وبتوصلك حتى لو التطبيق مقفول أو الموبايل مقفول، وبدون إنترنت.';
        $('testBtn').textContent = 'جرّب إشعار';
      } else if (st === 'denied') {
        el.textContent = 'الإشعارات مرفوضة من إعدادات الموبايل. افتح إعدادات التطبيق وفعّل الإشعارات.';
        $('testBtn').textContent = 'افتح إعدادات الإشعارات';
      } else {
        el.textContent = 'فعّل الإشعارات عشان التذكيرات توصلك والتطبيق مقفول.';
        $('testBtn').textContent = 'فعّل الإشعارات';
      }
    } else {
      var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (ios) {
        el.textContent = 'الآيفون مش بيسمح للموقع يبعت إشعار وهو مقفول. هنا التذكير بيظهر جوه التطبيق لما تفتحه، والوقت الجاي بيتحسب لك. لو عايز إشعار حقيقي والتطبيق مقفول، استخدم نسخة الأندرويد. وعشان يبقى زي التطبيق على الآيفون: من سفاري اضغط زر المشاركة ← إضافة إلى الشاشة الرئيسية.';
        $('testBtn').textContent = 'وريني شكل التذكير';
      } else {
        el.textContent = 'التذكيرات بتظهر جوه التطبيق، وفي نسخة الأندرويد بتوصلك كإشعار والتطبيق مقفول.';
        $('testBtn').textContent = 'وريني شكل التذكير';
      }
    }
  }

  function renderAdhkar() {
    var wrap = $('adhkarList');
    wrap.innerHTML = '';
    ADHKAR.forEach(function (a, i) {
      var card = document.createElement('div');
      card.className = 'card dhikr';
      var n = state.dhikrCounts[i] || 0;
      card.innerHTML =
        '<p class="dhikr-text">' + a.text + '</p>' +
        (a.src ? '<p class="hadith-src" style="text-align:start;margin-top:10px">' + a.src + '</p>' : '') +
        '<div class="dhikr-foot">' +
          '<span class="dhikr-count">' + (n ? 'قرأتها ' + toAr(n) + ' مرة' : '') + '</span>' +
          '<span class="dhikr-actions">' +
            '<button class="icon-btn" data-copy="' + i + '" aria-label="نسخ">' +
              '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6.5A2.5 2.5 0 0 0 4 5.5v6A2.5 2.5 0 0 0 6.5 14"/></svg>' +
            '</button>' +
            '<button class="dhikr-btn" data-say="' + i + '">صلّيت</button>' +
          '</span>' +
        '</div>';
      wrap.appendChild(card);
    });
    wrap.querySelectorAll('[data-say]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = +btn.getAttribute('data-say');
        state.dhikrCounts[i] = (state.dhikrCounts[i] || 0) + 1;
        save();
        addCount(1);
        renderAdhkar();
      });
    });
    wrap.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = +btn.getAttribute('data-copy');
        var text = ADHKAR[i].text;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { toast('اتنسخت'); }, function () {});
        } else {
          var ta = document.createElement('textarea');
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); toast('اتنسخت'); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    });
  }

  function toast(msg) {
    var el = $('banner');
    var old = el.querySelector('.banner-text').textContent;
    var oldActions = el.querySelector('.banner-actions').style.display;
    el.querySelector('.banner-text').textContent = msg;
    el.querySelector('.banner-actions').style.display = 'none';
    el.hidden = false;
    setTimeout(function () {
      el.querySelector('.banner-text').textContent = old;
      el.querySelector('.banner-actions').style.display = oldActions || '';
      if (!bannerPinned) el.hidden = true;
    }, 1600);
  }

  var bannerPinned = false;

  function showBanner(text) {
    $('bannerText').textContent = text;
    $('banner').hidden = false;
    bannerPinned = true;
  }
  function hideBanner() {
    $('banner').hidden = true;
    bannerPinned = false;
  }

  function renderAll() {
    $('todayLabel').textContent = new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long', day: 'numeric', month: 'long'
    }).format(new Date());
    renderCounts();
    renderPrayerRows();
    renderInterval();
    renderCities();
    renderNotify();
    renderAdhkar();
    renderNext();
  }

  /* ---------- tabs ---------- */
  function switchView(name) {
    ['home', 'reminders', 'adhkar'].forEach(function (v) {
      var el = $('view-' + v);
      if (el) el.hidden = v !== name;
    });
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-view') === name);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- due check while open ---------- */
  function checkDue() {
    if (!nextMs) { renderNext(); return; }
    if (Date.now() >= nextMs) {
      var list = upcoming(Date.now() - 1000, 1);
      var label = list.length ? list[0].label : 'تذكير';
      var text = 'اللهم صل وسلم على نبينا محمد ﷺ';
      showBanner(label === 'تذكير' ? text : 'حان وقت صلاة ' + label + ' — ' + text);
      renderNext();
    }
  }

  /* ---------- wire up ---------- */
  function init() {
    renderAll();

    $('countBtn').addEventListener('click', function () { addCount(1); });

    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { switchView(t.getAttribute('data-view')); });
    });

    $('intervalSeg').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      state.interval = parseInt(b.getAttribute('data-min'), 10);
      save(); renderInterval(); renderNext(); syncNative();
    });

    $('quietToggle').addEventListener('change', function () {
      state.quiet = this.checked; save(); renderNext(); syncNative();
    });

    $('citySelect').addEventListener('change', function () {
      state.city = this.value; save(); table = null; renderPrayerRows(); renderNext(); syncNative();
    });

    $('testBtn').addEventListener('click', function () {
      var b = bridge();
      if (b) {
        if (notifState === 'denied') {
          try { b.openNotificationSettings(); } catch (e) {}
          return;
        }
        try { b.testNotification(); } catch (e) {}
        setTimeout(renderNotify, 600);
      } else {
        showBanner('اللهم صل وسلم على نبينا محمد ﷺ');
      }
    });

    $('bannerDone').addEventListener('click', function () { addCount(1); hideBanner(); });
    $('bannerClose').addEventListener('click', hideBanner);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        pullNativePending();
        renderCounts();
        renderNext();
        syncNative();
      }
    });

    window.addEventListener('nativeResume', function () {
      pullNativePending();
      renderCounts();
      renderNext();
      renderNotify();
      syncNative();
    });

    setTimeout(function () { $('splash').classList.add('hide'); }, 1500);

    pullNativePending();
    syncNative();
    setInterval(function () { checkDue(); }, 15000);
    setInterval(function () { renderNext(); }, 60000);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

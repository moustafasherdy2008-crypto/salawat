/*
  © 2026 مصطفي هاني شردي (Mustafa Hany Sherdy) — كل الحقوق محفوظة.
  هذا الملف مِلك صاحبه، ومحمي بملف LICENSE في جذر المستودع.
*/
/* أوقات الصلاة — حساب محلي بدون إنترنت */
(function (global) {
  'use strict';
  var DEG = Math.PI / 180;
  var dsin = function (d) { return Math.sin(d * DEG); };
  var dcos = function (d) { return Math.cos(d * DEG); };
  var dtan = function (d) { return Math.tan(d * DEG); };
  var darcsin = function (x) { return Math.asin(x) / DEG; };
  var darccos = function (x) { return Math.acos(x) / DEG; };
  var darctan2 = function (y, x) { return Math.atan2(y, x) / DEG; };
  var darccot = function (x) { return Math.atan(1 / x) / DEG; };

  function fixAngle(a) { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; }
  function fixHour(a) { a = a - 24 * Math.floor(a / 24); return a < 0 ? a + 24 : a; }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = fixHour(darctan2(dcos(e) * dsin(L), dcos(L)) / 15);
    var decl = darcsin(dsin(e) * dsin(L));
    var EqT = q / 15 - RA;
    return { declination: decl, equation: EqT };
  }

  // المعاملات الافتراضية: الهيئة المصرية العامة للمساحة
  var METHODS = {
    egypt: { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5, asr: 1 },
    mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17, asr: 1 },
    umm: { name: 'أم القرى', fajr: 18.5, isha: 90, asr: 1 }
  };

  function computeTimes(date, lat, lng, tz, params) {
    var p = params || METHODS.egypt;
    var jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    var riseSet = 0.833;

    function midDay(t) {
      var eqt = sunPosition(jd + t).equation;
      return fixHour(12 - eqt);
    }
    function sunAngleTime(angle, t, ccw) {
      var decl = sunPosition(jd + t).declination;
      var noon = midDay(t);
      var cosArg = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
      if (cosArg > 1 || cosArg < -1) return NaN;
      var t2 = darccos(cosArg) / 15;
      return noon + (ccw ? -t2 : t2);
    }
    function asrTime(factor, t) {
      var decl = sunPosition(jd + t).declination;
      var angle = -darccot(factor + dtan(Math.abs(lat - decl)));
      return sunAngleTime(angle, t, false);
    }

    var t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
    var out = {};
    for (var i = 0; i < 2; i++) {
      out.fajr = sunAngleTime(p.fajr, t.fajr / 24, true);
      out.sunrise = sunAngleTime(riseSet, t.sunrise / 24, true);
      out.dhuhr = midDay(t.dhuhr / 24);
      out.asr = asrTime(p.asr, t.asr / 24);
      out.maghrib = sunAngleTime(riseSet, t.maghrib / 24, false);
      out.isha = p.isha >= 90
        ? out.maghrib + (p.isha - 90) / 60
        : sunAngleTime(p.isha, t.isha / 24, false);
      t = out;
    }
    // تعديل المنطقة الزمنية وخط الطول + دقيقة احتياط للظهر
    var shift = tz - lng / 15;
    var res = {};
    ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
      res[k] = fixHour(out[k] + shift);
    });
    return res;
  }

  var TZ_NAME = 'Africa/Cairo';

  function tzOffsetFor(date) {
    // فرق توقيت القاهرة عن UTC بالساعات في هذا اليوم (يراعي التوقيت الصيفي)
    var probe = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: TZ_NAME, hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).formatToParts(probe);
      var o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      var asUTC = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute, +o.second);
      return (asUTC - probe.getTime()) / 3600000;
    } catch (e) {
      return -probe.getTimezoneOffset() / 60;
    }
  }

  function epochFor(date, hours) {
    // الوقت كاملاً بالمللي ثانية (UTC) من ساعة محلية بالتقويم
    var y = date.getFullYear(), m = date.getMonth(), d = date.getDate();
    var base = Date.UTC(y, m, d) - tzOffsetFor(date) * 3600000;
    return base + Math.round(hours * 3600000);
  }

  function timesForDate(date, lat, lng, methodKey) {
    var p = METHODS[methodKey] || METHODS.egypt;
    return computeTimes(date, lat, lng, tzOffsetFor(date), p);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function hhmm(h) {
    if (isNaN(h)) return '';
    var total = Math.round(h * 60);
    var hh = Math.floor(total / 60) % 24;
    var mm = total % 60;
    return pad(hh) + ':' + pad(mm);
  }

  // جدول أوقات الصلوات لأيام قادمة: [{d:'2026-12-10', fajr:'05:12', ...}]
  function buildTable(startDate, days, lat, lng, methodKey) {
    var rows = [];
    var d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    for (var i = 0; i < days; i++) {
      var cur = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
      var tt = timesForDate(cur, lat, lng, methodKey);
      var row = { d: cur.getFullYear() + '-' + pad(cur.getMonth() + 1) + '-' + pad(cur.getDate()) };
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
        row[k] = isNaN(tt[k]) ? 0 : epochFor(cur, tt[k]);
      });
      rows.push(row);
    }
    return rows;
  }

  var api = {
    METHODS: METHODS,
    tzOffsetFor: tzOffsetFor,
    timesForDate: timesForDate,
    buildTable: buildTable,
    hhmm: hhmm
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.PrayerTimes = api;
})(typeof window !== 'undefined' ? window : globalThis);

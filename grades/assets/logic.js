// Дневник оценок — чистые функции расчёта. Работает и в WebView, и в Node-тестах.
(function (root) {
  'use strict';
  var DEFAULT_THRESHOLDS = { 3: 2.5, 4: 3.5, 5: 4.5 };

  function nums(list) {
    if (!list) return [];
    return list.map(function (g) { return (typeof g === 'number') ? g : g.v; })
               .filter(function (v) { return typeof v === 'number' && v >= 2 && v <= 5; });
  }
  function avg(list) {
    var n = nums(list);
    if (!n.length) return null;
    var s = 0; for (var i = 0; i < n.length; i++) s += n[i];
    return s / n.length;
  }
  function prelimFromAvg(a, thresholds) {
    if (a === null || a === undefined) return null;
    var t = thresholds || DEFAULT_THRESHOLDS;
    if (a >= t[5]) return 5;
    if (a >= t[4]) return 4;
    if (a >= t[3]) return 3;
    return 2;
  }
  function quarterList(subject, q) {
    if (!subject || !subject.quarters) return [];
    return subject.quarters[q] || subject.quarters[String(q)] || [];
  }
  function quarterAvg(subject, q) { return avg(quarterList(subject, q)); }
  function quarterPrelim(subject, q, thresholds) { return prelimFromAvg(quarterAvg(subject, q), thresholds); }

  function yearInfo(subject, settings) {
    settings = settings || {};
    var t = settings.thresholds || DEFAULT_THRESHOLDS;
    var method = settings.yearMethod || 'quarters';
    var quarters = [1, 2, 3, 4].map(function (q) {
      var a = quarterAvg(subject, q);
      return { q: q, avg: a, prelim: prelimFromAvg(a, t), count: nums(quarterList(subject, q)).length };
    });
    var a = null;
    if (method === 'all') {
      var all = [];
      [1, 2, 3, 4].forEach(function (q) { all = all.concat(nums(quarterList(subject, q))); });
      a = avg(all);
    } else {
      var ps = quarters.filter(function (x) { return x.prelim !== null; }).map(function (x) { return x.prelim; });
      a = avg(ps);
    }
    return { avg: a, prelim: prelimFromAvg(a, t), quarters: quarters, method: method };
  }

  // Минимальное число оценок gradeValue, чтобы prelim стал >= target. 0 — уже; null — невозможно.
  function needCount(list, target, gradeValue, thresholds) {
    var t = thresholds || DEFAULT_THRESHOLDS;
    var n = nums(list);
    if (!n.length) {
      // Одна оценка gradeValue сама по себе даёт prelim = gradeValue
      return (gradeValue >= target) ? 1 : null;
    }
    var thr = t[target];
    if (thr === undefined) return null;
    var cur = prelimFromAvg(avg(n), t);
    if (cur >= target) return 0;
    if (gradeValue <= thr) return null;
    var s = 0; for (var i = 0; i < n.length; i++) s += n[i];
    var k = 1;
    while ((s + k * gradeValue) / (n.length + k) < thr) {
      k++;
      if (k > 60) return null;
    }
    return k;
  }

  function needVariants(list, thresholds) {
    var t = thresholds || DEFAULT_THRESHOLDS;
    var n = nums(list);
    if (!n.length) return { current: null, targets: [] };
    var cur = prelimFromAvg(avg(n), t);
    var targets = [];
    var goals = [];
    if (cur < 5) goals.push(cur + 1);
    if (cur < 4) goals.push(5);
    goals.forEach(function (target) {
      var options = [];
      [5, 4, 3].forEach(function (gv) {
        var k = needCount(n, target, gv, t);
        if (k !== null && k > 0) options.push({ grade: gv, count: k, realistic: k <= 6 });
      });
      targets.push({ target: target, options: options });
    });
    return { current: cur, avg: avg(n), targets: targets };
  }

  function downRisk(list, thresholds) {
    var t = thresholds || DEFAULT_THRESHOLDS;
    var n = nums(list);
    if (!n.length) return [];
    var cur = prelimFromAvg(avg(n), t);
    return [2, 3].map(function (gv) {
      var a = avg(n.concat([gv]));
      var p = prelimFromAvg(a, t);
      return { grade: gv, avg: a, prelim: p, drops: p < cur };
    });
  }

  function studentQuarterAvg(student, q) {
    var all = [];
    (student.subjects || []).forEach(function (s) { all = all.concat(nums(quarterList(s, q))); });
    return avg(all);
  }
  function studentRiskSubjects(student, q, thresholds) {
    var t = thresholds || DEFAULT_THRESHOLDS;
    return (student.subjects || []).filter(function (s) {
      var p = quarterPrelim(s, q, t);
      return p !== null && p <= 3;
    }).map(function (s) { return s.name; });
  }
  function fmtAvg(a) {
    if (a === null || a === undefined) return '—';
    return a.toFixed(2).replace('.', ',');
  }
  function pluralGrades(k, gv) {
    var word = gv === 5 ? 'пятёр' : gv === 4 ? 'четвёр' : gv === 3 ? 'тро' : 'дво';
    // пятёрка/пятёрки/пятёрок, четвёрка..., тройка/тройки/троек, двойка...
    if (gv === 5 || gv === 4) {
      if (k === 1) return word + 'ка';
      if (k >= 2 && k <= 4) return word + 'ки';
      return word + 'ок';
    }
    if (k === 1) return word + 'йка';
    if (k >= 2 && k <= 4) return word + 'йки';
    return word + 'ек';
  }

  var api = {
    DEFAULT_THRESHOLDS: DEFAULT_THRESHOLDS, nums: nums, avg: avg,
    prelimFromAvg: prelimFromAvg, quarterList: quarterList,
    quarterAvg: quarterAvg, quarterPrelim: quarterPrelim, yearInfo: yearInfo,
    needCount: needCount, needVariants: needVariants, downRisk: downRisk,
    studentQuarterAvg: studentQuarterAvg, studentRiskSubjects: studentRiskSubjects,
    fmtAvg: fmtAvg, pluralGrades: pluralGrades
  };
  root.GradesLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

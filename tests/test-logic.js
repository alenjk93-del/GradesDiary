const L = require('../grades/assets/logic.js');
const fs = require('fs');
let pass = 0, fail = 0;
function eq(actual, expected, name) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) { pass++; } else { fail++; console.log('FAIL', name, 'got', a, 'want', e); }
}
function near(actual, expected, name) {
  if (actual !== null && Math.abs(actual - expected) < 1e-9) pass++;
  else { fail++; console.log('FAIL', name, 'got', actual, 'want', expected); }
}
// Примеры из макета
near(L.avg([5,4,4,3,5]), 4.20, 'avg math');
eq(L.prelimFromAvg(4.20), 4, 'prelim math');
eq(L.needCount([5,4,4,3,5], 5, 5), 3, 'math to5 by5');
near(L.avg([4,3,4,3]), 3.50, 'avg rus');
eq(L.prelimFromAvg(3.50), 4, 'prelim rus');
eq(L.needCount([4,3,4,3], 5, 5), 8, 'rus to5');
eq(L.downRisk([4,3,4,3]).find(x=>x.grade===3).drops, true, 'rus one 3 drops');
near(L.downRisk([4,3,4,3]).find(x=>x.grade===3).avg, 3.40, 'rus after 3 avg');
eq(L.prelimFromAvg(L.avg([5,5,4,5])), 5, 'lit 5');
eq(L.needCount([3,3,4,3], 4, 5), 1, 'hist to4 by5');
eq(L.needCount([3,3,4,3], 4, 4), 2, 'hist to4 by4');
eq(L.needCount([3,3,4,3], 5, 5), 10, 'hist to5');
eq(L.needCount([4,4,5,4], 5, 5), 2, 'bio to5');
eq(L.needCount([3,4,3,2,4], 4, 5), 1, 'eng to4 by5');
eq(L.needCount([3,4,3,2,4], 4, 4), 3, 'eng to4 by4');
eq(L.needCount([3,4,3,2,4], 5, 5), 13, 'eng to5');
// Невозможное
eq(L.needCount([4,4,4], 5, 4), null, 'to5 by4 impossible');
eq(L.needCount([5,5], 5, 5), 0, 'already 5');
// Пусто
eq(L.avg([]), null, 'avg empty');
eq(L.prelimFromAvg(null), null, 'prelim empty');
eq(L.needVariants([]).targets, [], 'variants empty');
// Пороги
eq(L.prelimFromAvg(4.5), 5, 'thr 4.5');
eq(L.prelimFromAvg(4.49), 4, 'thr 4.49');
eq(L.prelimFromAvg(3.5), 4, 'thr 3.5');
eq(L.prelimFromAvg(2.5), 3, 'thr 2.5');
eq(L.prelimFromAvg(2.49), 2, 'thr 2.49');
// Свои пороги
eq(L.prelimFromAvg(4.6, {3:2.6,4:3.6,5:4.7}), 4, 'custom thresholds');
// Годовая quarters: prelim [4,5] -> 4.5 -> 5
const subj = {name:'X', quarters:{1:[{v:4},{v:4}],2:[{v:5},{v:5}],3:[],4:[]}};
eq(L.yearInfo(subj, {yearMethod:'quarters'}).prelim, 5, 'year quarters');
near(L.yearInfo(subj, {yearMethod:'quarters'}).avg, 4.5, 'year quarters avg');
// Годовая all: [4,4,5,5] -> 4.5 -> 5; другой пример где методы расходятся
const subj2 = {name:'Y', quarters:{1:[{v:5}],2:[{v:3},{v:3},{v:3},{v:3}],3:[],4:[]}};
eq(L.yearInfo(subj2, {yearMethod:'quarters'}).prelim, 4, 'year quarters 5,3 -> 4.0 -> 4');
eq(L.yearInfo(subj2, {yearMethod:'all'}).prelim, 3, 'year all 17/5=3.4 -> 3');
// needVariants структура
const nv = L.needVariants([3,3,4,3]);
eq(nv.current, 3, 'nv current');
eq(nv.targets.map(t=>t.target), [4,5], 'nv targets');
eq(nv.targets[0].options, [{grade:5,count:1,realistic:true},{grade:4,count:2,realistic:true}], 'nv to4 options');
eq(nv.targets[1].options[0].realistic, false, 'nv to5 unrealistic');
// Ученик
const student = {name:'Иванов', subjects:[subj, subj2]};
near(L.studentQuarterAvg(student, 1), 4.333333333333333, 'student q1 avg');
// plural
eq(L.pluralGrades(1,5), 'пятёрка', 'plural 1x5');
eq(L.pluralGrades(2,5), 'пятёрки', 'plural 2x5');
eq(L.pluralGrades(5,5), 'пятёрок', 'plural 5x5');
eq(L.pluralGrades(1,3), 'тройка', 'plural 1x3');
// Связность id в index.html (если файл уже есть)
try {
  const html = fs.readFileSync(__dirname + '/../grades/assets/index.html', 'utf8');
  ['viewClasses','viewStudents','viewStudent','viewSubject','viewSummary','viewSettings','modal','needBlock','quarterTabs'].forEach(id=>{
    if (html.includes('id="'+id+'"')) pass++; else { fail++; console.log('FAIL missing id', id); }
  });
  if (html.includes('logic.js')) pass++; else { fail++; console.log('FAIL logic.js not linked'); }
  if (html.includes('handleAndroidBack')) pass++; else { fail++; console.log('FAIL back handler'); }
} catch(e) { console.log('skip html checks:', e.message); }
console.log(`tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

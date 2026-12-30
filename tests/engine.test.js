/* Checks the numbers in index.html. Run: node tests/engine.test.js */
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = html.match(/\/\* ENGINE-START[\s\S]*?ENGINE-END \*\//)[0];
const E = new Function(src + ';return {parseNum,parseFor,fmt,fmtShop,DIMS,convert,toFraction,toFeetInches,offText,calculate};')();
let n = 0;
const near = (a, b, m) => { n++; assert(Math.abs(a - b) <= Math.abs(b) * 1e-9 + 1e-12, `${m}: got ${a}, want ${b}`); };
const is = (a, b, m) => { n++; assert.strictEqual(a, b, m); };

/* published reference values, typed in independently of the factors in the tool */
for (const [mod, v, from, to, want] of [
  ['length', 1, 'in', 'mm', 25.4], ['length', 1, 'ft', 'm', 0.3048], ['length', 1, 'mm', 'mil', 39.37007874015748], ['length', 100, 'cm', 'ft', 3.280839895013123],
  ['area', 1, 'in2', 'mm2', 645.16], ['area', 1, 'ft2', 'in2', 144], ['area', 1, 'm2', 'ft2', 10.763910416709722], ['area', 1, 'in2', 'cm2', 6.4516],
  ['volume', 1, 'gal', 'L', 3.785411784], ['volume', 1, 'igal', 'L', 4.54609], ['volume', 1, 'in3', 'mL', 16.387064], ['volume', 1, 'ft3', 'L', 28.316846592], ['volume', 1, 'igal', 'gal', 1.2009499255048],
  ['mass', 1, 'lb', 'kg', 0.45359237], ['mass', 1, 'oz', 'g', 28.349523125], ['mass', 1, 'ton', 'kg', 907.18474], ['mass', 1, 't', 'lb', 2204.6226218487757],
  ['force', 1, 'lbf', 'N', 4.4482216152605], ['force', 1, 'kgf', 'N', 9.80665], ['force', 1, 'tonf', 'kN', 8.896443230521], ['force', 16, 'ozf', 'lbf', 1],
  ['torque', 1, 'ftlb', 'Nm', 1.3558179483314004], ['torque', 1, 'inlb', 'Nm', 0.1129848290276167], ['torque', 1, 'ftlb', 'inlb', 12], ['torque', 1, 'kgfm', 'Nm', 9.80665],
  ['pressure', 1, 'psi', 'kPa', 6.894757293168361], ['pressure', 1, 'bar', 'psi', 14.503773773020923], ['pressure', 1, 'ksi', 'MPa', 6.894757293168361], ['pressure', 1, 'kgcm', 'bar', 0.980665],
  ['flow', 1, 'gpm', 'lpm', 3.785411784], ['flow', 1, 'igpm', 'lpm', 4.54609], ['flow', 1, 'cfm', 'lpm', 28.316846592], ['flow', 1, 'lps', 'm3h', 3.6], ['flow', 60, 'lpm', 'lps', 1],
  ['speed', 1, 'mpm', 'fpm', 3.280839895013123], ['speed', 1, 'mph', 'fpm', 88], ['speed', 1, 'ipm', 'mms', 0.42333333333333334], ['speed', 60, 'mpm', 'ms', 1],
  ['power', 1, 'hp', 'W', 745.6998715822702], ['power', 1, 'ps', 'W', 735.49875], ['power', 1, 'kW', 'btuh', 3412.141633127942],
  ['temp', 32, 'F', 'C', 0], ['temp', 212, 'F', 'C', 100], ['temp', -40, 'C', 'F', -40], ['temp', 0, 'C', 'K', 273.15], ['temp', 0, 'K', 'F', -459.67], ['temp', 0, 'F', 'R', 459.67], ['temp', 37, 'C', 'F', 98.6],
]) near(E.convert(mod, from, v)[to], want, `${v} ${from} to ${to}`);

/* every unit converts there and back; every common size is readable */
for (const mod of Object.keys(E.DIMS)) {
  const d = E.DIMS[mod];
  for (const a of d.units) for (const b of d.units) near(E.convert(mod, b.id, E.convert(mod, a.id, 500)[b.id])[a.id], 500, `${mod} ${a.id}/${b.id}`);
  for (const [u, list] of Object.entries(d.sizes)) { n++; assert(d.units.some(x => x.id === u)); for (const t of list) { n++; assert(Number.isFinite(E.parseFor(mod, u, t)), t); } }
}
is(E.convert('temp', 'C', -274), null, 'below absolute zero');

for (const [t, want] of [['1-1/2', 1.5], ['1 1/2', 1.5], ['-1-1/2', -1.5], ['1/8', .125], ['.5', .5], ['5.', 5], ['−40', -40], ['1,500', 1500], ['12,345.5', 12345.5]]) near(E.parseNum(t), want, t);
for (const t of ['1,5', '1,50', '1-', '1-1', '1-1/', '1/0', 'abc', '', '-', '1.2.3', '1e5', '--4']) { n++; assert(Number.isNaN(E.parseNum(t)), 'must refuse ' + t); }
near(E.parseFor('length', 'in', `5' 6-1/2"`), 66.5); near(E.parseFor('length', 'ft', "5' 6"), 5.5); near(E.parseFor('length', 'in', "5'-6 1/2\""), 66.5);
near(E.parseFor('length', 'in', "5' "), 60); near(E.parseFor('length', 'mm', '1"'), 25.4); near(E.parseFor('length', 'in', "-1' 6"), -18);
for (const t of ["5' 6-", "5' x", "'", "5' 6' 7"]) { n++; assert(Number.isNaN(E.parseFor('length', 'in', t)), 'must refuse ' + t); }

is(E.fmt(1 / 3), '0.33333333'); is(E.fmt(3000), '3000'); is(E.fmt(0.0000254), '0.0000254'); is(E.fmt(1e12), '1e12'); is(E.fmt(1.5e-9), '1.5e-9'); is(E.fmt(0), '0');
is(E.fmtShop(206.84271, 2), '206.84'); is(E.fmtShop(0.0020684, 2), '0.002068'); is(E.fmtShop(20684.271, 1), '20684.3'); is(E.fmtShop(-0.01, 1, true), '0'); is(E.fmtShop(100, 2), '100');

is(E.toFraction(1.5, 16).text, '1-1/2'); is(E.toFraction(0.999, 64).text, '1'); is(E.toFraction(-0.25, 64).text, '-1/4'); is(E.toFraction(0.001, 16).text, '0');
is(E.offText(E.toFraction(1.5, 16).off), 'exact'); is(E.offText(E.toFraction(40 / 25.4, 64).off), '0.0033" over'); is(E.offText(E.toFraction(40 / 25.4, 16).off), '0.0123" under');
is(E.toFeetInches(66.5, 16), `5' 6-1/2"`); is(E.toFeetInches(11.999, 16), `1' 0"`); is(E.toFeetInches(-18, 16), `-1' 6"`);

for (const [e, want] of [
  ['2+3×4', 14], ['(2+3)×4', 20], ['2^3^2', 512], ['−2^2', -4], ['2^−1', .5], ['10−4−3', 3], ['200+10%', 220], ['200−10%', 180], ['200×10%', 20], ['50%', .5],
  ['3 1/2+2 3/8', 5.875], ['3 1÷2×2', 7], ['8÷2 1/2', 3.2], ['2π', 2 * Math.PI], ['2(3+4)', 14], ['2√(9', 6], ['√(16)^2', 16], ['(2)(3)', 6],
  ['sin(30)', .5], ['cos(90)', 0], ['tan(45)', 1], ['asin(.5)', 30], ['acos(0)', 90], ['atan(1)', 45], ['0.1+0.2−0.3', 0], ['ans×3', 1], ['2ans', 2 / 3], ['1.5e3+1', 1501], ['2×−3', -6],
]) { const r = E.calculate(e, 1 / 3); n++; assert('value' in r, e + ': ' + JSON.stringify(r)); near(r.value, want, e); }
for (const e of ['1÷0', 'tan(90)', '√(−1)', 'asin(2)', '2+×3', '3 1', '3 1/', '3 1/0', '5)', '()', '2..3', '3 1/2.5', '(−8)^(1÷3)', '9^999', '%']) { n++; assert(E.calculate(e, 0).error, 'must refuse ' + e); }
for (const e of ['', '2+', '√(', '−']) { n++; assert(E.calculate(e, 0).unfinished, e); }
console.log(n + ' checks passed');

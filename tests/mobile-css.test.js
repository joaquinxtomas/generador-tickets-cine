'use strict';
// Regresiones obvias de layout mobile en app.css / index.html (sin navegador).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'app.css'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
// Todo lo que está fuera de @media print.
const screenCss = css.slice(0, css.indexOf('@media print'));

test('viewport meta permite zoom y no usa user-scalable=no', () => {
  const m = html.match(/<meta name="viewport" content="([^"]+)"/);
  assert.ok(m && /width=device-width/.test(m[1]));
  assert.ok(!/user-scalable\s*=\s*no|maximum-scale/.test(m[1]));
});

test('controles de formulario con font-size >= 16px (evita el zoom de iOS)', () => {
  const m = screenCss.match(/input\[type="text"\][^{]*\{[^}]*\}/);
  assert.ok(m, 'no se encontró la regla de controles');
  assert.match(m[0], /font-size:\s*var\(--fs-md\)/);
  assert.match(screenCss, /--fs-md:\s*1rem/);
  assert.ok(!/(input|select)[^{]*\{[^}]*font-size:\s*(1[0-5]px|0\.\d+rem|var\(--fs-(xs|sm)\))/.test(screenCss.replace(/\.adv-field label[^{]*\{[^}]*\}/g, '')));
});

test('date/time tienen min-width:0, width:100% y appearance propia', () => {
  assert.match(screenCss, /input\[type="date"\],[^{]*\{[^}]*width:\s*100%[^}]*min-width:\s*0/s);
  assert.match(screenCss, /input\[type="date"\],\s*input\[type="time"\]\s*\{[^}]*appearance:\s*none/);
});

test('sin márgenes negativos horizontales ni 100vw (desbordan el contenedor)', () => {
  assert.ok(!/margin(-left|-right)?:[^;]*calc\(\s*var\(--s\d\)\s*\*\s*-1\)/.test(screenCss.replace(/margin:\s*calc\(var\(--s2\) \* -1\) 0 0;/, '')));
  assert.ok(!/\b100vw\b/.test(screenCss));
});

test('sin width fijo > 320px fuera de @media print', () => {
  const re = /(?<![-\w])(?:min-)?width:\s*(\d+(?:\.\d+)?)px/g;
  let m;
  while ((m = re.exec(screenCss))) {
    // los @media (min-width: Npx) no entran: el lookbehind exige que no sigan a "(".
    const before = screenCss.slice(Math.max(0, m.index - 1), m.index);
    if (before === '(') continue;
    assert.ok(parseFloat(m[1]) <= 320, 'width fijo grande: ' + m[0]);
  }
});

test('grillas con minmax(0, 1fr) y body sin overflow-x:hidden', () => {
  assert.ok(!/grid-template-columns:\s*1fr\b/.test(screenCss));
  assert.ok(!/(html|body)[^{]*\{[^}]*overflow-x:\s*hidden/.test(screenCss));
});

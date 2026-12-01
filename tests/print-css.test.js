'use strict';
// Revisión estática del CSS de impresión (app.css) contra design/print-sheet.html.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const appCss = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
const design = fs.readFileSync(path.join(ROOT, 'design/print-sheet.html'), 'utf8');

// Devuelve el contenido (balanceando llaves) del primer bloque que empieza con `start`.
function block(src, start) {
  const i = src.indexOf(start);
  assert.ok(i >= 0, 'no se encontró ' + start);
  let depth = 0;
  for (let j = src.indexOf('{', i); j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) return src.slice(src.indexOf('{', i) + 1, j);
  }
  throw new Error('llaves desbalanceadas');
}
const norm = (s) => s.replace(/\s+/g, ' ').trim();
function rule(src, selector) {
  const m = new RegExp('(?:^|[}\\s])' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(src);
  assert.ok(m, 'regla no encontrada: ' + selector);
  return norm(m[1]);
}

const print = block(appCss, '@media print');
const designPrint = block(design, '@media print');

test('print: @page A4 vertical, margin 0', () => {
  assert.match(norm(print), /@page\s*\{\s*size:\s*A4 portrait;\s*margin:\s*0;?\s*\}/);
});

test('print: la UI queda oculta y solo se ve #print-area', () => {
  assert.match(print, /\.app\s*\{\s*display:\s*none\s*!important/);
  assert.match(print, /#print-area\s*\{\s*display:\s*block\s*!important/);
  assert.match(appCss, /#print-area\s*\{\s*display:\s*none;?\s*\}/); // oculto en pantalla
});

test('print: la hoja no fija 297 mm (Safari/iOS agrega márgenes y saldría una página en blanco)', () => {
  const sheet = rule(print, '.sheet');
  assert.match(sheet, /height:\s*auto/);
  assert.doesNotMatch(sheet, /height:\s*var\(--sheet-h\)/);
  assert.match(sheet, /margin:\s*0 auto/);
  assert.match(sheet, /break-inside:\s*avoid/);
  const [, top, bottom] = /padding:\s*([\d.]+)mm 0 ([\d.]+)mm/.exec(sheet).map(Number);
  assert.ok(top >= 4 && bottom >= 4, 'el padding tiene que cubrir las marcas de corte (4 mm)');
  // iOS imprime con márgenes de 12.7 mm (0.5"): quedan 271.6 mm útiles.
  assert.ok(top + 2 * 123 + 6 + bottom <= 297 - 2 * 12.7 - 3, 'el bloque no entra con los márgenes de iOS');
});

test('print: grilla y separación coinciden con design/print-sheet.html', () => {
  const grab = (css, re) => { const m = re.exec(css); return m && norm(m[1]); };
  const gridProps = [
    /grid-template-columns:\s*([^;]+);/,
    /grid-template-rows:\s*([^;]+);/,
    /gap:\s*([^;]+);/,
    /display:\s*(grid);/
  ];
  const mine = rule(print, '.sheet');
  const theirs = rule(design, '.sheet');
  gridProps.forEach((re) => assert.equal(grab(mine, re), grab(theirs, re), String(re)));
  ['--sheet-cols', '--sheet-rows', '--sheet-gap'].forEach((v) => {
    const re = new RegExp(v + ':\\s*([^;]+);');
    assert.equal(grab(print, re), grab(design, re), v);
  });
  assert.match(print, /--sheet-gap:\s*6mm/);
  assert.match(print, /repeat\(var\(--sheet-cols\),\s*49mm\)/);
});

test('print: marcas de corte idénticas al diseño', () => {
  const mine = rule(print, '.sheet__cell::before');
  const theirs = rule(design, '.sheet__cell::before');
  assert.equal(mine, theirs);
});

test('print: print-color-adjust exact', () => {
  assert.match(print, /-webkit-print-color-adjust:\s*exact/);
  assert.match(print, /(^|[^-])print-color-adjust:\s*exact/);
});

test('print: salto de página entre hojas, sin hoja en blanco al final', () => {
  const sheet = rule(print, '.sheet');
  assert.match(sheet, /break-after:\s*page/);
  assert.match(print, /\.sheet:last-child\s*\{\s*break-after:\s*auto/);
});

test('print: sin transform/scale/zoom sobre los tickets ni contenedores del área de impresión', () => {
  assert.doesNotMatch(print, /transform\s*:/);
  assert.doesNotMatch(print, /scale\s*\(/);
  assert.doesNotMatch(print, /zoom\s*:/);
  // Las reglas escaladas (.thumb, .preview-ticket) solo existen dentro de .app, que se oculta en print.
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const appStart = html.indexOf('class="app"');
  const appEnd = html.indexOf('<datalist');
  const printAreaPos = html.indexOf('id="print-area"');
  assert.ok(appStart >= 0 && printAreaPos > appEnd, '#print-area debe estar fuera de .app');
  assert.ok(html.slice(appStart, appEnd).includes('preview-ticket'));
  assert.ok(!html.slice(printAreaPos).includes('preview-ticket'));
});

test('print: el CSS del ticket no se toca desde app.css (sin override de .ticket en print)', () => {
  assert.doesNotMatch(print, /\.ticket\s*\{[^}]*(width|height|font-size|transform)/);
});

test('print: en Safari/iOS (html.webkit-print) se imprime sin la capa térmica, que sale negra', () => {
  assert.match(print, /\.webkit-print \.ticket--thermal::after\s*\{\s*display:\s*none;?\s*\}/);
  const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert.match(js, /classList\.add\('webkit-print'\)/);
});

'use strict';
// Geometría de la hoja A4 (js/sheet-layout.js): posiciones, páginas, marcas, troquelado y nombre del PDF.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SL = require(path.join(ROOT, 'js/sheet-layout.js'));
const EPS = 1e-9;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, (msg || '') + ' ' + a + ' != ' + b);

test('hojas: 0 tickets = 0 hojas; 6 = 1; 7 = 2 (6 + 1); 12 = 2; 13 = 3', () => {
  assert.equal(SL.pageCount(0), 0);
  assert.equal(SL.pageCount(1), 1);
  assert.equal(SL.pageCount(6), 1);
  assert.equal(SL.pageCount(7), 2);
  assert.equal(SL.pageCount(12), 2);
  assert.equal(SL.pageCount(13), 3);
});

test('constantes: grilla 3 x 2, 49 x 123 mm, separación 6 mm', () => {
  assert.equal(SL.TICKET_W_MM, 49);
  assert.equal(SL.TICKET_H_MM, 123);
  assert.equal(SL.COLS, 3);
  assert.equal(SL.ROWS, 2);
  assert.equal(SL.GAP_MM, 6);
  assert.equal(SL.PER_SHEET, 6);
  // centrado: (210 - 159) / 2 y (297 - 252) / 2
  near(SL.ORIGIN_X_MM, 25.5);
  near(SL.ORIGIN_Y_MM, 22.5);
});

test('posiciones: 7 tickets -> página 1 (6 lugares) y página 2 (1 lugar)', () => {
  const s = SL.sheetSlots(7);
  assert.equal(s.length, 7);
  assert.deepEqual(s.map((x) => x.page), [1, 1, 1, 1, 1, 1, 2]);
  const p = (i) => [s[i].xMm, s[i].yMm];
  assert.deepEqual(p(0), [25.5, 22.5]);                    // arriba izquierda
  assert.deepEqual(p(1), [25.5 + 55, 22.5]);               // arriba centro
  assert.deepEqual(p(2), [25.5 + 110, 22.5]);              // arriba derecha
  assert.deepEqual(p(3), [25.5, 22.5 + 129]);              // abajo izquierda
  assert.deepEqual(p(5), [25.5 + 110, 22.5 + 129]);        // abajo derecha
  assert.deepEqual(p(6), [25.5, 22.5]);                    // página 2, lugar 1
  assert.equal(s[6].slot, 0);
  assert.equal(s[6].col, 0);
  assert.equal(s[6].row, 0);
});

test('posiciones: todos los tickets caen dentro de la hoja y con 6 mm entre ellos', () => {
  const s = SL.sheetSlots(12);
  s.forEach((t) => {
    assert.ok(t.xMm >= 0 && t.xMm + t.wMm <= 210, 'x fuera de A4: ' + t.xMm);
    assert.ok(t.yMm >= 0 && t.yMm + t.hMm <= 297, 'y fuera de A4: ' + t.yMm);
  });
  // separación horizontal y vertical entre vecinos de la misma hoja
  near(s[1].xMm - (s[0].xMm + 49), 6, 'gap horizontal');
  near(s[3].yMm - (s[0].yMm + 123), 6, 'gap vertical');
  // los dos bordes externos quedan a la misma distancia de la hoja (centrado)
  near(s[0].xMm, 210 - (s[2].xMm + 49));
  near(s[0].yMm, 297 - (s[3].yMm + 123));
});

test('sheetSlots(0) no devuelve lugares', () => {
  assert.deepEqual(SL.sheetSlots(0), []);
});

test('marcas de corte: 8 trazos de 3 mm, a 1 mm de la esquina, siempre fuera del ticket', () => {
  const x = 25.5, y = 22.5, w = 49, h = 123;
  const segs = SL.cutMarks(x, y, w, h);
  assert.equal(segs.length, 8);
  segs.forEach((s) => {
    const horiz = Math.abs(s.y1 - s.y2) < EPS;
    const vert = Math.abs(s.x1 - s.x2) < EPS;
    assert.ok(horiz !== vert, 'trazo oblicuo');
    if (horiz) {
      assert.ok(s.y1 === y || s.y1 === y + h, 'horizontal fuera de un borde');
      const lo = Math.min(s.x1, s.x2), hi = Math.max(s.x1, s.x2);
      assert.ok(hi <= x - 1 + EPS || lo >= x + w + 1 - EPS, 'marca horizontal dentro del ticket');
      near(hi - lo, 3, 'largo');
    } else {
      assert.ok(s.x1 === x || s.x1 === x + w, 'vertical fuera de un borde');
      const lo = Math.min(s.y1, s.y2), hi = Math.max(s.y1, s.y2);
      assert.ok(hi <= y - 1 + EPS || lo >= y + h + 1 - EPS, 'marca vertical dentro del ticket');
      near(hi - lo, 3, 'largo');
    }
  });
  // 2 marcas por esquina: cada esquina tiene una horizontal y una vertical
  const corners = new Set(segs.map((s) => {
    const cx = s.y1 === s.y2 ? (s.x1 < x ? 'L' : 'R') : (s.x1 === x ? 'L' : 'R');
    const cy = s.y1 === s.y2 ? (s.y1 === y ? 'T' : 'B') : (s.y1 < y ? 'T' : 'B');
    return cx + cy;
  }));
  assert.deepEqual([...corners].sort(), ['LB', 'LT', 'RB', 'RT']);
});

test('troquelado: segmentos de 0.5 mm con huecos de 0.5, sobre los 4 bordes (344 guiones)', () => {
  const x = 25.5, y = 22.5, w = 49, h = 123;
  const segs = SL.perforation(x, y, w, h);
  assert.equal(segs.length, 2 * (49 + 123));
  const onEdge = (s) => {
    if (Math.abs(s.y1 - s.y2) < EPS) return s.y1 === y || s.y1 === y + h;
    if (Math.abs(s.x1 - s.x2) < EPS) return s.x1 === x || s.x1 === x + w;
    return false;
  };
  segs.forEach((s) => {
    assert.ok(onEdge(s), 'guion fuera del borde');
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    near(len, 0.5, 'largo del guion');
  });
  // dentro de cada lado: 49 guiones arriba/abajo y 123 a los costados; el paso es de 1 mm
  const top = segs.filter((s) => s.y1 === y && s.y2 === y);
  assert.equal(top.length, 49);
  near(top[1].x1 - top[0].x1, 1, 'paso');
  near(top[0].x1, x);
  near(top[top.length - 1].x2, x + w - 0.5, 'último guion');
  // el borde derecho sube de arriba a abajo
  const right = segs.filter((s) => s.x1 === x + w && s.x2 === x + w);
  assert.equal(right.length, 123);
});

test('nombre del PDF: tickets-AAAA-MM-DD.pdf con fecha local y ceros', () => {
  assert.equal(SL.pdfFileName(new Date(2026, 0, 5, 12)), 'tickets-2026-01-05.pdf');
  assert.equal(SL.pdfFileName(new Date(2026, 11, 31, 23, 59)), 'tickets-2026-12-31.pdf');
});

test('app.css: el troquelado del CSS usa el mismo grosor, color y guion que la capa PDF', () => {
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  assert.match(css, /\.sheet__cell::after\s*\{/);
  assert.match(css, /stroke-width='0\.15'/);
  assert.match(css, /stroke-dasharray='0\.5 0\.5'/);
  assert.match(css, /stroke='%23bdbdbd'/);
  assert.equal(SL.PERF_WIDTH_MM, 0.15);
  assert.equal(SL.PERF_GRAY, 189);
  assert.equal(SL.MARK_WIDTH_MM, 0.12);
});

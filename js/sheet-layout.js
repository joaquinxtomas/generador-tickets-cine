/* ==========================================================================
   sheet-layout.js: geometría pura de la hoja A4 (sin DOM).
   Misma grilla que app.css (@media print, .sheet): 3 × 2 tickets de 49 × 123 mm,
   separación de 6 mm, centrados en A4 vertical. La usan el PDF (js/pdf-export.js)
   y los tests; las posiciones de la impresión por CSS salen de la misma fórmula.
   Expuesta en window.SheetLayout (y module.exports en Node).
   ========================================================================== */
(function (root) {
  'use strict';

  var TICKET_W = 49, TICKET_H = 123;            // mm
  var COLS = 3, ROWS = 2, GAP = 6;              // grilla y separación (mm)
  var PAGE_W = 210, PAGE_H = 297;               // A4 vertical (mm)
  var PER_SHEET = COLS * ROWS;

  var GRID_W = COLS * TICKET_W + (COLS - 1) * GAP;   // 159
  var GRID_H = ROWS * TICKET_H + (ROWS - 1) * GAP;   // 252
  var ORIGIN_X = (PAGE_W - GRID_W) / 2;              // 25.5
  var ORIGIN_Y = (PAGE_H - GRID_H) / 2;              // 22.5

  // Marcas de corte: 2 trazos por esquina, a 1 mm del borde y de 3 mm de largo.
  var MARK_OFFSET = 1, MARK_ARM = 3, MARK_WIDTH = 0.12;
  // Troquelado: línea punteada de 0.15 mm centrada sobre el borde, guiones de 0.5 con huecos de 0.5.
  var PERF_DASH = 0.5, PERF_GAP = 0.5, PERF_WIDTH = 0.15, PERF_GRAY = 189;   // #bdbdbd

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // Hojas necesarias para n tickets (0 tickets = 0 hojas).
  function pageCount(n) {
    return n > 0 ? Math.ceil(n / PER_SHEET) : 0;
  }

  // Posición de cada ticket: página (1-based), lugar dentro de la hoja y coordenadas de su esquina
  // superior izquierda en mm.
  function sheetSlots(n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var slot = i % PER_SHEET;
      var col = slot % COLS, row = Math.floor(slot / COLS);
      out.push({
        index: i,
        page: Math.floor(i / PER_SHEET) + 1,
        slot: slot,
        col: col,
        row: row,
        xMm: ORIGIN_X + col * (TICKET_W + GAP),
        yMm: ORIGIN_Y + row * (TICKET_H + GAP),
        wMm: TICKET_W,
        hMm: TICKET_H
      });
    }
    return out;
  }

  // Marcas de corte de un ticket en (x, y, w, h), fuera del ticket. Segmentos {x1, y1, x2, y2} en mm.
  function cutMarks(x, y, w, h) {
    var r = x + w, b = y + h;
    var a = MARK_OFFSET, L = MARK_OFFSET + MARK_ARM;
    function H(x1, x2, yy) { return { x1: x1, y1: yy, x2: x2, y2: yy }; }
    function V(xx, y1, y2) { return { x1: xx, y1: y1, x2: xx, y2: y2 }; }
    return [
      H(x - L, x - a, y), V(x, y - L, y - a),     // superior izquierda
      H(r + a, r + L, y), V(r, y - L, y - a),     // superior derecha
      H(x - L, x - a, b), V(x, b + a, b + L),     // inferior izquierda
      H(r + a, r + L, b), V(r, b + a, b + L)      // inferior derecha
    ];
  }

  // Perforado: guiones sobre el borde del ticket, recorriendo los 4 lados desde la esquina
  // superior izquierda (mismo punto de partida que el dasharray del SVG en app.css).
  // Como 49 y 123 son múltiplos de 1 mm, cada lado empieza y termina con un guion entero.
  function perforation(x, y, w, h) {
    var edges = [
      [x, y, x + w, y, w],
      [x + w, y, x + w, y + h, h],
      [x + w, y + h, x, y + h, w],
      [x, y + h, x, y, h]
    ];
    var segs = [];
    edges.forEach(function (e) {
      var len = e[4];
      var dx = Math.sign(e[2] - e[0]), dy = Math.sign(e[3] - e[1]);
      for (var t = 0; t < len - 1e-9; t += PERF_DASH + PERF_GAP) {
        var t2 = Math.min(t + PERF_DASH, len);
        segs.push({
          x1: e[0] + dx * t, y1: e[1] + dy * t,
          x2: e[0] + dx * t2, y2: e[1] + dy * t2
        });
      }
    });
    return segs;
  }

  // Nombre del PDF: tickets-AAAA-MM-DD.pdf (fecha local).
  function pdfFileName(date) {
    var d = date || new Date();
    return 'tickets-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '.pdf';
  }

  var api = {
    TICKET_W_MM: TICKET_W,
    TICKET_H_MM: TICKET_H,
    COLS: COLS,
    ROWS: ROWS,
    GAP_MM: GAP,
    PER_SHEET: PER_SHEET,
    ORIGIN_X_MM: ORIGIN_X,
    ORIGIN_Y_MM: ORIGIN_Y,
    MARK_WIDTH_MM: MARK_WIDTH,
    PERF_WIDTH_MM: PERF_WIDTH,
    PERF_GRAY: PERF_GRAY,
    pageCount: pageCount,
    sheetSlots: sheetSlots,
    cutMarks: cutMarks,
    perforation: perforation,
    pdfFileName: pdfFileName
  };

  root.SheetLayout = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

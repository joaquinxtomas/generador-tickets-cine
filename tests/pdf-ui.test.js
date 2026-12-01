'use strict';
// Descarga del PDF en jsdom. jsPDF y html-to-image se simulan (no hay canvas ni CDN en Node):
// se verifica que se llama a addImage con x, y, w, h correctos, addPage por hoja, marcas y nombre de archivo.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.join(__dirname, '..');
const CANDIDATES = ['jsdom'].concat(process.env.JSDOM_PATH ? [process.env.JSDOM_PATH] : []);
let JSDOM = null, VC = null;
for (const c of CANDIDATES) {
  try { const m = require(c); JSDOM = m.JSDOM; VC = m.VirtualConsole; break; } catch (e) { /* siguiente */ }
}
const skip = JSDOM ? false : 'jsdom no disponible';
const tick = () => new Promise((r) => setTimeout(r, 0));
const SL = require(path.join(ROOT, 'js/sheet-layout.js'));

// Carga la app en jsdom con las librerías simuladas ya presentes (no se pide nada a la red).
async function load(opts) {
  opts = opts || {};
  const errors = [];
  const vc = new VC();
  vc.on('jsdomError', (e) => errors.push(e));
  vc.on('error', (e) => errors.push(e));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<link[^>]+>/g, '');
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  // jsdom se presenta como AppleWebKit: por defecto se simula Chrome (opts.ua para Safari/iOS).
  Object.defineProperty(w.navigator, 'userAgent', { configurable: true, value: opts.ua || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
  const log = { images: [], pages: 1, lines: 0, toCanvas: [], shares: [], downloads: [], opened: [], drawn: [], fades: 0 };
  w.print = () => { w.__printed = (w.__printed || 0) + 1; };
  w.confirm = () => true;

  w.URL.createObjectURL = () => 'blob:mock-' + Math.random().toString(36).slice(2);
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { log.downloads.push({ name: this.download, href: this.href }); };
  w.open = (u) => { log.opened.push(u); return null; };

  class MockPDF {
    constructor(o) { log.opts = o; }
    addPage() { log.pages++; }
    addImage(data, fmt, x, y, wd, ht) { log.images.push({ fmt, x, y, w: wd, h: ht, page: log.pages }); }
    setDrawColor() {}
    setLineWidth() {}
    line() { log.lines++; }
    output() { return new w.Blob(['%PDF-mock'], { type: 'application/pdf' }); }
  }
  const fakeCanvas = () => ({
    width: 1157, height: 2906,
    getContext() {
      const grad = () => ({ addColorStop() {} });
      return {
        getImageData(x, y, ww, hh) { return { data: new Uint8ClampedArray(16), width: ww, height: hh }; },
        putImageData() {},
        drawImage(img, x, y, dw, dh) { log.drawn.push({ img, x, y, w: dw, h: dh }); },
        createRadialGradient() { log.fades++; return grad(); },
        createLinearGradient() { log.fades++; return grad(); },
        save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}
      };
    },
    toDataURL(type) { return 'data:' + type + ';base64,AAAA'; }
  });
  if (!opts.noLibs) {
    w.jspdf = { jsPDF: MockPDF };
    w.htmlToImage = {
      toCanvas(node, o) {
        log.toCanvas.push({ node, opts: o, thermal: node.classList.contains('ticket--thermal') });
        return Promise.resolve(fakeCanvas());
      }
    };
  }
  if (w.document.readyState === 'loading') await new Promise((r) => w.document.addEventListener('DOMContentLoaded', r));
  ['data/cinemas.js', 'js/generator.js', 'js/sheet-layout.js', 'js/pdf-export.js', 'app.js'].forEach((f) => {
    w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  });
  // Texturas del efecto térmico: jsdom no calcula ::after ni carga imágenes.
  w.TicketPdf.noiseUrls = () => ['noise-fine.png', 'noise-coarse.png'];
  w.TicketPdf.loadImage = (u) => Promise.resolve({ src: u });
  return { w, d: w.document, errors, log };
}

function fire(w, el, type) { el.dispatchEvent(new w.Event(type, { bubbles: true })); }
function setVal(w, el, val, types) { el.value = val; (types || ['input']).forEach((t) => fire(w, el, t)); }
const q = (d, s) => d.querySelector(s);

// Espera a que termine la descarga (el botón vuelve a estar habilitado).
async function waitDone(d) {
  const btn = q(d, '#btn-pdf');
  for (let i = 0; i < 500; i++) {
    await tick();
    if (btn.disabled === false && btn.textContent === 'Descargar PDF' && i > 0) return;
  }
  throw new Error('la descarga no terminó');
}

async function addTickets(w, d, n) {
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  for (let i = 0; i < n; i++) q(d, '#btn-add').click();
}

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);

test('PDF: 7 tickets -> 2 páginas, addImage 49 x 123 mm en las posiciones de la hoja', { skip }, async () => {
  const { w, d, log, errors } = await load();
  await addTickets(w, d, 7);
  assert.equal(d.querySelectorAll('#list li').length, 7);
  q(d, '#btn-pdf').click();
  await waitDone(d);

  assert.deepEqual(errors.map(String), []);
  assert.equal(log.images.length, 7);
  assert.equal(log.pages, 2, 'addPage una vez para la hoja 2');
  log.images.forEach((im) => {
    assert.equal(im.fmt, 'JPEG');
    near(im.w, 49);
    near(im.h, 123);
  });
  const at = (i) => [log.images[i].x, log.images[i].y, log.images[i].page];
  assert.deepEqual(at(0), [25.5, 22.5, 1]);
  assert.deepEqual(at(2), [135.5, 22.5, 1]);
  assert.deepEqual(at(3), [25.5, 151.5, 1]);
  assert.deepEqual(at(5), [135.5, 151.5, 1]);
  assert.deepEqual(at(6), [25.5, 22.5, 2]);
  // marcas (8) + troquelado (344 guiones) por cada ticket
  assert.equal(log.lines, 7 * (8 + 2 * (49 + 123)));
  // un render por ticket más el de calentamiento de Safari (descartado)
  assert.equal(log.toCanvas.length, 8);
  // ancho de rasterizado: 49 mm a 600 dpi
  near(Math.round(log.toCanvas[1].opts.pixelRatio * 96), 600);
  assert.equal(log.toCanvas[1].opts.backgroundColor, '#ffffff');
});

test('PDF: nombre tickets-AAAA-MM-DD.pdf y descarga con blob URL', { skip }, async () => {
  const { w, d, log } = await load();
  await addTickets(w, d, 2);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.equal(log.downloads.length, 1);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const expected = 'tickets-' + now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + '.pdf';
  assert.equal(log.downloads[0].name, expected);
  assert.equal(log.downloads[0].name, SL.pdfFileName(now));
  assert.match(log.downloads[0].href, /^blob:/);
  assert.match(q(d, '#pdf-status').textContent, /PDF listo/);
});

test('PDF: con la hoja vacía descarga el ticket actual (1 página, 1 ticket)', { skip }, async () => {
  const { w, d, log } = await load();
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.equal(log.images.length, 1);
  assert.equal(log.pages, 1);
});

test('PDF: sin película no descarga y muestra el error del campo', { skip }, async () => {
  const { d, log } = await load();
  q(d, '#btn-pdf').click();
  await tick();
  assert.equal(log.images.length, 0);
  assert.match(q(d, '#msg').textContent, /película/i);
});

test('PDF: el efecto térmico se respeta (con y sin el toggle)', { skip }, async () => {
  const { w, d, log } = await load();
  await addTickets(w, d, 1);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.ok(log.toCanvas.every((c) => c.thermal), 'térmico encendido');

  q(d, '#f-thermal').checked = false;
  fire(w, q(d, '#f-thermal'), 'change');
  const before = log.toCanvas.length;
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.ok(log.toCanvas.slice(before).every((c) => !c.thermal), 'térmico apagado');
});

test('PDF: el ticket se rasteriza con el markup de la hoja y no queda nada en el DOM al terminar', { skip }, async () => {
  const { w, d, log } = await load();
  await addTickets(w, d, 3);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.equal(d.querySelectorAll('.pdf-stage').length, 0, 'el área temporal se quita');
  const node = log.toCanvas[1].node;
  assert.ok(node.classList.contains('ticket'));
  assert.ok(node.querySelector('[data-field="title"]'));
});

test('PDF: si falta la conexión, muestra el error y el botón vuelve a estar disponible', { skip }, async () => {
  // Sin librerías cargadas, la carga se intenta por <script> y jsdom no la resuelve: se verifica solo el
  // estado de botón y mensaje con un fallo inmediato forzando el nombre de la función cargada.
  const { w, d } = await load({ noLibs: true });
  w.TicketPdf.exportSheets = () => { const e = new Error('x'); e.code = 'LIBS'; return Promise.reject(e); };
  setVal(w, q(d, '#f-movie'), 'Marty');
  q(d, '#btn-pdf').click();
  for (let i = 0; i < 10; i++) await tick();
  assert.match(q(d, '#pdf-status').textContent, /Necesitás conexión/);
  assert.match(q(d, '#pdf-status').textContent, /Imprimir → Guardar como PDF/);
  assert.equal(q(d, '#btn-pdf').disabled, false);
  assert.equal(q(d, '#btn-pdf').textContent, 'Descargar PDF');
});

test('PDF: descarga directa aunque el navegador ofrezca navigator.share (no abre la hoja de compartir)', { skip }, async () => {
  const { w, d, log } = await load();
  Object.defineProperty(w.navigator, 'canShare', { configurable: true, value: () => true });
  Object.defineProperty(w.navigator, 'share', {
    configurable: true,
    value: (data) => { log.shares.push(data); return Promise.resolve(); }
  });
  await addTickets(w, d, 1);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.equal(log.shares.length, 0, 'no usa share');
  assert.equal(log.downloads.length, 1);
});

test('PDF: el botón Imprimir sigue usando window.print (el flujo de siempre)', { skip }, async () => {
  const { w, d } = await load();
  await addTickets(w, d, 6);
  q(d, '#btn-print').click();
  for (let i = 0; i < 5; i++) await tick();
  assert.equal(w.__printed, 1);
  assert.equal(d.querySelectorAll('#print-area .sheet').length, 1);
  assert.equal(q(d, '#btn-print').textContent, 'Imprimir');
});

test('UI: el kicker del encabezado se eliminó y el título es "Generador de tickets"', { skip }, async () => {
  const { d } = await load();
  assert.equal(q(d, '.masthead__kicker'), null);
  assert.equal(q(d, 'h1').textContent, 'Generador de tickets');
  assert.equal(d.title, 'Generador de tickets');
  assert.doesNotMatch(q(d, 'meta[name="description"]').getAttribute('content'), /Cinemark/);
  assert.match(q(d, '.masthead__lede').textContent, /Ya no te dan el ticket impreso/);
});

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

async function waitPrinted(w) {
  for (let i = 0; i < 500; i++) { await tick(); if (w.__printed) return; }
  throw new Error('no se imprimió');
}

test('Imprimir en Safari/iOS con efecto térmico: cada ticket va como imagen y después window.print', { skip }, async () => {
  const { w, d, log } = await load({ ua: IPHONE_UA });
  assert.ok(d.documentElement.classList.contains('webkit-print'));
  await addTickets(w, d, 7);
  q(d, '#btn-print').click();
  await waitPrinted(w);
  assert.equal(log.toCanvas.length, 8, '7 tickets + 1 de calentamiento');
  assert.ok(log.toCanvas.every((c) => c.thermal));
  const cells = d.querySelectorAll('#print-area .sheet__cell');
  assert.equal(cells.length, 7);
  cells.forEach((c) => {
    assert.equal(c.querySelectorAll('img.ticket-img').length, 1);
    assert.equal(c.querySelectorAll('.ticket').length, 0);
  });
  assert.equal(d.querySelectorAll('#print-area .sheet').length, 2);
  assert.equal(q(d, '#btn-print').disabled, false);
  assert.equal(q(d, '#btn-print').textContent, 'Imprimir');
});

test('Imprimir en Safari/iOS: sin efecto térmico no rasteriza; sin conexión imprime igual sin el efecto', { skip }, async () => {
  let { w, d, log } = await load({ ua: IPHONE_UA });
  await addTickets(w, d, 1);
  q(d, '#f-thermal').checked = false;
  fire(w, q(d, '#f-thermal'), 'change');
  q(d, '#btn-print').click();
  await waitPrinted(w);
  assert.equal(log.toCanvas.length, 0);
  assert.equal(d.querySelectorAll('#print-area .ticket').length, 1);

  ({ w, d, log } = await load({ ua: IPHONE_UA }));
  w.TicketPdf.rasterTickets = () => { const e = new Error('x'); e.code = 'LIBS'; return Promise.reject(e); };
  await addTickets(w, d, 1);
  q(d, '#btn-print').click();
  await waitPrinted(w);
  assert.equal(d.querySelectorAll('#print-area .ticket').length, 1, 'queda el ticket HTML (sin capa térmica por CSS)');
  assert.match(q(d, '#pdf-status').textContent, /Sin conexión/);
});

test('PDF: el efecto térmico se pinta en el canvas (Safari no dibuja la capa ::after)', { skip }, async () => {
  const { w, d, log } = await load();
  await addTickets(w, d, 1);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  const ticket = log.toCanvas[log.toCanvas.length - 1].node;
  assert.ok(ticket.classList.contains('ticket--raster'), 'se rasteriza sin la capa CSS');
  // canvas 1157 px = 49 mm: tiles de 9 y 14 mm cubren el ticket entero.
  const fine = log.drawn.filter((c) => c.img.src === 'noise-fine.png');
  const coarse = log.drawn.filter((c) => c.img.src === 'noise-coarse.png');
  near(fine[0].w, 1157 / 49 * 9);
  near(coarse[0].w, 1157 / 49 * 14);
  assert.equal(fine.length, Math.ceil(1157 / fine[0].w) * Math.ceil(2906 / fine[0].w));
  assert.equal(log.fades, 3, 'dos manchas y la banda');
});

test('PDF: sin efecto térmico no se pinta nada; si las texturas fallan el PDF sale igual', { skip }, async () => {
  let { w, d, log } = await load();
  q(d, '#f-thermal').checked = false;
  fire(w, q(d, '#f-thermal'), 'change');
  await addTickets(w, d, 1);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.equal(log.drawn.length, 0);
  assert.equal(log.fades, 0);

  ({ w, d, log } = await load());
  w.TicketPdf.loadImage = () => Promise.reject(new Error('sin red'));
  w.console.warn = () => {};
  await addTickets(w, d, 1);
  q(d, '#btn-pdf').click();
  await waitDone(d);
  assert.equal(log.images.length, 1, 'el PDF se arma igual');
  assert.equal(log.fades, 3, 'queda el desvanecido');
});

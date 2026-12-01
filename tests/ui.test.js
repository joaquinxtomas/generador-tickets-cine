'use strict';
// Test de UI con jsdom. Se saltea si jsdom no está disponible.
// jsdom se busca con require normal (npm install), NODE_PATH, o en la ruta de JSDOM_PATH.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.join(__dirname, '..');
const CANDIDATES = ['jsdom'].concat(process.env.JSDOM_PATH ? [process.env.JSDOM_PATH] : []);
let JSDOM = null;
for (const c of CANDIDATES) {
  try { JSDOM = require(c).JSDOM; break; } catch (e) { /* siguiente */ }
}
const skip = JSDOM ? false : 'jsdom no disponible';
const tick = () => new Promise((r) => setTimeout(r, 0));   // window.print() va tras esperar las fuentes

const INDEX = path.join(ROOT, 'index.html');

// Carga la app en jsdom. opts.storage: 'ok' | 'throw' | { seed }
async function load(opts) {
  opts = opts || {};
  const errors = [];
  const virtualConsole = new (require(JSDOM_PATH()).VirtualConsole)();
  virtualConsole.on('jsdomError', (e) => errors.push(e));
  virtualConsole.on('error', (e) => errors.push(e));
  const dom = new JSDOM(fs.readFileSync(INDEX, 'utf8').replace(/<link[^>]+>/g, ''), {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const w = dom.window;
  // jsdom se presenta como AppleWebKit: por defecto se simula Chrome (opts.ua para Safari/iOS).
  Object.defineProperty(w.navigator, 'userAgent', { configurable: true, value: opts.ua || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
  if (w.document.readyState === 'loading') await new Promise((r) => w.document.addEventListener('DOMContentLoaded', r));
  w.print = () => { w.__printed = (w.__printed || 0) + 1; };
  w.confirm = () => true;
  if (opts.storage === 'throw') {
    const boom = () => { throw new Error('storage broken'); };
    Object.defineProperty(w, 'localStorage', {
      configurable: true,
      get() { return { getItem: boom, setItem: boom, removeItem: boom, clear: boom }; }
    });
  } else if (opts.seed !== undefined) {
    w.localStorage.setItem('tickets-cine.hoja.v1', opts.seed);
  }
  // Ejecutar los scripts de la página en orden (como lo haría el navegador).
  ['data/cinemas.js', 'js/generator.js', 'js/sheet-layout.js', 'js/pdf-export.js', 'app.js'].forEach((f) => {
    try {
      w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    } catch (e) { errors.push(e); }
  });
  return { dom, w, d: w.document, errors };
}
function JSDOM_PATH() {
  for (const c of CANDIDATES) { try { require.resolve(c); return c; } catch (e) { /* */ } }
  return 'jsdom';
}

function fire(w, el, type) { el.dispatchEvent(new w.Event(type, { bubbles: true })); }
function setVal(w, el, val, types) {
  el.value = val;
  (types || ['input']).forEach((t) => fire(w, el, t));
}
const q = (d, s) => d.querySelector(s);
const field = (d, scope, f) => q(d, scope + ' [data-field="' + f + '"]');
const PREV = '#preview-ticket';

test('UI: carga sin errores y renderiza vista previa y 24 cines', { skip }, async () => {
  const { d, errors } = await load();
  assert.deepEqual(errors.map(String), []);
  assert.ok(q(d, PREV + ' .ticket'));
  const opts = d.querySelectorAll('#f-cinema option:not([disabled])');
  assert.equal(opts.length, 24);
  assert.equal(d.querySelector('#f-cinema').value, 'caballito');
  assert.equal(d.querySelectorAll('#adv-grid .adv-field').length, 18);
});

test('UI: la vista previa refleja película, cine, fecha y hora', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  setVal(w, q(d, '#f-date'), '2026-01-22', ['input', 'change']);
  setVal(w, q(d, '#f-time'), '19:40', ['input', 'change']);
  assert.equal(field(d, PREV, 'title').textContent, 'MARTY SUPREMO');
  assert.equal(field(d, PREV, 'show_date').textContent, '22/01/2026');
  assert.equal(field(d, PREV, 'show_time').textContent, '19:40');
  assert.equal(field(d, PREV, 'cinema_name').textContent, 'Caballito');
  assert.equal(field(d, PREV, 'boc').textContent.length, 19);
  assert.equal(field(d, PREV, 'boc').textContent.slice(6, 12), '260122');

  setVal(w, q(d, '#f-cinema'), 'abasto', ['change']);
  assert.equal(field(d, PREV, 'cinema_name').textContent, 'Abasto');
  assert.match(field(d, PREV, 'row').textContent, /^[A-N]$/);
  assert.match(field(d, PREV, 'cuit').textContent, /^30-69345924-5$/);
  assert.equal(field(d, PREV, 'ce').textContent, '600-586');
});

test('UI: sin película muestra "PELICULA" en la vista previa pero no deja agregar', { skip }, async () => {
  const { w, d } = await load();
  assert.equal(field(d, PREV, 'title').textContent, 'PELICULA');
  q(d, '#btn-add').click();
  assert.match(q(d, '#msg').textContent, /película/i);
  assert.equal(d.querySelectorAll('#list li').length, 0);
  void w;
});

test('UI: override de un campo avanzado sobrevive al cambio de película y de cine', { skip }, async () => {
  const { w, d } = await load();
  const price = q(d, '#adv-price');
  setVal(w, price, '$12345.00', ['input']);
  assert.equal(field(d, PREV, 'price').textContent, '$12345.00');
  assert.ok(q(d, '.adv-field[data-field="price"]').classList.contains('is-edited'));
  setVal(w, q(d, '#f-movie'), 'Otra peli');
  setVal(w, q(d, '#f-cinema'), 'dot', ['change']);
  setVal(w, q(d, '#f-time'), '22:30', ['input', 'change']);
  assert.equal(field(d, PREV, 'price').textContent, '$12345.00');
  assert.equal(price.value, '$12345.00');
  assert.match(q(d, '#adv-status').textContent, /1 campo editado/);
  // otros campos no editados siguen automáticos
  assert.equal(field(d, PREV, 'cinema_name').textContent, 'DOT');
});

test('UI: precio escrito sin formato se normaliza al salir del campo', { skip }, async () => {
  const { w, d } = await load();
  const price = q(d, '#adv-price');
  setVal(w, price, '22800');
  fire(w, price, 'blur');
  assert.equal(price.value, '$22800.00');
  assert.equal(field(d, PREV, 'price').textContent, '$22800.00');
});

test('UI: Regenerar borra ediciones manuales y no toca los campos obligatorios', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Mi peli');
  setVal(w, q(d, '#adv-boc'), 'XXXXXXXXXXXXXXXXXXX');
  assert.equal(field(d, PREV, 'boc').textContent, 'XXXXXXXXXXXXXXXXXXX');
  q(d, '#btn-regen').click();
  assert.notEqual(field(d, PREV, 'boc').textContent, 'XXXXXXXXXXXXXXXXXXX');
  assert.equal(field(d, PREV, 'boc').textContent.length, 19);
  assert.ok(!q(d, '.adv-field.is-edited'));
  assert.equal(q(d, '#f-movie').value, 'Mi peli');
  assert.equal(field(d, PREV, 'title').textContent, 'MI PELI');
  assert.equal(q(d, '#f-cinema').value, 'caballito');
});

test('UI: Regenerar sortea valores nuevos (cambia algún campo aleatorio)', { skip }, async () => {
  const { d, w } = await load();
  const snap = () => ['sala', 'row', 'seat', 'trans', 'boc', 'user_id'].map((f) => field(d, PREV, f).textContent).join('|');
  const seen = new Set([snap()]);
  for (let i = 0; i < 5; i++) { q(d, '#btn-regen').click(); seen.add(snap()); }
  assert.ok(seen.size > 1);
  void w;
});

function addTickets(w, d, n, titlePrefix) {
  for (let i = 1; i <= n; i++) {
    setVal(w, q(d, '#f-movie'), (titlePrefix || 'Peli ') + i);
    q(d, '#btn-add').click();
  }
}

test('UI: agregar 7 tickets -> 2 hojas A4 (6 + 1) en el DOM de impresión', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-date'), '2026-03-10', ['input', 'change']);
  addTickets(w, d, 7);
  assert.equal(d.querySelectorAll('#list li').length, 7);
  assert.match(q(d, '#list-summary').textContent, /7 tickets · 2 hojas A4/);
  q(d, '#btn-print').click(); await tick();
  assert.equal(w.__printed, 1);
  const sheets = d.querySelectorAll('#print-area .sheet');
  assert.equal(sheets.length, 2);
  assert.equal(sheets[0].querySelectorAll('.sheet__cell .ticket').length, 6);
  assert.equal(sheets[1].querySelectorAll('.sheet__cell .ticket').length, 1);
  assert.equal(d.querySelectorAll('#print-area .ticket').length, 7);
  assert.ok(q(d, '#print-area .ticket').classList.contains('ticket--thermal'));
});

test('UI: 6 tickets = 1 hoja; 12 = 2 hojas; 13 = 3 hojas', { skip }, async () => {
  const { w, d } = await load();
  addTickets(w, d, 6);
  q(d, '#btn-print').click(); await tick();
  assert.equal(d.querySelectorAll('#print-area .sheet').length, 1);
  addTickets(w, d, 6);
  q(d, '#btn-print').click(); await tick();
  assert.equal(d.querySelectorAll('#print-area .sheet').length, 2);
  addTickets(w, d, 1);
  q(d, '#btn-print').click(); await tick();
  assert.equal(d.querySelectorAll('#print-area .sheet').length, 3);
});

test('UI: imprimir con lista vacía imprime el ticket actual (1 hoja, 1 ticket); sin película no imprime', { skip }, async () => {
  const { w, d } = await load();
  q(d, '#btn-print').click(); await tick();
  assert.equal(w.__printed || 0, 0);
  setVal(w, q(d, '#f-movie'), 'Solo una');
  q(d, '#btn-print').click(); await tick();
  assert.equal(w.__printed, 1);
  assert.equal(d.querySelectorAll('#print-area .sheet').length, 1);
  assert.equal(d.querySelectorAll('#print-area .ticket').length, 1);
});

test('UI: imprimir espera las fuentes térmicas antes de window.print()', { skip }, async () => {
  const { w, d } = await load();
  const asked = [];
  let release;
  const gate = new Promise((r) => { release = r; });
  w.document.fonts = { load: (f) => { asked.push(f); return gate; }, ready: Promise.resolve() };
  setVal(w, q(d, '#f-movie'), 'Solo una');
  q(d, '#btn-print').click(); await tick();
  assert.deepEqual(asked, ['16px ThermalA', '700 16px ThermalA', '16px ThermalB']);
  assert.equal(w.__printed || 0, 0, 'no imprime antes de que carguen las fuentes');
  release(); await tick();
  assert.equal(w.__printed, 1);
});

test('UI: eliminar un ticket actualiza la lista y el almacenamiento', { skip }, async () => {
  const { w, d } = await load();
  addTickets(w, d, 3);
  assert.equal(d.querySelectorAll('#list li').length, 3);
  const btns = d.querySelectorAll('#list [data-remove]');
  btns[1].click();
  assert.equal(d.querySelectorAll('#list li').length, 2);
  const stored = JSON.parse(w.localStorage.getItem('tickets-cine.hoja.v1'));
  assert.equal(stored.length, 2);
  assert.deepEqual(stored.map((i) => i.values.title), ['PELI 1', 'PELI 3']);
  q(d, '#btn-clear').click();
  assert.equal(d.querySelectorAll('#list li').length, 0);
  assert.equal(JSON.parse(w.localStorage.getItem('tickets-cine.hoja.v1')).length, 0);
  assert.ok(q(d, '#btn-clear').hidden);
});

test('UI: la lista persiste en localStorage y se restaura al recargar', { skip }, async () => {
  const a = await load();
  addTickets(a.w, a.d, 2);
  const raw = a.w.localStorage.getItem('tickets-cine.hoja.v1');
  const b = await load({ seed: raw });
  assert.equal(b.d.querySelectorAll('#list li').length, 2);
  assert.deepEqual(b.errors.map(String), []);
});

test('UI: localStorage con basura (JSON inválido, tipos erróneos) no rompe la app', { skip }, async () => {
  for (const seed of ['{no json', '"str"', '123', 'null', '[1,null,{"id":5},{"id":"a","values":null}]']) {
    const { d, errors } = await load({ seed });
    assert.deepEqual(errors.map(String), [], seed);
    assert.equal(d.querySelectorAll('#list li').length, 0, seed);
    assert.ok(q(d, PREV + ' .ticket'));
  }
});

test('UI: localStorage que tira excepciones no rompe la app (carga, agregar, quitar, vaciar)', { skip }, async () => {
  const { w, d, errors } = await load({ storage: 'throw' });
  assert.deepEqual(errors.map(String), []);
  assert.ok(q(d, PREV + ' .ticket'));
  setVal(w, q(d, '#f-movie'), 'Sin storage');
  q(d, '#btn-add').click();
  assert.equal(d.querySelectorAll('#list li').length, 1);
  d.querySelector('#list [data-remove]').click();
  assert.equal(d.querySelectorAll('#list li').length, 0);
  addTickets(w, d, 2);
  q(d, '#btn-clear').click();
  assert.equal(d.querySelectorAll('#list li').length, 0);
});

test('UI: HTML en el título se escapa (sin inyección de <script>/<img>)', { skip }, async () => {
  const { w, d } = await load();
  const evil = '<script>window.__pwn=1</script><img src=x onerror="window.__pwn=2">';
  setVal(w, q(d, '#f-movie'), evil);
  assert.equal(d.querySelectorAll(PREV + ' script, ' + PREV + ' img').length, 0);
  assert.ok(field(d, PREV, 'title').textContent.includes('<SCRIPT>'));
  q(d, '#btn-add').click();
  q(d, '#btn-print').click(); await tick();
  assert.equal(d.querySelectorAll('#list script, #list img, #print-area script, #print-area img').length, 0);
  assert.equal(w.__pwn, undefined);
  assert.ok(q(d, '#msg').textContent.length > 0);
  assert.equal(q(d, '#msg').querySelector('*'), null);
});

test('UI: HTML en campos avanzados (comillas, <b>) también se escapa', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#adv-address'), '<b>"x"</b>');
  setVal(w, q(d, '#adv-cinema_name'), '<i>cine</i>');
  assert.equal(d.querySelectorAll(PREV + ' b, ' + PREV + ' i').length, 0);
  assert.equal(field(d, PREV, 'address').textContent, '<b>"x"</b>');
  assert.equal(field(d, PREV, 'cinema_name').textContent, '<i>cine</i>');
});

test('UI: el efecto térmico se puede desactivar', { skip }, async () => {
  const { w, d } = await load();
  assert.ok(q(d, PREV + ' .ticket').classList.contains('ticket--thermal'));
  const t = q(d, '#f-thermal');
  t.checked = false;
  fire(w, t, 'change');
  assert.ok(!q(d, PREV + ' .ticket').classList.contains('ticket--thermal'));
});

test('UI: fecha inválida bloquea agregar', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'X');
  setVal(w, q(d, '#f-date'), '', ['input', 'change']);
  q(d, '#btn-add').click();
  assert.match(q(d, '#msg').textContent, /fecha|hora/i);
  assert.equal(d.querySelectorAll('#list li').length, 0);
});

test('UI: "Entrada sin cargo" imprime $00.00-Lect y al apagarla vuelven los valores generados', { skip }, async () => {
  const { w, d } = await load();
  const free = q(d, '#f-free');
  const snap = () => field(d, PREV, 'price').textContent + '|' + (field(d, PREV, 'payment') || { textContent: '' }).textContent;
  const before = snap();
  free.checked = true;
  fire(w, free, 'change');
  assert.equal(field(d, PREV, 'price').textContent, '$00.00');
  assert.equal(field(d, PREV, 'payment').textContent, 'Lect');
  assert.equal(q(d, '#adv-price').value, '$00.00');
  assert.equal(q(d, '#adv-payment').value, 'Lect');
  // apagarla sin sortear de nuevo vuelve exactamente a los valores generados
  free.checked = false;
  fire(w, free, 'change');
  assert.equal(snap(), before);
  assert.ok(!q(d, '.adv-field.is-edited'));
  // sobrevive a Sortear de nuevo y a cambios de la función, y se guarda así en la hoja
  free.checked = true;
  fire(w, free, 'change');
  q(d, '#btn-regen').click();
  setVal(w, q(d, '#f-cinema'), 'abasto', ['change']);
  assert.equal(field(d, PREV, 'price').textContent, '$00.00');
  setVal(w, q(d, '#f-movie'), 'Gratis');
  q(d, '#btn-add').click();
  const saved = JSON.parse(w.localStorage.getItem('tickets-cine.hoja.v1'))[0].values;
  assert.equal(saved.price, '$00.00');
  assert.equal(saved.payment, 'Lect');
});

test('UI: editar el precio a mano apaga "Entrada sin cargo"', { skip }, async () => {
  const { w, d } = await load();
  const free = q(d, '#f-free');
  free.checked = true;
  fire(w, free, 'change');
  setVal(w, q(d, '#adv-price'), '$5000.00');
  assert.equal(free.checked, false);
  assert.equal(field(d, PREV, 'price').textContent, '$5000.00');
});

test('UI: un error marca el campo con aria-invalid y se limpia al corregirlo', { skip }, async () => {
  const { w, d } = await load();
  q(d, '#btn-add').click();
  assert.equal(q(d, '#f-movie').getAttribute('aria-invalid'), 'true');
  setVal(w, q(d, '#f-movie'), 'Algo');
  assert.equal(q(d, '#f-movie').getAttribute('aria-invalid'), null);
  assert.equal(q(d, '#msg').textContent, '');
});

test('UI: hojas guardadas con caracteres fuera de ASCII se limpian al cargar (sin glifos faltantes)', { skip }, async () => {
  const a = await load();
  setVal(a.w, q(a.d, '#f-movie'), 'Gratis');
  q(a.d, '#btn-add').click();
  const arr = JSON.parse(a.w.localStorage.getItem('tickets-cine.hoja.v1'));
  arr[0].values.title = 'ÁÉÍ ÑANDÚ ñu';
  arr[0].values.address = 'Av. Rivadavia 5000 – «Caballito» €';
  const b = await load({ seed: JSON.stringify(arr) });
  b.d.querySelector('#btn-print').click(); await tick();
  const txt = b.d.querySelector('#print-area').textContent;
  assert.ok(!/[^\x20-\x7E\u00D1\u00F1\n]/.test(txt), 'caracteres sin glifo: ' + txt.replace(/[\x20-\x7E\u00D1\u00F1\n]/g, ''));
  assert.match(txt, /AEI ÑANDU ñu/);
});

test('UI: editar el medio de pago a mano apaga "Entrada sin cargo"; Sortear de nuevo la deja prendida', { skip }, async () => {
  const { w, d } = await load();
  const free = q(d, '#f-free');
  free.checked = true; fire(w, free, 'change');
  q(d, '#btn-regen').click();
  assert.equal(free.checked, true);
  assert.equal(field(d, PREV, 'price').textContent, '$00.00');
  setVal(w, q(d, '#adv-payment'), 'Efectivo');
  assert.equal(free.checked, false);
  assert.equal(field(d, PREV, 'payment').textContent, 'Efectivo');
});

test('UI: aria-invalid en fecha inválida y foco en el campo; Imprimir con lista vacía no imprime si falta la película', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'X');
  setVal(w, q(d, '#f-date'), '', ['input', 'change']);
  q(d, '#btn-add').click();
  assert.equal(q(d, '#f-date').getAttribute('aria-invalid'), 'true');
  assert.equal(d.activeElement, q(d, '#f-date'));
  q(d, '#btn-print').click(); await tick();
  assert.equal(w.__printed || 0, 0);
});

/* ---------------- ticket compañero: butaca, BOC y Trans siguientes ---------------- */

const storedValues = (w) => JSON.parse(w.localStorage.getItem('tickets-cine.hoja.v1')).map((i) => i.values);
const trans1 = (d) => field(d, PREV, 'trans').textContent.split('/')[0];

test('UI: agregar 3 tickets seguidos: butacas, BOC y Trans correlativos; misma función y compra', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  setVal(w, q(d, '#f-date'), '2026-01-22', ['input', 'change']);
  setVal(w, q(d, '#f-time'), '19:40', ['input', 'change']);
  setVal(w, q(d, '#adv-seat'), '18');
  setVal(w, q(d, '#adv-trans'), '02837306/0002');
  q(d, '#btn-add').click();
  assert.match(q(d, '#msg').textContent, /Siguiente: butaca 19, misma función\./);
  q(d, '#btn-add').click();
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.equal(vals.length, 3);
  assert.deepEqual(vals.map((v) => v.seat), ['18', '19', '20']);
  const last4 = vals.map((v) => +v.boc.slice(-4));
  assert.equal(last4[1], last4[0] + 1);
  assert.equal(last4[2], last4[1] + 1);
  assert.deepEqual(vals.map((v) => v.trans), ['02837306/0002', '02837306/0003', '02837306/0004']);
  assert.ok(vals.every((v) => v.sala === vals[0].sala));
  assert.ok(vals.every((v) => v.purchase_time === vals[0].purchase_time && v.purchase_date === vals[0].purchase_date));
  assert.ok(vals.every((v) => v.user_id === vals[0].user_id && v.payment === vals[0].payment));
  // el formulario ya muestra el ticket siguiente (butaca 01 en la fila siguiente)
  assert.equal(q(d, '#adv-seat').value, '01');
  assert.equal(+q(d, '#adv-row').value, +vals[2].row + 1);
});

// Math.random determinístico de la ventana (secuencia que no se repite en 13 llamadas seguidas).
function seedRandom(w, seed) {
  let i = seed || 1;
  w.Math.random = () => { i += 1; return ((i * 0.6180339887) % 1); };
}

test('UI: cambiar la película después de agregar termina el grupo (se vuelve a sortear)', { skip }, async () => {
  const { w, d } = await load();
  seedRandom(w, 7);
  q(d, '#btn-regen').click();           // sortea con el generador determinístico
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  q(d, '#btn-add').click();
  q(d, '#btn-add').click();
  const before = trans1(d);
  setVal(w, q(d, '#f-movie'), 'Otra peli');
  assert.notEqual(trans1(d), before);
  assert.ok(!q(d, '.adv-field.is-edited'));
});

test('UI: Sortear de nuevo termina el grupo', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  q(d, '#btn-add').click();
  q(d, '#btn-add').click();
  const before = trans1(d);
  q(d, '#btn-regen').click();
  assert.notEqual(trans1(d), before);
  assert.equal(q(d, '#f-movie').value, 'Marty Supremo');
  assert.equal(d.querySelectorAll('#list li').length, 2);
});

test('UI: butaca, BOC y Trans escritos a mano: el compañero parte de los valores agregados', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Marty Supremo');
  setVal(w, q(d, '#adv-seat'), '05');
  setVal(w, q(d, '#adv-boc'), '0249182601221CA0100');
  setVal(w, q(d, '#adv-trans'), '02837306/0100');
  q(d, '#btn-add').click();
  assert.equal(storedValues(w)[0].boc, '0249182601221CA0100');
  assert.equal(field(d, PREV, 'seat').textContent, '06');
  assert.equal(field(d, PREV, 'boc').textContent, '0249182601221CA0101');
  assert.equal(field(d, PREV, 'trans').textContent, '02837306/0101');
  assert.equal(d.querySelectorAll('.adv-field.is-edited').length, 0);
});

/* ---------------- ticket compañero: casos borde ---------------- */

const setFree = (w, d, on) => { const f = q(d, '#f-free'); f.checked = on; fire(w, f, 'change'); };
const prevVals = (d) => ['price', 'payment', 'promo', 'row', 'seat', 'sala', 'boc', 'trans', 'purchase_time', 'purchase_date']
  .reduce((o, k) => { const e = field(d, PREV, k); o[k] = e ? e.textContent : null; return o; }, {});

test('UI: Entrada sin cargo activa al agregar: compañero $00.00-Lect; al apagarla vuelve el sorteo', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Gratis');
  setFree(w, d, true);
  q(d, '#btn-add').click();
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.deepEqual(vals.map((v) => v.price + v.payment), ['$00.00Lect', '$00.00Lect']);
  assert.equal(+vals[1].seat === +vals[0].seat + 1 || vals[1].seat === '01', true);
  assert.equal(q(d, '#f-free').checked, true);
  assert.equal(field(d, PREV, 'price').textContent, '$00.00');
  setFree(w, d, false);
  assert.equal(q(d, '#f-free').checked, false);
  assert.ok(!q(d, '.adv-field.is-edited'));
});

test('UI: Entrada sin cargo prendida después de agregar: compañero gratis, con promo coherente; al apagar vuelve la copiada', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  setVal(w, q(d, '#adv-payment'), 'Visa Credito');
  setVal(w, q(d, '#adv-price'), '$7000.00');
  q(d, '#btn-add').click();
  const copied = prevVals(d);
  assert.equal(copied.price, '$7000.00');
  assert.notEqual(copied.promo, 'cine fan');
  setFree(w, d, true);
  const p = prevVals(d);
  assert.equal(p.price, '$00.00');
  assert.equal(p.payment, 'Lect');
  assert.equal(p.promo, 'cine fan');
  setFree(w, d, false);
  const back = prevVals(d);
  assert.equal(back.price, '$7000.00');
  assert.equal(back.promo, copied.promo);
  setFree(w, d, true);
  q(d, '#btn-add').click();
  assert.equal(storedValues(w)[1].price, '$00.00');
  assert.equal(storedValues(w)[1].payment, 'Lect');
});

test('UI: sala editada a mano con grupo activo gana y se mantiene al agregar de nuevo', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  q(d, '#btn-add').click();
  setVal(w, q(d, '#adv-sala'), '9');
  assert.equal(field(d, PREV, 'sala').textContent, '9');
  q(d, '#btn-add').click();
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.equal(vals[1].sala, '9');
  assert.equal(vals[2].sala, '9');
  assert.equal(field(d, PREV, 'sala').textContent, '9');
});

test('UI: fila editada a mano se consume al agregar: el compañero avanza (sin butaca repetida)', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  setVal(w, q(d, '#adv-row'), '05');
  setVal(w, q(d, '#adv-seat'), '20');
  q(d, '#btn-add').click();
  assert.equal(field(d, PREV, 'row').textContent, '06');
  assert.equal(field(d, PREV, 'seat').textContent, '01');
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.deepEqual(vals.map((v) => v.row + '-' + v.seat), ['05-20', '06-01']);
  assert.equal(field(d, PREV, 'seat').textContent, '02');
  assert.equal(field(d, PREV, 'row').textContent, '06');
});

test('UI: cambiar solo formato o idioma en Avanzado con grupo activo no termina el grupo', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  q(d, '#btn-add').click();
  const before = prevVals(d);
  const fmt = q(d, '#adv-format');
  const other = Array.from(fmt.options).map((o) => o.value).find((v) => v !== fmt.value);
  setVal(w, fmt, other, ['input', 'change']);
  const lang = q(d, '#adv-lang');
  const otherL = Array.from(lang.options).map((o) => o.value).find((v) => v !== lang.value);
  setVal(w, lang, otherL, ['input', 'change']);
  const after = prevVals(d);
  ['seat', 'row', 'sala', 'boc', 'trans', 'purchase_time', 'promo', 'price'].forEach((k) => assert.equal(after[k], before[k], k));
  assert.equal(q(d, '#adv-format').value, other);
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.equal(vals[1].format, other);
  assert.equal(vals[1].lang, otherL);
  assert.equal(vals[1].sala, vals[0].sala);
});

test('UI: fila numérica con butaca 20 pasa a fila+1 butaca 01; fila 99 vuelve a 01; ex-Hoyts J -> K; Z -> A', { skip }, async () => {
  let r = await load();
  setVal(r.w, q(r.d, '#f-movie'), 'Peli');
  setVal(r.w, q(r.d, '#adv-row'), '09');
  setVal(r.w, q(r.d, '#adv-seat'), '20');
  q(r.d, '#btn-add').click();
  assert.equal(q(r.d, '#adv-row').value + '/' + q(r.d, '#adv-seat').value, '10/01');
  assert.match(q(r.d, '#msg').textContent, /fila 10, butaca 01/);

  r = await load();
  setVal(r.w, q(r.d, '#f-movie'), 'Peli');
  setVal(r.w, q(r.d, '#adv-row'), '99');
  setVal(r.w, q(r.d, '#adv-seat'), '20');
  q(r.d, '#btn-add').click();
  assert.equal(q(r.d, '#adv-row').value + '/' + q(r.d, '#adv-seat').value, '01/01');

  r = await load();
  setVal(r.w, q(r.d, '#f-cinema'), 'moreno', ['change']);
  setVal(r.w, q(r.d, '#f-movie'), 'Peli');
  setVal(r.w, q(r.d, '#adv-row'), 'J');
  setVal(r.w, q(r.d, '#adv-seat'), '20');
  q(r.d, '#btn-add').click();
  assert.equal(q(r.d, '#adv-row').value + '/' + q(r.d, '#adv-seat').value, 'K/01');
  setVal(r.w, q(r.d, '#adv-row'), 'Z');
  setVal(r.w, q(r.d, '#adv-seat'), '20');
  q(r.d, '#btn-add').click();
  assert.equal(q(r.d, '#adv-row').value + '/' + q(r.d, '#adv-seat').value, 'A/01');
});

test('UI: BOC sin 4 dígitos finales y Trans sin "/" se copian tal cual al compañero', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  setVal(w, q(d, '#adv-boc'), 'ABC');
  setVal(w, q(d, '#adv-trans'), '12345678');
  q(d, '#btn-add').click();
  assert.equal(field(d, PREV, 'boc').textContent, 'ABC');
  assert.equal(field(d, PREV, 'trans').textContent, '12345678');
  assert.equal(d.querySelectorAll('#list li').length, 1);
});

test('UI: lo agregado y la vista previa no comparten referencia; localStorage guarda lo agregado', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  setVal(w, q(d, '#adv-seat'), '07');
  q(d, '#btn-add').click();
  const saved = JSON.stringify(storedValues(w));
  setVal(w, q(d, '#adv-seat'), '15');
  setVal(w, q(d, '#adv-sala'), '4');
  setVal(w, q(d, '#adv-boc'), '0249182601221CA0999');
  assert.equal(JSON.stringify(storedValues(w)), saved);
  assert.match(q(d, '#list').textContent, /peli/i);
  assert.equal(storedValues(w)[0].seat, '07');
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.equal(vals[0].seat, '07');
  assert.equal(vals[1].seat, '15');
  assert.equal(vals[1].sala, '4');
  // quitar un ticket no altera el compañero en vista previa
  const next = prevVals(d);
  q(d, '[data-remove]').click();
  assert.deepEqual(prevVals(d), next);
});

test('UI: compra y prefijo del BOC (fecha de función) consistentes en el grupo; cambiar la fecha termina el grupo', { skip }, async () => {
  const { w, d } = await load();
  setVal(w, q(d, '#f-movie'), 'Peli');
  setVal(w, q(d, '#f-date'), '2026-01-22', ['input', 'change']);
  setVal(w, q(d, '#f-time'), '19:40', ['input', 'change']);
  q(d, '#btn-add').click();
  q(d, '#btn-add').click();
  const vals = storedValues(w);
  assert.equal(vals[0].boc.slice(0, -4), vals[1].boc.slice(0, -4));
  assert.equal(vals[0].show_date, '22/01/2026');
  assert.ok(vals[0].boc.includes('260122') || vals[0].boc.includes('220126') || vals[0].boc.includes('0122'));
  const pdate = field(d, PREV, 'purchase_date').textContent;
  assert.equal(pdate, vals[0].purchase_date);
  setVal(w, q(d, '#f-date'), '2026-01-23', ['input', 'change']);
  assert.notEqual(field(d, PREV, 'purchase_date').textContent === pdate && field(d, PREV, 'boc').textContent.slice(0, -4), vals[0].boc.slice(0, -4));
  assert.match(field(d, PREV, 'boc').textContent, /0123|230126|260123/);
});

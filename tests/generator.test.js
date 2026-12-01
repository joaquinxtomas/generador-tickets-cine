'use strict';
// node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const G = require('../js/generator.js');

const ROOT = path.join(__dirname, '..');
const CINEMAS = (function () {
  const w = {};
  new Function('window', fs.readFileSync(path.join(ROOT, 'data/cinemas.js'), 'utf8'))(w);
  return w.CINEMAS.cinemas;
})();
const byId = (id) => CINEMAS.find((c) => c.id === id);

// PRNG con semilla (mulberry32)
function seeded(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('normalizeTitle: tildes, ñ, mayúsculas, espacios', () => {
  assert.equal(G.normalizeTitle('El niño y la garza'), 'EL NIÑO Y LA GARZA');
  assert.equal(G.normalizeTitle('  Ámbar   ÉXITO  óperA ü '), 'AMBAR EXITO OPERA U');
  assert.equal(G.normalizeTitle('Ñandú'), 'ÑANDU');
  assert.equal(G.normalizeTitle('abc'), 'ABC');
  assert.equal(G.normalizeTitle(''), '');
  assert.equal(G.normalizeTitle(null), '');
  assert.equal(G.normalizeTitle(undefined), '');
});

test('normalizeTitle: quita caracteres no ASCII (emoji, comillas tipográficas)', () => {
  const r = G.normalizeTitle('Hola 🎬 “mundo”');
  assert.match(r, /^[\x20-\x7E]*$/);
});

function lines(s) { return G.wrapLines(s, 24); }

test('fitTitle: título corto queda igual + versión', () => {
  assert.equal(G.fitTitle('Marty Supremo', 'SUB'), 'MARTY SUPREMO SUB');
  assert.equal(G.fitTitle('Marty Supremo', ''), 'MARTY SUPREMO');
});

test('fitTitle: nunca más de 24 car/línea ni de 2 líneas, versión al final', () => {
  const rng = seeded(42);
  const words = ['LA', 'EL', 'PELICULA', 'AVENTURAS', 'EXTRAORDINARIAS', 'DE', 'UN', 'HEROE', 'IMPOSIBLEMENTE', 'LARGO', 'VOLUMEN', 'CAPITULO', 'FINAL', 'PARTE', 'DOS', 'REGRESO'];
  const versions = ['', 'SUB', 'CAS', 'SUB 3D', 'CAS XD', 'SUB PREMIER', 'CAS COMFORT', 'SUB DBOX'];
  for (let i = 0; i < 400; i++) {
    const n = 1 + Math.floor(rng() * 14);
    const t = Array.from({ length: n }, () => words[Math.floor(rng() * words.length)]).join(' ');
    const v = versions[Math.floor(rng() * versions.length)];
    const out = G.fitTitle(t, v);
    const ls = lines(out);
    assert.ok(ls.length <= 2, `líneas>2 para "${t}" + "${v}" -> "${out}"`);
    ls.forEach((l) => assert.ok(l.length <= 24, `línea >24: "${l}"`));
    if (v) assert.ok(out.endsWith(v), `versión no al final: "${out}"`);
    assert.ok(!out.includes('…') && !out.includes('...'));
    assert.ok(out.length <= 48);
  }
});

test('fitTitle: trunca por palabra completa (sin cortar palabras) y sin "…"', () => {
  const t = 'LA INCREIBLE HISTORIA DE LOS HEROES OLVIDADOS DEL UNIVERSO PARALELO FINAL';
  const out = G.fitTitle(t, 'SUB 3D');
  assert.ok(out.endsWith(' SUB 3D'));
  const body = out.slice(0, -' SUB 3D'.length);
  const orig = t.split(' ');
  const got = body.split(' ');
  assert.deepEqual(got, orig.slice(0, got.length), 'el cuerpo debe ser prefijo de palabras enteras');
  assert.ok(got.length < orig.length);
  assert.ok(!/…|\.\.\./.test(out));
});

test('fitTitle: una sola palabra larguísima se parte pero respeta 2 líneas y versión', () => {
  const long = 'SUPERCALIFRAGILISTICOESPIALIDOSO'.repeat(3); // 96 car
  const out = G.fitTitle(long, 'SUB');
  const ls = lines(out);
  assert.ok(ls.length <= 2);
  ls.forEach((l) => assert.ok(l.length <= 24));
  assert.ok(out.endsWith(' SUB'));
  assert.ok(out.length <= 48);
  // sin versión
  const out2 = G.fitTitle(long, '');
  assert.ok(lines(out2).length <= 2);
  assert.equal(out2.length, 48);
});

test('fitTitle: palabra larga de 30 car (entra en 2 líneas) se mantiene entera con partición', () => {
  const out = G.fitTitle('A'.repeat(30), 'CAS');
  assert.ok(lines(out).length <= 2);
  assert.ok(out.endsWith(' CAS'));
});

test('fitTitle: título vacío', () => {
  assert.equal(G.fitTitle('', ''), '');
  assert.equal(G.fitTitle('', 'SUB'), 'SUB');
  assert.equal(G.fitTitle('   ', 'SUB'), 'SUB');
  assert.equal(G.fitTitle(undefined, undefined), '');
});

test('fitTitle: exactamente 48 car sin versión se conserva', () => {
  const t = 'A'.repeat(23) + ' ' + 'B'.repeat(24);
  assert.equal(t.length, 48);
  assert.equal(G.fitTitle(t, ''), t);
});

test('fitTitleParts: separa título y versión normalizada', () => {
  const p = G.fitTitleParts('Niño', 'sub');
  assert.deepEqual(p, { title: 'NIÑO', version: 'SUB' });
});

test('cleanText: quita diacríticos y deja ASCII imprimible + Ñ/ñ', () => {
  assert.equal(G.cleanText('Agüero'), 'Aguero');
  assert.equal(G.cleanText('Peña, ñandú Ñu'), 'Peña, ñandu Ñu');
  assert.equal(G.cleanText('Hola 🎬 mundo'), 'Hola mundo');
  assert.equal(G.cleanText('100 € / 20 °C'), '100 / 20 C');
  assert.equal(G.cleanText('“comillas” — guión'), 'comillas guion');
  assert.equal(G.cleanText('año ñ'), 'año ñ');   // n + tilde combinante (NFD) -> ñ
  assert.equal(G.cleanText('Ñ́'), 'Ñ');              // Ñ con acento combinante extra: sigue Ñ
  assert.equal(G.cleanText('x'), 'x');       // marcadores internos no se filtran
  assert.equal(G.cleanText(null), '');
});

test('resolveTicket: textos con tildes, emoji o símbolos salen limpios en todos los campos', () => {
  const ov = {
    cinema_name: 'Cinémark Ñuñez 🎬',
    address: 'Av. Güemes 123 °',
    payment: 'Mercado pagó €',
    promo: 'Miércoles ü',
  };
  const t = G.resolveTicket({ movie: 'Ánimas ✓ del niño', cinema: CINEMAS[0], date: '2026-03-10', time: '21:15' }, G.makeRandom(seeded(5)), ov);
  assert.equal(t.cinema_name, 'Cinemark Ñuñez');
  assert.equal(t.address, 'Av. Guemes 123');
  assert.equal(t.payment, 'Mercado pago');
  assert.equal(t.promo, 'miercoles u');
  assert.equal(t.title.split(' ')[0], 'ANIMAS');
  assert.match(t.title, /NIÑO/);
  Object.keys(t).forEach((k) => assert.match(String(t[k]), /^[\x20-\x7EÑñ]*$/, k));
});

test('formatVersion: omite 2D', () => {
  assert.equal(G.formatVersion('SUB', '2D'), 'SUB');
  assert.equal(G.formatVersion('CAS', '3D'), 'CAS 3D');
  assert.equal(G.formatVersion('', '3D'), '3D');
  assert.equal(G.formatVersion('', '2D'), '');
});

/* ---------------- BOC / INCAA ---------------- */

test('buildBoc: reproduce exactamente el BOC real de Caballito', () => {
  const boc = G.buildBoc('024918', new Date(2026, 0, 22, 19, 40), 1, 'CA', 6);
  assert.equal(boc, '0249182601221CA0006');
});

test('buildBoc: reproduce el BOC de Moreno (2025-07-16)', () => {
  assert.equal(G.buildBoc('025178', new Date(2025, 6, 16, 12, 0), 2, 'EA', 6), '0251782507162EA0006');
});

test('buildBoc: largo 19 y formato, con aleatorios', () => {
  const rng = seeded(7);
  for (let i = 0; i < 300; i++) {
    const c = CINEMAS[Math.floor(rng() * CINEMAS.length)];
    const day = 1 + Math.floor(rng() * 27);
    const month = Math.floor(rng() * 12);
    const t = G.resolveTicket(
      { movie: 'X', cinema: c, date: `2026-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, time: '19:40' },
      G.makeRandom(rng), {});
    assert.equal(t.boc.length, 19, t.boc);
    assert.match(t.boc, /^\d{6}\d{6}\d[A-Z]{2}\d{4}$/);
    assert.equal(t.boc.slice(0, 6), t.incaa, 'BOC empieza con el INCAA de la sala');
    assert.equal(t.boc.slice(6, 12), `26${String(month + 1).padStart(2, '0')}${String(day).padStart(2, '0')}`);
  }
});

test('buildBoc: usa la fecha de la FUNCIÓN, no la de compra (función 00:10)', () => {
  const t = G.resolveTicket(
    { movie: 'X', cinema: byId('caballito'), date: '2026-01-22', time: '00:10' },
    G.makeRandom(seeded(1)), {});
  assert.equal(t.boc.slice(6, 12), '260122');
  assert.equal(t.boc.charAt(12), '1'); // 00:10 -> función 1
  assert.equal(t.purchase_date, '21/01/2026');
});

test('functionNumber: tramos horarios', () => {
  assert.equal(G.functionNumber('00:10'), 1);
  assert.equal(G.functionNumber('13:59'), 1);
  assert.equal(G.functionNumber('14:00'), 2);
  assert.equal(G.functionNumber('19:40'), 3);
  assert.equal(G.functionNumber('20:00'), 4);
  assert.equal(G.functionNumber('22:00'), 5);
  assert.equal(G.functionNumber('23:59'), 5);
});

test('rateCode: dos letras', () => {
  assert.equal(G.rateCode(''), 'CA');
  assert.equal(G.rateCode('cine fan'), 'CA');
  assert.equal(G.rateCode('lunes'), 'EA');
});

test('incaaCode: determinístico, 6 dígitos, código conocido', () => {
  const rng = seeded(3);
  for (const c of CINEMAS) {
    for (let room = 1; room <= G.availableFormats(c).length + c.rooms; room++) {
      const a = G.incaaCode(c, room);
      assert.equal(a, G.incaaCode(c, room));
      assert.equal(a.length, 6);
      assert.match(a, /^\d{6}$/);
    }
  }
  assert.equal(G.incaaCode(byId('caballito'), 4), '024918');
  assert.equal(G.incaaCode(byId('caballito'), '4'), '024918');
  assert.notEqual(G.incaaCode(byId('caballito'), 5), '024918');
  assert.equal(G.incaaCode(byId('moreno'), 4), '025178');
  assert.equal(G.incaaCode(byId('palermo'), 10), '025062');
  assert.notEqual(G.incaaCode(byId('abasto'), 1), G.incaaCode(byId('abasto'), 2));
  void rng;
});

/* ---------------- precio ---------------- */

test('formatPrice', () => {
  assert.equal(G.formatPrice(22800), '$22800.00');
  assert.equal(G.formatPrice('22800'), '$22800.00');
  assert.equal(G.formatPrice('$22800.00'), '$22800.00');
  assert.equal(G.formatPrice(22800.4), '$22800.00');
  assert.equal(G.formatPrice(-5), G.formatPrice(0));
  assert.equal(G.formatPrice('abc'), G.formatPrice(0));
});

test('formatPrice(0) coincide con el formato "$00.00" de DESIGN.md', () => {
  assert.equal(G.formatPrice(0), '$00.00');
});

test('normalizePrice', () => {
  assert.equal(G.normalizePrice('22800'), '$22800.00');
  assert.equal(G.normalizePrice('$22800'), '$22800.00');
  assert.equal(G.normalizePrice('22800,00'), '$22800.00');
  assert.equal(G.normalizePrice('22800.5'), '$22800.50');
  assert.equal(G.normalizePrice('22800.00'), '$22800.00');
  assert.equal(G.normalizePrice('0'), '$00.00');
  assert.equal(G.normalizePrice('$00.00'), '$00.00');
  assert.equal(G.normalizePrice('00'), '$00.00');
  assert.equal(G.normalizePrice(''), '');
  assert.equal(G.normalizePrice('gratis'), 'gratis');
});

test('priceLine: precio-medio ≤ 24 car, recorta el medio', () => {
  const r = G.priceLine('$22800.00', 'Mercado pago');
  assert.equal(r.price, '$22800.00');
  assert.ok((r.price + '-' + r.payment).length <= 24);
  const r2 = G.priceLine('$22800.00', 'Un medio de pago larguisimo');
  assert.ok((r2.price + '-' + r2.payment).length <= 24);
  assert.deepEqual(G.priceLine('$00.00', ''), { price: '$00.00', payment: '' });
});

test('precio generado: formato y rango por formato, "Lect" = $00.00 + cine fan', () => {
  const rng = seeded(11);
  for (let i = 0; i < 300; i++) {
    const c = CINEMAS[Math.floor(rng() * CINEMAS.length)];
    const t = G.resolveTicket({ movie: 'X', cinema: c, date: '2026-03-10', time: '18:00' }, G.makeRandom(rng), {});
    if (t.payment === 'Lect') {
      assert.equal(t.price, '$00.00');
      assert.equal(t.promo, 'cine fan');
    } else {
      assert.match(t.price, /^\$\d{5}\.00$/);
      const range = G.PRICE_RANGES[t.format];
      const n = parseInt(t.price.slice(1), 10);
      assert.ok(n >= range[0] - 50 && n <= range[1] + 50, `${t.format} ${t.price}`);
    }
    const pl = G.priceLine(t.price, t.payment);
    assert.ok((pl.price + (pl.payment ? '-' + pl.payment : '')).length <= 24);
  }
});

/* ---------------- fechas y compra ---------------- */

test('fmtDMY / fmtHM / parseShow / dmy<->iso', () => {
  const d = new Date(2026, 0, 5, 9, 7);
  assert.equal(G.fmtDMY(d), '05/01/2026');
  assert.equal(G.fmtHM(d), '09:07');
  assert.equal(G.fmtHM(new Date(2026, 0, 5, 0, 0)), '00:00');
  assert.equal(G.fmtDMY(new Date(2026, 11, 31, 23, 59)), '31/12/2026');
  assert.equal(G.fmtHM(G.parseShow('2026-01-22', '19:40')), '19:40');
  assert.equal(G.parseShow('', '19:40'), null);
  assert.equal(G.parseShow('2026-01-22', ''), null);
  assert.equal(G.parseShow('22/01/2026', '19:40'), null);
  assert.equal(G.dmyToIso('22/01/2026'), '2026-01-22');
  assert.equal(G.isoToDmy('2026-01-22'), '22/01/2026');
  assert.equal(G.dmyToIso('x'), '');
  assert.equal(G.isoToDmy(''), '');
});

function purchaseMinutesBefore(t, date, time) {
  const show = G.parseShow(date, time);
  const [dd, mm, yy] = t.purchase_date.split('/').map(Number);
  const [h, m] = t.purchase_time.split(':').map(Number);
  const p = new Date(yy, mm - 1, dd, h, m);
  return Math.round((show - p) / 60000);
}

test('compra: 5–45 min antes de la función, incluido cruce de medianoche', () => {
  const rng = seeded(99);
  const times = ['00:10', '00:00', '00:44', '00:45', '00:50', '10:00', '23:59'];
  for (let i = 0; i < 400; i++) {
    const time = times[i % times.length];
    const date = i % 3 === 0 ? '2026-03-01' : i % 3 === 1 ? '2026-01-01' : '2024-03-01'; // mes y año nuevo
    const t = G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date, time }, G.makeRandom(rng), {});
    const diff = purchaseMinutesBefore(t, date, time);
    assert.ok(diff >= 5 && diff <= 45, `${date} ${time}: diff ${diff}`);
  }
});

test('compra: función 00:10 -> compra el día anterior', () => {
  const rnd = G.makeRandom(() => 0.5);
  const t = G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date: '2026-03-01', time: '00:10' }, rnd, {});
  assert.equal(t.purchase_date, '28/02/2026');
  assert.match(t.purchase_time, /^23:\d{2}$/);
  assert.equal(t.show_date, '01/03/2026');
  assert.equal(t.show_time, '00:10');
  const t2 = G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date: '2026-01-01', time: '00:10' }, rnd, {});
  assert.equal(t2.purchase_date, '31/12/2025');
});

/* ---------------- resolveTicket ---------------- */

test('fila: letra para ex-Hoyts, número para Cinemark', () => {
  const rng = seeded(5);
  for (let i = 0; i < 300; i++) {
    for (const c of CINEMAS) {
      const t = G.resolveTicket({ movie: 'X', cinema: c, date: '2026-03-10', time: '18:00' }, G.makeRandom(rng), {});
      if (c.origin_brand === 'Hoyts') assert.match(t.row, /^[A-N]$/, c.id);
      else assert.match(t.row, /^(0[1-9]|1[0-5])$/, c.id);
      assert.match(t.seat, /^(0[1-9]|1\d|20)$/);
    }
  }
  // extremos de fracción
  const hi = G.makeRandom(() => 0.9999999);
  const lo = G.makeRandom(() => 0);
  assert.equal(G.resolveTicket({ movie: 'X', cinema: byId('abasto'), date: '2026-03-10', time: '18:00' }, hi, {}).row, 'N');
  assert.equal(G.resolveTicket({ movie: 'X', cinema: byId('abasto'), date: '2026-03-10', time: '18:00' }, lo, {}).row, 'A');
  assert.equal(G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date: '2026-03-10', time: '18:00' }, hi, {}).row, '15');
});

test('sala dentro de 1..rooms (también con fracción extrema)', () => {
  const rng = seeded(13);
  for (const c of CINEMAS) {
    for (let i = 0; i < 100; i++) {
      const t = G.resolveTicket({ movie: 'X', cinema: c, date: '2026-03-10', time: '18:00' }, G.makeRandom(rng), {});
      const s = parseInt(t.sala, 10);
      assert.ok(s >= 1 && s <= c.rooms, `${c.id} sala ${t.sala}`);
    }
    const hi = G.makeRandom(() => 0.9999999);
    assert.equal(G.resolveTicket({ movie: 'X', cinema: c, date: '2026-03-10', time: '18:00' }, hi, {}).sala, String(c.rooms));
  }
});

test('resolveTicket: determinístico con la misma semilla', () => {
  const a = G.resolveTicket({ movie: 'Marty', cinema: byId('dot'), date: '2026-03-10', time: '18:00' }, G.makeRandom(seeded(77)), {});
  const b = G.resolveTicket({ movie: 'Marty', cinema: byId('dot'), date: '2026-03-10', time: '18:00' }, G.makeRandom(seeded(77)), {});
  assert.deepEqual(a, b);
});

test('resolveTicket: override no se pisa y fecha/hora inválida usa fallback sin romper', () => {
  const rnd = G.makeRandom(seeded(2));
  const t = G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date: '2026-03-10', time: '18:00' }, rnd, { sala: '3', price: '$1.00' });
  assert.equal(t.sala, '3');
  assert.equal(t.price, '$1.00');
  const bad = G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date: '', time: '' }, rnd, {});
  assert.equal(bad.boc.length, 19);
});

test('resolveTicket: user_id negativo de 5 dígitos solo con Mercado pago; trans NNNNNNNN/NNNN', () => {
  const rng = seeded(21);
  for (let i = 0; i < 200; i++) {
    const t = G.resolveTicket({ movie: 'X', cinema: byId('caballito'), date: '2026-03-10', time: '18:00' }, G.makeRandom(rng), {});
    assert.match(t.trans, /^\d{8}\/\d{4}$/);
    if (/mercado/i.test(t.payment)) assert.match(t.user_id, /^-\d{5}$/);
    else assert.match(t.user_id, /^\d{4}$/);
    assert.ok(t.user_id.length <= 6);
  }
});

test('resolveTicket: todos los campos son ASCII imprimible y líneas ≤ 24 car', () => {
  const rng = seeded(31);
  for (let i = 0; i < 200; i++) {
    const c = CINEMAS[i % CINEMAS.length];
    const t = G.resolveTicket({ movie: 'Ñandú: la película más ÁGIL del año 2', cinema: c, date: '2026-03-10', time: '21:15' }, G.makeRandom(rng), {});
    Object.keys(t).forEach((k) => assert.match(String(t[k]), /^[\x20-\x7EÑñ]*$/, k));
    ['cinema_name', 'address', 'boc', 'cuit', 'ce'].forEach((k) => assert.ok(t[k].length <= 24, `${k}: ${t[k]}`));
    assert.ok(G.wrapLines(t.title + (t.version ? ' ' + t.version : ''), 24).length <= 2);
  }
});

/* ---------------- datos ---------------- */

test('datos: 24 complejos con campos consistentes', () => {
  assert.equal(CINEMAS.length, 24);
  const ids = new Set();
  for (const c of CINEMAS) {
    assert.ok(!ids.has(c.id), 'id duplicado ' + c.id);
    ids.add(c.id);
    assert.ok(c.name && c.name.length <= 24, `name ${c.id}`);
    assert.ok(c.address && c.address.length <= 24, `address ${c.id}: ${c.address} (${c.address.length})`);
    // la dirección cruda puede traer tildes/ü; lo que se imprime pasa por cleanText
    assert.ok(G.cleanText(c.address).length <= 24, `address limpia ${c.id}`);
    assert.match(c.cuit, /^\d{2}-\d{8}-\d$/, `cuit ${c.id}`);
    assert.match(c.ce, /^\d{3}-\d{3}$/, `ce ${c.id}`);
    assert.ok(Number.isInteger(c.rooms) && c.rooms >= 1, `rooms ${c.id}`);
    assert.ok(c.province, `province ${c.id}`);
    assert.ok(['Cinemark', 'Hoyts'].includes(c.origin_brand), `origin ${c.id}`);
    // consistencia empresa
    if (c.origin_brand === 'Hoyts') { assert.equal(c.cuit, '30-69345924-5'); assert.equal(c.ce, '600-586'); }
    else { assert.equal(c.cuit, '30-68730712-3'); assert.equal(c.ce, '600-416'); }
    Object.entries(c.incaa_codes_by_sala || {}).forEach(([sala, code]) => {
      assert.match(code, /^\d{6}$/);
      assert.ok(+sala >= 1 && +sala <= c.rooms, `incaa sala ${c.id} ${sala}`);
    });
    G.availableFormats(c).forEach((f) => assert.ok(G.FORMAT_ORDER.includes(f)));
  }
});

test('datos: cinemas.json y cinemas.js coinciden', () => {
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cinemas.json'), 'utf8'));
  const list = json.cinemas || json;
  assert.equal(list.length, CINEMAS.length);
  assert.deepEqual(list.map((c) => c.id), CINEMAS.map((c) => c.id));
});

/* ---------------- ticket compañero (butaca, BOC y Trans siguientes) ---------------- */

test('nextSeat: butaca +1 en la misma fila', () => {
  assert.deepEqual(G.nextSeat('06', '07', false), { row: '06', seat: '08' });
  assert.deepEqual(G.nextSeat('06', '19', false), { row: '06', seat: '20' });
  assert.deepEqual(G.nextSeat('06', '01', true), { row: '06', seat: '02' });
});

test('nextSeat: al pasar de 20 vuelve a 01 en la fila siguiente (numérica)', () => {
  assert.deepEqual(G.nextSeat('06', '20', false), { row: '07', seat: '01' });
  assert.deepEqual(G.nextSeat('09', '20', false), { row: '10', seat: '01' });
});

test('nextSeat: fila letra (ex-Hoyts): J -> K al pasar de 20', () => {
  assert.deepEqual(G.nextSeat('J', '20', true), { row: 'K', seat: '01' });
  assert.deepEqual(G.nextSeat('J', '05', true), { row: 'J', seat: '06' });
});

test('nextSeat: bordes razonables (fila 99 vuelve a 01, Z vuelve a A, minúscula se mantiene)', () => {
  assert.deepEqual(G.nextSeat('99', '20', false), { row: '01', seat: '01' });
  assert.deepEqual(G.nextSeat('Z', '20', true), { row: 'A', seat: '01' });
  assert.deepEqual(G.nextSeat('j', '20', true), { row: 'k', seat: '01' });
});

test('nextSeat: butaca no numérica (escrita a mano) se deja igual', () => {
  assert.deepEqual(G.nextSeat('06', 'AB', false), { row: '06', seat: 'AB' });
  assert.deepEqual(G.nextSeat('06', '', false), { row: '06', seat: '' });
});

test('bumpBoc: correlativo de 4 dígitos +1, mismo prefijo', () => {
  assert.equal(G.bumpBoc('0249182601221CA0006'), '0249182601221CA0007');
  assert.equal(G.bumpBoc('0249182601221CA0009'), '0249182601221CA0010');
  assert.equal(G.bumpBoc('0249182601221CA0999'), '0249182601221CA1000');
});

test('bumpBoc: 9999 vuelve a 0001; sin 4 dígitos al final se deja igual', () => {
  assert.equal(G.bumpBoc('0249182601221CA9999'), '0249182601221CA0001');
  assert.equal(G.bumpBoc('SIN-NUMERO'), 'SIN-NUMERO');
});

test('bumpTrans: segunda parte +1 (4 dígitos), misma primera parte', () => {
  assert.equal(G.bumpTrans('02837306/0002'), '02837306/0003');
  assert.equal(G.bumpTrans('02837306/0009'), '02837306/0010');
});

test('bumpTrans: 9999 vuelve a 0001; sin barra se deja igual', () => {
  assert.equal(G.bumpTrans('02837306/9999'), '02837306/0001');
  assert.equal(G.bumpTrans('02837306'), '02837306');
});

test('companionOf: copia función y comprador, cambia solo butaca, BOC y Trans', () => {
  const t = G.resolveTicket(
    { movie: 'Marty Supremo', cinema: byId('caballito'), date: '2026-01-22', time: '19:40' },
    G.makeRandom(seeded(3)),
    { row: '06', seat: '20', boc: '0249182601221CA0006', trans: '02837306/0002' });
  const c = G.companionOf(t);
  assert.equal(c.row, '07');
  assert.equal(c.seat, '01');
  assert.equal(c.boc, '0249182601221CA0007');
  assert.equal(c.trans, '02837306/0003');
  ['sala', 'lang', 'format', 'payment', 'promo', 'price', 'purchase_date', 'purchase_time', 'user_id', 'incaa', 'address', 'cuit', 'ce', 'cinema_name']
    .forEach((k) => assert.equal(c[k], t[k], k));
  assert.equal(Object.keys(c).length, 18);
});

test('companionOf: fila letra (ex-Hoyts) avanza a la letra siguiente', () => {
  const t = G.resolveTicket(
    { movie: 'X', cinema: byId('moreno'), date: '2026-01-22', time: '19:40' },
    G.makeRandom(seeded(4)),
    { row: 'J', seat: '20' });
  assert.equal(G.companionOf(t).row, 'K');
  assert.equal(G.companionOf(t).seat, '01');
});

test('bumpTrans/bumpBoc: correlativos largos no dan la vuelta; sin patrón se dejan iguales', () => {
  assert.equal(G.bumpTrans('12345678/10000'), '12345678/10001');
  assert.equal(G.bumpTrans('12345678/'), '12345678/');
  assert.equal(G.bumpBoc('ABC'), 'ABC');
  assert.equal(G.bumpBoc('X9999'), 'X0001');
});

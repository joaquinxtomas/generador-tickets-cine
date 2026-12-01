/* ==========================================================================
   generator.js: lógica pura del talón (sin DOM).
   Expone window.TicketGen (y module.exports si se carga desde Node para tests).
   Reglas: ver DESIGN.md (formato de campos) y data/RESEARCH.md (BOC, Trans, precios).
   ========================================================================== */
(function (root) {
  'use strict';

  var COLS = 24;            // columnas por línea del título (Font A, DESIGN.md §4)
  var MAX_LINES = 2;        // líneas máximas del título
  var MAX_TOTAL = COLS * MAX_LINES;

  // Formatos que admite el talón (mapeo desde los formatos del JSON del complejo).
  var FORMAT_MAP = {
    '2D': '2D', '3D': '3D', 'XD': 'XD', 'D-BOX': 'DBOX', '4D': '4D',
    'Premier': 'PREMIER', 'Comfort': 'COMFORT'
  };
  var FORMAT_ORDER = ['2D', '3D', 'XD', 'DBOX', '4D', 'PREMIER', 'COMFORT'];

  // Rangos de precio por formato (RESEARCH.md §6, precios generales por complejo).
  var PRICE_RANGES = {
    '2D': [16400, 22000],
    '3D': [21400, 29200],
    'XD': [20200, 30800],
    'DBOX': [24600, 31200],
    '4D': [28800, 31400],
    'PREMIER': [38200, 38200],
    'COMFORT': [21800, 27200]
  };

  // Pares [valor, peso]. Se usan con pickWeighted.
  var LANGS = [['SUB', 3], ['CAS', 2], ['', 1]];
  var PAYMENTS = [
    ['Lect', 1], ['Mercado pago', 3], ['Tarjeta', 2], ['Efectivo', 1],
    ['Debito', 1], ['Credito', 1], ['Naranja X', 1], ['BBVA', 1]
  ];
  var PROMOS = [['', 3], ['lunes', 1], ['miercoles', 1], ['martes', 1], ['club la nacion', 1], ['clarin 365', 1]];

  var HOYTS_ROW_LETTERS = 'ABCDEFGHIJKLMN';

  /* ---------------- utilidades de texto ---------------- */

  // Deja solo lo que la fuente térmica tiene: ASCII imprimible + Ñ/ñ (ver tools/glyphs_*.txt).
  // Quita diacríticos (á→a, ü→u) y descarta el resto (emoji, €, °, comillas tipográficas…).
  // Ñ/ñ se protegen con marcadores de uso privado para que el NFD no las pierda.
  var TOK_N = '', TOK_n = '';
  function cleanText(s) {
    return String(s == null ? '' : s)
      .replace(/[]/g, '')
      .normalize('NFC')
      .replace(/Ñ/g, TOK_N).replace(/ñ/g, TOK_n)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^\x20-\x7E]/g, '')
      .replace(//g, 'Ñ').replace(//g, 'ñ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeTitle(s) {
    return cleanText(s).toUpperCase();
  }

  function pad(n, len) {
    var s = String(Math.abs(Math.trunc(n)));
    while (s.length < len) s = '0' + s;
    return s;
  }

  // Hash FNV-1a de 32 bits: determinístico para (complejo + sala).
  function hash32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  // Divide el texto en líneas de `width` caracteres (envoltura por palabras,
  // corta palabras que no entran), como lo hace el CSS del título.
  function wrapLines(text, width) {
    var words = String(text).split(' ').filter(Boolean);
    var lines = [];
    var cur = '';
    words.forEach(function (w) {
      while (w.length > width) {
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(w.slice(0, width));
        w = w.slice(width);
      }
      if (!cur) cur = w;
      else if (cur.length + 1 + w.length <= width) cur += ' ' + w;
      else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  // Corta por el último espacio que quede dentro de `max`; si no hay, corta en seco.
  function cutAtWord(s, max) {
    if (s.length <= max) return s;
    var idx = s.lastIndexOf(' ', max);
    if (idx > 0) return s.slice(0, idx).trim();
    return s.slice(0, max).trim();
  }

  function dropLastWord(s) {
    var idx = s.lastIndexOf(' ');
    return idx > 0 ? s.slice(0, idx).trim() : '';
  }

  /* ---------------- título y versión ---------------- */

  // "SUB", "CAS 2D", "SUB 3D". El 2D se omite cuando es el formato por defecto.
  function formatVersion(lang, format) {
    var parts = [];
    if (lang) parts.push(normalizeTitle(lang));
    if (format && format !== '2D') parts.push(normalizeTitle(format));
    return parts.join(' ');
  }

  // Título + versión en máximo 2 líneas de 24 caracteres, la versión siempre al final.
  // 1) presupuesto de caracteres (48 - versión - espacio); 2) verifica la envoltura real.
  function fitTitleParts(title, version) {
    var t = normalizeTitle(title);
    var v = normalizeTitle(version);
    var suffix = v ? ' ' + v : '';
    var base = t;
    var max = MAX_TOTAL - suffix.length;
    if (base.length > max) base = cutAtWord(base, max);
    while (base && wrapLines(base + suffix, COLS).length > MAX_LINES) {
      base = dropLastWord(base);
    }
    return { title: base, version: v };
  }

  function fitTitle(title, version) {
    var p = fitTitleParts(title, version);
    return (p.title + (p.version ? ' ' + p.version : '')).trim();
  }

  /* ---------------- precio y línea de precio ---------------- */

  // Formato Cinemark: "$" + entero + "." + 2 decimales, sin separador de miles.
  function formatPrice(value) {
    var n = typeof value === 'number' ? value : parseFloat(String(value).replace(/[$\s]/g, ''));
    if (!isFinite(n) || n < 0) n = 0;
    var whole = Math.round(n);
    return '$' + (whole === 0 ? '00' : String(whole)) + '.00';  // gratis (Lect): "$00.00" (DESIGN.md)
  }

  // Normaliza lo que escribe el usuario ("$22800", "22800,00", "22800.00") al formato del talón.
  function normalizePrice(s) {
    var raw = String(s == null ? '' : s).replace(/[$\s]/g, '');
    var m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(raw);
    if (!m) return String(s == null ? '' : s).trim();
    var cents = m[2] ? (m[2] + '0').slice(0, 2) : '00';
    var whole = parseInt(m[1], 10);
    return '$' + (whole === 0 ? '00' : String(whole)) + '.' + cents;
  }

  // Devuelve {price, payment}: el medio de pago se recorta para que la línea no pase de 24 car.
  function priceLine(price, payment) {
    var p = cleanText(price);
    var m = cleanText(payment);
    if (!m) return { price: p, payment: '' };
    var room = Math.max(0, COLS - p.length - 1);
    return { price: p, payment: m.slice(0, room) };
  }

  function priceFor(format, fraction) {
    var range = PRICE_RANGES[format] || PRICE_RANGES['2D'];
    var n = range[0] + fraction * (range[1] - range[0]);
    return formatPrice(Math.round(n / 100) * 100);
  }

  /* ---------------- BOC, INCAA, función ---------------- */

  // Número de función (1 dígito) según la hora de la función.
  function functionNumber(hhmm) {
    var h = parseInt(String(hhmm).split(':')[0], 10);
    if (h < 14) return 1;
    if (h < 17) return 2;
    if (h < 20) return 3;
    if (h < 22) return 4;
    return 5;
  }

  // Código de tarifa de 2 letras. Heurística: "C" tarifa general, "E" promo por día.
  function rateCode(promo) {
    var p = cleanText(promo).toLowerCase();
    var promoDay = p && p !== 'cine fan';
    return (promoDay ? 'E' : 'C') + 'A';
  }

  // BOC = INCAA sala (6) + AAMMDD de la función (6) + nº función (1) + tarifa (2) + correlativo (4).
  function buildBoc(incaa, showDate, fnNum, rate, correl) {
    var yy = pad(showDate.getFullYear() % 100, 2);
    var mm = pad(showDate.getMonth() + 1, 2);
    var dd = pad(showDate.getDate(), 2);
    return pad(incaa, 6) + yy + mm + dd + String(fnNum) + rate + pad(correl, 4);
  }

  // Código INCAA de la sala: conocido si existe; si no, determinístico (mismo complejo+sala → mismo código).
  function incaaCode(cinema, room) {
    var known = cinema.incaa_codes_by_sala && cinema.incaa_codes_by_sala[String(room)];
    if (known) return String(known);
    var n = 24900 + (hash32(cinema.id + ':' + room) % 79100); // 024900 .. 103999
    return pad(n, 6);
  }

  /* ---------------- complejo ---------------- */

  function roomsOf(cinema) {
    return cinema.rooms || 10;
  }

  // Formatos que el complejo admite y el talón puede imprimir (en orden fijo).
  function availableFormats(cinema) {
    var seen = {};
    (cinema.formats || []).forEach(function (f) {
      var m = FORMAT_MAP[f];
      if (m) seen[m] = true;
    });
    var list = FORMAT_ORDER.filter(function (f) { return seen[f]; });
    if (!list.length) list = ['2D'];
    return list;
  }

  function isHoyts(cinema) {
    return cinema.origin_brand === 'Hoyts';
  }

  function rowFor(cinema, fraction) {
    if (isHoyts(cinema)) return HOYTS_ROW_LETTERS.charAt(Math.floor(fraction * HOYTS_ROW_LETTERS.length));
    return pad(1 + Math.floor(fraction * 15), 2);
  }

  /* ---------------- fechas ---------------- */

  // "2026-01-22" + "19:40" -> Date local, o null si no es válido.
  function parseShow(isoDate, hhmm) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
    var t = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    if (!d || !t) return null;
    var date = new Date(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], 0, 0);
    if (isNaN(date.getTime())) return null;
    return date;
  }

  function fmtDMY(date) {
    return pad(date.getDate(), 2) + '/' + pad(date.getMonth() + 1, 2) + '/' + date.getFullYear();
  }

  function fmtHM(date) {
    return pad(date.getHours(), 2) + ':' + pad(date.getMinutes(), 2);
  }

  // "DD/MM/AAAA" <-> "AAAA-MM-DD" (para los input type=date).
  function dmyToIso(dmy) {
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dmy || ''));
    return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
  }

  function isoToDmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }

  /* ---------------- aleatorio ---------------- */

  function pickWeighted(pairs, fraction) {
    var total = 0;
    pairs.forEach(function (p) { total += p[1]; });
    var target = fraction * total;
    for (var i = 0; i < pairs.length; i++) {
      target -= pairs[i][1];
      if (target < 0) return pairs[i][0];
    }
    return pairs[pairs.length - 1][0];
  }

  // Valores aleatorios en [0, 1). Se guardan para que Regenerar sea el único que los cambia.
  function makeRandom(rng) {
    var r = rng || Math.random;
    return {
      room: r(), row: r(), seat: r(), lang: r(), format: r(), payment: r(),
      promo: r(), price: r(), offset: r(), user: r(), trans: r(), transSeq: r(), correl: r()
    };
  }

  /* ---------------- resolución del ticket ---------------- */

  var TEXT_KEYS = ['cinema_name', 'address', 'payment', 'promo', 'boc', 'trans', 'user_id', 'cuit', 'incaa', 'ce', 'row', 'seat', 'sala', 'price', 'purchase_date', 'purchase_time', 'show_date', 'show_time', 'version', 'lang', 'format'];

  /**
   * Calcula todos los campos del talón.
   * input: { movie, cinema (objeto de cinemas.json), date "YYYY-MM-DD", time "HH:MM" }
   * rnd:   resultado de makeRandom()
   * ov:    campos que el usuario editó a mano (claves = data-field); no se pisan.
   * Devuelve un objeto con todos los valores ya listos para imprimir.
   */
  function resolveTicket(input, rnd, ov) {
    ov = ov || {};
    var c = input.cinema;
    var show = parseShow(input.date, input.time) || new Date(2000, 0, 1, 20, 0);
    function pick(key, fallback) {
      return Object.prototype.hasOwnProperty.call(ov, key) ? ov[key] : fallback;
    }

    var v = {};
    var formats = availableFormats(c);
    v.format = pick('format', pickWeighted(formats.map(function (f) { return [f, f === '2D' ? 3 : 1]; }), rnd.format));
    v.lang = pick('lang', pickWeighted(LANGS, rnd.lang));
    v.sala = pick('sala', String(1 + Math.floor(rnd.room * roomsOf(c))));
    v.cinema_name = pick('cinema_name', c.name);
    v.row = pick('row', rowFor(c, rnd.row));
    v.seat = pick('seat', pad(1 + Math.floor(rnd.seat * 20), 2));
    v.payment = pick('payment', pickWeighted(PAYMENTS, rnd.payment));
    v.promo = pick('promo', v.payment === 'Lect' ? 'cine fan' : pickWeighted(PROMOS, rnd.promo));
    v.price = pick('price', v.payment === 'Lect' ? '$00.00' : priceFor(v.format, rnd.price));

    // Compra: entre 5 y 45 min antes de la función (puede cruzar medianoche).
    var offset = 5 + Math.floor(rnd.offset * 41);
    var purchase = new Date(show.getTime() - offset * 60000);
    v.purchase_date = pick('purchase_date', fmtDMY(purchase));
    v.purchase_time = pick('purchase_time', fmtHM(purchase));

    v.incaa = pick('incaa', incaaCode(c, v.sala));
    v.boc = pick('boc', buildBoc(v.incaa, show, functionNumber(fmtHM(show)), rateCode(v.promo), 1 + Math.floor(rnd.correl * 300)));

    v.trans = pick('trans',
      pad(1000000 + Math.floor(rnd.trans * 28999999), 8) + '/' + pad(1 + Math.floor(rnd.transSeq * 9998), 4));
    var isMP = /mercado\s*pago/i.test(v.payment);
    v.user_id = pick('user_id', isMP
      ? String(-(10000 + Math.floor(rnd.user * 89999)))   // venta web: negativo de 5 dígitos
      : String(1000 + Math.floor(rnd.user * 8999)));

    v.address = pick('address', c.address);
    v.cuit = pick('cuit', c.cuit);
    v.ce = pick('ce', c.ce);

    v.show_date = fmtDMY(show);
    v.show_time = fmtHM(show);
    v.version = formatVersion(v.lang, v.format);
    var parts = fitTitleParts(input.movie, v.version);
    v.title = parts.title;
    v.version = parts.version;

    // Limpieza: solo ASCII, como lo imprime la térmica.
    TEXT_KEYS.forEach(function (k) { v[k] = cleanText(v[k]); });
    v.promo = cleanText(v.promo).toLowerCase();
    v.price = cleanText(v.price);
    v.address = cleanText(v.address);
    v.boc = cleanText(v.boc).toUpperCase();
    return v;
  }

  /* ---------------- ticket "compañero" (misma función, butaca siguiente) ---------------- */

  // Fila siguiente: numérica (01..99, vuelve a 01 después de 99) o letra (A..Z, vuelve a A después de Z).
  // Si la fila no es de la clase que indica rowIsLetter, se deja igual.
  function nextRow(row, rowIsLetter) {
    var r = String(row == null ? '' : row);
    if (rowIsLetter) {
      if (!/^[A-Za-z]$/.test(r)) return r;
      var lower = r === r.toLowerCase();
      var base = lower ? 'a' : 'A';
      var code = r.toUpperCase().charCodeAt(0) - 65;
      return String.fromCharCode(base.charCodeAt(0) + (code + 1) % 26);
    }
    if (!/^\d+$/.test(r)) return r;
    var n = parseInt(r, 10);
    return pad(n >= 99 ? 1 : n + 1, r.length);
  }

  // Butaca siguiente en la misma fila; al pasar de 20 vuelve a 01 en la fila siguiente.
  // Butaca no numérica (escrita a mano): se devuelve igual, sin tocar la fila.
  function nextSeat(row, seat, rowIsLetter) {
    var r = String(row == null ? '' : row);
    var s = String(seat == null ? '' : seat);
    if (!/^\d{1,2}$/.test(s)) return { row: r, seat: s };
    var n = parseInt(s, 10);
    if (n < 20) return { row: r, seat: pad(n + 1, 2) };
    return { row: nextRow(r, rowIsLetter), seat: '01' };
  }

  // BOC: mismo prefijo, correlativo (últimos 4 dígitos) +1; 9999 vuelve a 0001.
  function bumpBoc(boc) {
    var s = String(boc == null ? '' : boc);
    var m = /^(.*)(\d{4})$/.exec(s);
    if (!m) return s;
    var n = parseInt(m[2], 10);
    return m[1] + pad(n >= 9999 ? 1 : n + 1, 4);
  }

  // Trans "PRIMERA/SEGUNDA": misma primera parte, segunda +1 (4 dígitos); 9999 vuelve a 0001.
  function bumpTrans(trans) {
    var s = String(trans == null ? '' : trans);
    var m = /^(.*)\/(\d+)$/.exec(s);
    if (!m) return s;
    var n = parseInt(m[2], 10);
    // Solo el formato de 4 dígitos da la vuelta; un correlativo más largo (a mano) sigue contando.
    return m[1] + '/' + (m[2].length <= 4 && n >= 9999 ? '0001' : pad(n + 1, Math.max(4, m[2].length)));
  }

  /**
   * Mapa de valores que fija el ticket siguiente de la misma función, a partir del ticket
   * ya resuelto (el recién agregado). Las claves son los data-field de los campos avanzados.
   * Copia todo lo de la función y del comprador; cambia solo butaca, BOC y Trans.
   */
  function companionOf(t) {
    var seat = nextSeat(t.row, t.seat, /^[A-Za-z]$/.test(String(t.row || '')));
    return {
      lang: t.lang, format: t.format, sala: t.sala, cinema_name: t.cinema_name,
      row: seat.row, seat: seat.seat,
      payment: t.payment, promo: t.promo, price: t.price,
      purchase_date: t.purchase_date, purchase_time: t.purchase_time,
      incaa: t.incaa, boc: bumpBoc(t.boc), trans: bumpTrans(t.trans),
      user_id: t.user_id, address: t.address, cuit: t.cuit, ce: t.ce
    };
  }

  root.TicketGen = {
    COLS: COLS,
    MAX_TOTAL: MAX_TOTAL,
    FORMAT_ORDER: FORMAT_ORDER,
    PRICE_RANGES: PRICE_RANGES,
    PAYMENT_NAMES: PAYMENTS.map(function (p) { return p[0]; }),
    PROMO_NAMES: PROMOS.map(function (p) { return p[0]; }).filter(Boolean),
    cleanText: cleanText,
    normalizeTitle: normalizeTitle,
    wrapLines: wrapLines,
    fitTitle: fitTitle,
    fitTitleParts: fitTitleParts,
    formatVersion: formatVersion,
    formatPrice: formatPrice,
    normalizePrice: normalizePrice,
    priceLine: priceLine,
    functionNumber: functionNumber,
    rateCode: rateCode,
    buildBoc: buildBoc,
    incaaCode: incaaCode,
    hash32: hash32,
    availableFormats: availableFormats,
    makeRandom: makeRandom,
    resolveTicket: resolveTicket,
    nextSeat: nextSeat,
    bumpBoc: bumpBoc,
    bumpTrans: bumpTrans,
    companionOf: companionOf,
    parseShow: parseShow,
    fmtDMY: fmtDMY,
    fmtHM: fmtHM,
    dmyToIso: dmyToIso,
    isoToDmy: isoToDmy,
    pickWeighted: pickWeighted
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.TicketGen;
})(typeof window !== 'undefined' ? window : globalThis);

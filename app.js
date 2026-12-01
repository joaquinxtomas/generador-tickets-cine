/* ==========================================================================
   app.js: UI del generador. Usa window.TicketGen (js/generator.js) y
   window.CINEMAS (data/cinemas.js). Scripts clásicos: funciona con file://.
   ========================================================================== */
(function () {
  'use strict';

  var G = window.TicketGen;
  var SheetLayout = window.SheetLayout;
  var TicketPdf = window.TicketPdf;
  var CINEMAS = (window.CINEMAS && window.CINEMAS.cinemas) || [];
  var STORAGE_KEY = 'tickets-cine.hoja.v1';
  var TICKETS_PER_SHEET = 6;
  var MM = 96 / 25.4;               // px por mm (CSS)
  var TICKET_W_MM = 49, TICKET_H_MM = 123;
  var PROVINCE_ORDER = ['CABA', 'Buenos Aires', 'Córdoba', 'Mendoza', 'Neuquén', 'Salta', 'Santa Fe'];
  var FORMAT_LABELS = { 'DBOX': 'D-BOX', 'PREMIER': 'Premier', 'COMFORT': 'Comfort' };
  var HAS = Object.prototype.hasOwnProperty;

  // Campos avanzados: key = data-field del ticket.
  var ADV = [
    { key: 'lang', label: 'Idioma', type: 'select', options: [['SUB', 'SUB'], ['CAS', 'CAS'], ['', 'Sin idioma']] },
    { key: 'format', label: 'Formato', type: 'select', options: [] },
    { key: 'sala', label: 'Sala', type: 'number', min: 1 },
    { key: 'row', label: 'Fila', type: 'text', maxlength: 2 },
    { key: 'seat', label: 'Butaca', type: 'text', maxlength: 2 },
    { key: 'price', label: 'Precio', type: 'text', maxlength: 12, blurNormalize: true },
    { key: 'payment', label: 'Medio de pago (línea del precio)', type: 'text', list: 'dl-payment', maxlength: 24, wide: true },
    { key: 'promo', label: 'Línea de promo (grande)', type: 'text', list: 'dl-promo', maxlength: 15, wide: true },
    { key: 'boc', label: 'BOC', type: 'text', maxlength: 19, wide: true },
    { key: 'purchase_date', label: 'Fecha de compra', type: 'date' },
    { key: 'purchase_time', label: 'Hora de compra', type: 'time' },
    { key: 'trans', label: 'Trans', type: 'text', maxlength: 13 },
    { key: 'user_id', label: 'UserID', type: 'text', maxlength: 6 },
    { key: 'cinema_name', label: 'Nombre del complejo (impreso)', type: 'text', maxlength: 24, wide: true },
    { key: 'address', label: 'Dirección', type: 'text', maxlength: 32, wide: true },
    { key: 'cuit', label: 'CUIT', type: 'text', maxlength: 13 },
    { key: 'incaa', label: 'COD INCAA', type: 'text', maxlength: 6 },
    { key: 'ce', label: 'CE', type: 'text', maxlength: 7 }
  ];

  var $ = function (sel) { return document.querySelector(sel); };
  var els = {
    form: $('#ticket-form'),
    movie: $('#f-movie'),
    cinema: $('#f-cinema'),
    date: $('#f-date'),
    time: $('#f-time'),
    advGrid: $('#adv-grid'),
    advStatus: $('#adv-status'),
    regen: $('#btn-regen'),
    thermal: $('#f-thermal'),
    free: $('#f-free'),
    add: $('#btn-add'),
    pdf: $('#btn-pdf'),
    pdfStatus: $('#pdf-status'),
    print: $('#btn-print'),
    clear: $('#btn-clear'),
    msg: $('#msg'),
    list: $('#list'),
    listSummary: $('#list-summary'),
    previewFrame: $('#preview-frame'),
    previewTicket: $('#preview-ticket'),
    previewScale: $('#preview-scale'),
    printArea: $('#print-area'),
    dlPayment: $('#dl-payment'),
    dlPromo: $('#dl-promo')
  };

  // Estado: valores aleatorios, campos editados a mano (ov), entrada sin cargo y la lista de la hoja.
  // grp: overrides "de grupo" del ticket compañero (los pone addToSheet, no el usuario).
  //   base = película/cine/fecha/hora con que se agregó; si cambian, el grupo termina.
  var state = { rnd: G.makeRandom(), ov: {}, free: false, items: [], grp: null };

  // Entrada sin cargo (suscripción, invitación, promo): fija precio y medio de pago
  // con los mismos overrides que usa Avanzado. Al apagarla vuelven los valores generados.
  var FREE_OV = { price: '$00.00', payment: 'Lect' };

  /* ---------------- utilidades ---------------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function findCinema(id) {
    for (var i = 0; i < CINEMAS.length; i++) if (CINEMAS[i].id === id) return CINEMAS[i];
    return null;
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function hasOv(key) { return HAS.call(state.ov, key); }

  function labelFormat(f) { return FORMAT_LABELS[f] || f; }

  /* ---------------- valores del ticket ---------------- */

  function currentValues(movieFallback) {
    var c = findCinema(els.cinema.value) || CINEMAS[0];
    var movie = els.movie.value;
    if (movieFallback && !G.cleanText(movie)) movie = 'PELICULA';
    return G.resolveTicket({ movie: movie, cinema: c, date: els.date.value, time: els.time.value }, state.rnd, effectiveOv());
  }

  // Precedencia: sorteo < overrides de grupo < ediciones manuales < entrada sin cargo.
  function effectiveOv() {
    var ov = {};
    if (state.grp) Object.keys(state.grp.ov).forEach(function (k) { ov[k] = state.grp.ov[k]; });
    // Con entrada sin cargo el sorteo/grupo no impone la promo copiada (sería "Lect" con promo de pago).
    if (state.free) delete ov.promo;
    Object.keys(state.ov).forEach(function (k) { ov[k] = state.ov[k]; });
    if (state.free) {
      ov.price = FREE_OV.price;
      ov.payment = FREE_OV.payment;
    }
    return ov;
  }

  // Si cambió película, cine, fecha u hora desde que se agregó, el grupo termina:
  // se descartan sus overrides y se vuelve a sortear (las ediciones manuales se conservan).
  function groupBaseChanged() {
    var b = state.grp && state.grp.base;
    if (!b) return false;
    return b.movie !== els.movie.value || b.cinema !== els.cinema.value ||
      b.date !== els.date.value || b.time !== els.time.value;
  }

  function endGroupIfBaseChanged() {
    if (!groupBaseChanged()) return;
    state.grp = null;
    state.rnd = G.makeRandom();
  }

  // Primer campo obligatorio con problema: { el, msg }, o null si todo está bien.
  function firstInvalid() {
    if (!G.cleanText(els.movie.value)) return { el: els.movie, msg: 'Falta el nombre de la película.' };
    if (!findCinema(els.cinema.value)) return { el: els.cinema, msg: 'Elegí un cine.' };
    if (!G.parseShow(els.date.value, els.time.value)) {
      return { el: els.date.value ? els.time : els.date, msg: 'Revisá la fecha y la hora de la función.' };
    }
    return null;
  }

  function setInvalid(el, on) {
    if (on) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    var wrap = el.closest('.field');
    if (wrap) wrap.classList.toggle('has-error', !!on);
  }

  // Marca el campo con problema, le pasa el foco y muestra el mensaje. Devuelve false si hay error.
  function checkRequired() {
    [els.movie, els.cinema, els.date, els.time].forEach(function (el) { setInvalid(el, false); });
    var bad = firstInvalid();
    if (!bad) return true;
    setInvalid(bad.el, true);
    showMsg(bad.msg, true);
    try { bad.el.focus(); } catch (e) { /* sin foco */ }
    return false;
  }

  /* ---------------- ticket (HTML) ---------------- */

  // Misma estructura que design/ticket-template.html, con data-field.
  function ticketHtml(v, thermal) {
    var pl = G.priceLine(v.price, v.payment);
    var priceHtml = '<span data-field="price">' + esc(pl.price) + '</span>' +
      (pl.payment ? '-<span data-field="payment">' + esc(pl.payment) + '</span>' : '');
    var titleHtml = '<span data-field="title">' + esc(v.title) + '</span>' +
      (v.version ? ' <span data-field="version">' + esc(v.version) + '</span>' : '');

    return '<article class="ticket' + (thermal ? ' ticket--thermal' : '') + '">' +
      '<section class="ticket__head">' +
        '<p class="t-line">TALON ESPECTADOR</p>' +
        '<p class="t-line" data-field="cinema_name">' + esc(v.cinema_name) + '</p>' +
        '<div class="ticket__sala"><span class="t-x">SALA <span data-field="sala">' + esc(v.sala) + '</span></span></div>' +
        '<p class="t-x ticket__title">' + titleHtml + '</p>' +
        '<p class="t-x ticket__datetime"><span data-field="show_date">' + esc(v.show_date) + '</span> <span data-field="show_time">' + esc(v.show_time) + '</span></p>' +
        '<div class="ticket__seat"><span class="t-x">FILA:<span data-field="row">' + esc(v.row) + '</span> BUT:<span data-field="seat">' + esc(v.seat) + '</span></span></div>' +
        '<div class="ticket__step"></div>' +
        '<p class="t-line ticket__price">' + priceHtml + '</p>' +
      '</section>' +
      '<div class="ticket__perf"></div>' +
      '<section class="ticket__stub">' +
        '<p class="t-line">BOC:</p>' +
        '<p class="t-line" data-field="boc">' + esc(v.boc) + '</p>' +
        '<p class="t-line">Trans:<span data-field="trans">' + esc(v.trans) + '</span></p>' +
        '<p class="t-line"><span data-field="purchase_date">' + esc(v.purchase_date) + '</span> <span data-field="purchase_time">' + esc(v.purchase_time) + '</span></p>' +
        '<p class="t-line">UserID: <span data-field="user_id">' + esc(v.user_id) + '</span></p>' +
        '<p class="t-x ticket__promo" data-field="promo">' + esc(v.promo) + '</p>' +
        '<p class="t-line" data-field="address">' + esc(v.address) + '</p>' +
        '<p class="t-line">CUIT: <span data-field="cuit">' + esc(v.cuit) + '</span></p>' +
        '<p class="t-line">COD:INCAA <span data-field="incaa">' + esc(v.incaa) + '</span></p>' +
        '<p class="t-line">CE: <span data-field="ce">' + esc(v.ce) + '</span></p>' +
      '</section>' +
    '</article>';
  }

  // Hojas A4: 6 tickets por hoja, grilla 3 × 2 (design/print-sheet.html).
  function sheetsHtml(list, thermal) {
    var out = [];
    for (var i = 0; i < list.length; i += TICKETS_PER_SHEET) {
      var cells = list.slice(i, i + TICKETS_PER_SHEET).map(function (v) {
        return '<div class="sheet__cell">' + ticketHtml(v, thermal) + '</div>';
      }).join('');
      out.push('<main class="sheet">' + cells + '</main>');
    }
    return out.join('');
  }

  /* ---------------- vista previa (escala con proporción fija) ---------------- */

  function renderPreview() {
    var v = currentValues(true);
    els.previewTicket.innerHTML = ticketHtml(v, els.thermal.checked);
    layoutPreview();
  }

  // Desktop: el escenario es pegajoso y de alto fijo, el ticket llena el espacio libre.
  // Mobile: el ticket va arriba con un alto acotado para que el formulario quede a mano.
  function layoutPreview() {
    var light = els.previewFrame.parentElement;
    var stage = light.parentElement;
    var cs = window.getComputedStyle(light);
    var padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var availW = light.clientWidth - padX;
    var sticky = window.getComputedStyle(stage).position === 'sticky';
    var availH = sticky ? light.clientHeight - padY : Math.max(300, window.innerHeight * 0.62);
    var s = Math.min(availW / (TICKET_W_MM * MM), availH / (TICKET_H_MM * MM), 2.4);
    if (!(s > 0)) s = 1;
    els.previewFrame.style.width = (TICKET_W_MM * MM * s) + 'px';
    els.previewFrame.style.height = (TICKET_H_MM * MM * s) + 'px';
    els.previewTicket.style.transform = 'scale(' + s + ')';
    if (els.previewScale) {
      els.previewScale.textContent = 'Impreso mide 49 × 123 mm' +
        (s > 1.05 ? '. Acá lo ves ampliado.' : s < 0.95 ? '. Acá lo ves reducido.' : '.');
    }
  }

  /* ---------------- campos avanzados ---------------- */

  function inputFor(key) {
    return els.advGrid.querySelector('[data-key="' + key + '"]');
  }

  function toInput(key, val) {
    if (key === 'purchase_date') return G.dmyToIso(val);
    return val == null ? '' : String(val);
  }

  function fromInput(key, raw) {
    if (key === 'purchase_date') return G.isoToDmy(raw);
    return raw;
  }

  function buildAdvanced() {
    ADV.forEach(function (f) {
      var wrap = document.createElement('div');
      wrap.className = 'adv-field' + (f.wide ? ' adv-field--wide' : '');
      wrap.dataset.field = f.key;

      var id = 'adv-' + f.key;
      var label = document.createElement('label');
      label.htmlFor = id;
      label.textContent = f.label;

      var input;
      if (f.type === 'select') {
        input = document.createElement('select');
        f.options.forEach(function (o) {
          var opt = document.createElement('option');
          opt.value = o[0];
          opt.textContent = o[1];
          input.appendChild(opt);
        });
      } else {
        input = document.createElement('input');
        input.type = f.type;
        if (f.maxlength) input.maxLength = f.maxlength;
        if (f.list) input.setAttribute('list', f.list);
        if (f.type === 'text') input.spellcheck = false;
        if (f.min != null) input.min = String(f.min);
      }
      input.id = id;
      input.name = f.key;
      input.dataset.key = f.key;

      wrap.appendChild(label);
      wrap.appendChild(input);
      els.advGrid.appendChild(wrap);

      input.addEventListener('input', onAdvChange);
      input.addEventListener('change', onAdvChange);
      if (f.blurNormalize) {
        input.addEventListener('blur', function () {
          var normalized = G.normalizePrice(input.value);
          if (normalized !== input.value) {
            state.ov[f.key] = normalized;
            input.value = normalized;
            refresh();
          }
        });
      }
    });
  }

  // Un campo editado a mano queda marcado y no lo pisa ningún otro cambio (salvo Regenerar).
  // Si se edita a mano el precio o el medio de pago, deja de ser "entrada sin cargo".
  function onAdvChange(e) {
    var key = e.target.dataset.key;
    state.ov[key] = fromInput(key, e.target.value);
    if (state.free && HAS.call(FREE_OV, key) && state.ov[key] !== FREE_OV[key]) {
      state.free = false;
      els.free.checked = false;
    }
    refresh();
  }

  // Rellena los campos NO editados con los valores calculados.
  function syncAdvanced(values) {
    ADV.forEach(function (f) {
      var input = inputFor(f.key);
      var wrap = input.closest('.adv-field');
      var edited = hasOv(f.key);
      wrap.classList.toggle('is-edited', edited);
      if (edited) return;
      var val = toInput(f.key, values[f.key]);
      if (f.type === 'select' && !Array.prototype.some.call(input.options, function (o) { return o.value === val; })) {
        var opt = document.createElement('option');
        opt.value = val;
        opt.textContent = labelFormat(val) || 'Sin idioma';
        input.appendChild(opt);
      }
      if (input.value !== val) input.value = val;
    });
    var n = Object.keys(state.ov).length;
    els.advStatus.textContent = n ? n + (n === 1 ? ' campo editado a mano' : ' campos editados a mano') : '';
  }

  // Opciones de formato según los formatos del complejo elegido.
  function fillFormatOptions() {
    var c = findCinema(els.cinema.value);
    var sel = inputFor('format');
    var list = c ? G.availableFormats(c) : ['2D'];
    var cur = sel.value;
    if (hasOv('format') && cur && list.indexOf(cur) < 0) list = list.concat([cur]);
    sel.innerHTML = '';
    list.forEach(function (f) {
      var opt = document.createElement('option');
      opt.value = f;
      opt.textContent = labelFormat(f);
      sel.appendChild(opt);
    });
    sel.value = cur && list.indexOf(cur) >= 0 ? cur : list[0];
    if (c) inputFor('sala').max = String(c.rooms || 10);
  }

  /* ---------------- refresco general ---------------- */

  function refresh() {
    renderPreview();
    syncAdvanced(currentValues(false));
  }

  function showMsg(text, isError) {
    els.msg.textContent = text || '';
    els.msg.className = 'msg' + (!text ? '' : isError ? ' msg--error' : ' msg--ok');
  }

  /* ---------------- lista de la hoja ---------------- */

  function thumbHtml(v) {
    return '<div class="thumb" aria-hidden="true">' + ticketHtml(v, els.thermal.checked) + '</div>';
  }

  function renderList() {
    var items = state.items;
    els.list.innerHTML = items.map(function (it, i) {
      var v = it.values;
      var title = v.title + (v.version ? ' ' + v.version : '');
      var pos = 'Hoja ' + (Math.floor(i / TICKETS_PER_SHEET) + 1) + ' · lugar ' + (i % TICKETS_PER_SHEET + 1);
      return '<li class="list__item">' +
        thumbHtml(v) +
        '<div><span class="list__pos">' + pos + '</span>' +
        '<div class="list__title">' + esc(title) + '</div>' +
        '<div class="list__meta">' + esc(v.cinema_name) + ' · Sala ' + esc(v.sala) + ' · ' +
        esc(v.show_date) + ' ' + esc(v.show_time) + '</div></div>' +
        '<button type="button" class="btn btn--text" data-remove="' + esc(it.id) + '"' +
        ' aria-label="Quitar ' + esc(title) + ' de la hoja">Quitar</button>' +
        '</li>';
    }).join('');

    var n = items.length;
    var pages = Math.ceil(n / TICKETS_PER_SHEET);
    var left = pages * TICKETS_PER_SHEET - n;
    els.listSummary.textContent = n
      ? n + (n === 1 ? ' ticket' : ' tickets') + ' · ' + pages + (pages === 1 ? ' hoja A4' : ' hojas A4') +
        (left ? ' · ' + (left === 1 ? 'queda 1 lugar' : 'quedan ' + left + ' lugares') + ' en la última' : ' completas')
      : '';
    els.clear.hidden = n === 0;
  }

  function isValidItem(it) {
    return it && typeof it.id === 'string' && it.values && typeof it.values === 'object' &&
      typeof it.values.title === 'string' && typeof it.values.boc === 'string';
  }

  // Hojas guardadas antes de que el ticket pasara a ASCII + Ñ/ñ: pasan por la misma limpieza,
  // así ningún carácter sin glifo en ThermalA/B llega al ticket (saldría el recuadro .notdef).
  function sanitizeItem(it) {
    var v = {};
    Object.keys(it.values).forEach(function (k) {
      v[k] = typeof it.values[k] === 'string' ? G.cleanText(it.values[k]) : it.values[k];
    });
    return { id: it.id, values: v };
  }

  function loadItems() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(isValidItem).map(sanitizeItem) : [];
    } catch (e) {
      return [];
    }
  }

  function saveItems() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch (e) {
      // Sin almacenamiento (modo privado, cuota...): la lista sigue funcionando en la sesión.
    }
  }

  // Tras agregar, el formulario queda con el ticket compañero: misma función y comprador,
  // butaca siguiente, BOC y Trans +1. Fila, butaca, BOC y Trans escritos a mano se consumen
  // (el compañero parte de lo agregado). Sin "Entrada sin cargo" el precio y el medio se copian;
  // con ella activa no se copian, así al apagarla vuelve el sorteo como hoy.
  function addToSheet() {
    if (!checkRequired()) return;
    var v = currentValues(false);
    state.items.push({ id: newId(), values: v });
    saveItems();

    var next = G.companionOf(v);
    if (state.free) { delete next.price; delete next.payment; delete next.promo; }
    ['row', 'seat', 'boc', 'trans'].forEach(function (k) { delete state.ov[k]; });
    state.grp = {
      base: { movie: els.movie.value, cinema: els.cinema.value, date: els.date.value, time: els.time.value },
      ov: next
    };
    refresh();
    renderList();

    var n = state.items.length;
    var sameRow = next.row === v.row;
    showMsg('Agregado: ' + v.title + (v.version ? ' ' + v.version : '') + '. ' +
      (n === 1 ? 'Hay 1 ticket en la hoja.' : 'Hay ' + n + ' tickets en la hoja.') +
      ' Siguiente: ' + (sameRow ? '' : 'fila ' + next.row + ', ') + 'butaca ' + next.seat + ', misma función.', false);
  }

  function removeFromSheet(id) {
    state.items = state.items.filter(function (it) { return it.id !== id; });
    saveItems();
    renderList();
  }

  function clearSheet() {
    if (!state.items.length) return;
    if (!window.confirm('¿Sacar los ' + state.items.length + ' tickets de la hoja? No se puede deshacer.')) return;
    state.items = [];
    saveItems();
    renderList();
  }

  /* ---------------- imprimir ---------------- */

  // Espera a que estén cargadas las fuentes térmicas (ThermalA 400/700, ThermalB 400),
  // así la vista de impresión nunca sale con la fuente de respaldo. Sin API de fuentes, no espera.
  function thermalFontsReady() {
    var fonts = document.fonts;
    if (!fonts || !fonts.load) return Promise.resolve();
    var loads = ['16px ThermalA', '700 16px ThermalA', '16px ThermalB'].map(function (f) {
      return fonts.load(f).catch(function () { /* si falla, imprime con el respaldo */ });
    });
    return Promise.all(loads).then(function () { return fonts.ready; });
  }

  function printSheet() {
    var list = state.items.map(function (it) { return it.values; });
    if (!list.length) {
      if (!checkRequired()) return;
      list = [currentValues(false)];
    }
    var thermal = els.thermal.checked;
    els.printArea.innerHTML = sheetsHtml(list, thermal);
    if (!(thermal && webkitPrint)) {
      thermalFontsReady().then(function () { window.print(); });
      return;
    }
    // Safari/iOS: cada ticket se imprime como imagen para conservar el efecto térmico.
    // Si no se puede (sin conexión), se imprime sin el efecto (ver .webkit-print en app.css).
    var label = els.print.textContent;
    els.print.disabled = true;
    els.print.textContent = 'Preparando…';
    thermalFontsReady().then(function () {
      return TicketPdf.rasterTickets(list, {
        thermal: true,
        renderTicket: ticketHtml,
        onProgress: function (done, all) { setPdfStatus('Preparando impresión… ' + done + ' de ' + all + ' tickets.'); }
      });
    }).then(function (urls) {
      var cells = els.printArea.querySelectorAll('.sheet__cell');
      var loads = urls.map(function (url, i) {
        var img = new Image();
        img.className = 'ticket-img';
        img.alt = '';
        img.src = url;
        cells[i].innerHTML = '';
        cells[i].appendChild(img);
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      });
      setPdfStatus('');
      return Promise.all(loads);
    }, function (err) {
      setPdfStatus('Sin conexión: se imprime sin el efecto térmico.', 'error');
      if (window.console && console.error) console.error(err);
    }).then(function () {
      els.print.disabled = false;
      els.print.textContent = label;
      window.print();
    });
  }

  /* ---------------- descargar PDF ---------------- */

  var PDF_MSG_LIBS = 'Necesitás conexión para generar el PDF la primera vez. También podés usar Imprimir → Guardar como PDF.';
  var PDF_MSG_FAIL = 'No se pudo generar el PDF. Probá de nuevo o usá Imprimir.';

  // kind: '' (neutro), 'ok' o 'error'.
  function setPdfStatus(text, kind) {
    els.pdfStatus.textContent = text || '';
    els.pdfStatus.className = 'pdf-status' + (kind === 'error' ? ' msg--error' : kind === 'ok' ? ' msg--ok' : '');
  }

  // Mismo criterio que imprimir: la lista de la hoja, o el ticket actual si la hoja está vacía.
  function downloadPdf() {
    var list = state.items.map(function (it) { return it.values; });
    if (!list.length) {
      if (!checkRequired()) return;
      list = [currentValues(false)];
    }
    var label = els.pdf.textContent;
    var name = SheetLayout.pdfFileName(new Date());
    var pages = SheetLayout.pageCount(list.length);
    els.pdf.disabled = true;
    els.pdf.textContent = 'Generando PDF…';
    setPdfStatus('');

    thermalFontsReady().then(function () {
      return TicketPdf.exportSheets(list, {
        thermal: els.thermal.checked,
        renderTicket: ticketHtml,
        onProgress: function (done, all) { setPdfStatus('Generando PDF… ' + done + ' de ' + all + ' tickets.'); }
      });
    }).then(function (doc) {
      return TicketPdf.deliver(doc, name);
    }).then(function () {
      setPdfStatus('PDF listo: ' + name + ', ' + pages + (pages === 1 ? ' hoja A4.' : ' hojas A4.'), 'ok');
    }, function (err) {
      setPdfStatus(err && err.code === 'LIBS' ? PDF_MSG_LIBS : PDF_MSG_FAIL, 'error');
      if (window.console && console.error) console.error(err);
    }).then(function () {
      els.pdf.disabled = false;
      els.pdf.textContent = label;
    });
  }

  /* ---------------- inicio ---------------- */

  function buildCinemaSelect() {
    var groups = {};
    CINEMAS.forEach(function (c) {
      (groups[c.province] = groups[c.province] || []).push(c);
    });
    var provinces = Object.keys(groups).sort(function (a, b) {
      var ia = PROVINCE_ORDER.indexOf(a), ib = PROVINCE_ORDER.indexOf(b);
      if (ia < 0) ia = 99; if (ib < 0) ib = 99;
      return ia - ib || a.localeCompare(b, 'es');
    });
    var html = '<option value="" disabled>Elegí un cine</option>';
    provinces.forEach(function (p) {
      html += '<optgroup label="' + esc(p) + '">';
      groups[p].slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'es'); })
        .forEach(function (c) { html += '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; });
      html += '</optgroup>';
    });
    els.cinema.innerHTML = html;
    els.cinema.value = findCinema('caballito') ? 'caballito' : (CINEMAS[0] && CINEMAS[0].id) || '';
  }

  function fillDatalists() {
    els.dlPayment.innerHTML = G.PAYMENT_NAMES.map(function (p) { return '<option value="' + esc(p) + '">'; }).join('');
    els.dlPromo.innerHTML = G.PROMO_NAMES.map(function (p) { return '<option value="' + esc(p) + '">'; }).join('');
  }

  function bindEvents() {
    els.form.addEventListener('submit', function (e) { e.preventDefault(); addToSheet(); });

    els.movie.addEventListener('input', function () { endGroupIfBaseChanged(); refresh(); });

    // Al corregir un campo marcado con error, se limpia la marca y el mensaje.
    [els.movie, els.cinema, els.date, els.time].forEach(function (el) {
      ['input', 'change'].forEach(function (type) {
        el.addEventListener(type, function () {
          if (el.getAttribute('aria-invalid') === 'true') {
            setInvalid(el, false);
            if (/msg--error/.test(els.msg.className)) showMsg('');
          }
        });
      });
    });

    els.free.addEventListener('change', function () {
      state.free = els.free.checked;
      // Si había ediciones manuales de precio/medio, la entrada sin cargo las reemplaza.
      if (state.free) { delete state.ov.price; delete state.ov.payment; }
      refresh();
    });

    els.cinema.addEventListener('change', function () {
      endGroupIfBaseChanged();
      fillFormatOptions();
      refresh();
    });

    [els.date, els.time].forEach(function (input) {
      ['input', 'change'].forEach(function (type) {
        input.addEventListener(type, function () { endGroupIfBaseChanged(); refresh(); });
      });
    });

    els.thermal.addEventListener('change', function () {
      renderPreview();
      renderList();
    });

    els.regen.addEventListener('click', function () {
      state.rnd = G.makeRandom();
      state.ov = {};
      state.grp = null;
      refresh();
      els.advStatus.textContent = 'Listo: valores nuevos.';
    });

    // #btn-add es type="submit": Enter en cualquier campo también agrega (ver 'submit' arriba).
    els.pdf.addEventListener('click', downloadPdf);
    els.print.addEventListener('click', printSheet);
    els.clear.addEventListener('click', clearSheet);

    els.list.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-remove]');
      if (btn) removeFromSheet(btn.dataset.remove);
    });

    var resizeTimer = null;
    // En mobile la barra de direcciones del navegador cambia innerHeight al hacer scroll y dispara
    // 'resize' sin que cambie el ancho: reescalar el ticket ahí lo haría saltar. Solo se recalcula
    // si cambió el ancho (rotación, split-screen) o el alto cambió de verdad (> 120 px).
    var lastW = window.innerWidth, lastH = window.innerHeight;
    window.addEventListener('resize', function () {
      var w = window.innerWidth, h = window.innerHeight;
      var sticky = window.getComputedStyle(els.previewFrame.parentElement.parentElement).position === 'sticky';
      if (!sticky && w === lastW && Math.abs(h - lastH) < 120) return;
      lastW = w; lastH = h;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layoutPreview, 80);
    });
  }

  /* WebKit sin Blink (Safari en Mac y cualquier navegador de iPhone/iPad) imprime la capa
     .ticket--thermal::after sin transparencia: el ticket sale negro. Ahí se imprime sin esa capa. */
  function isWebKitPrint(ua) {
    return /AppleWebKit/.test(ua) && !/Chrome\/|Chromium|Edg\//.test(ua);
  }

  var webkitPrint = false;

  function init() {
    webkitPrint = isWebKitPrint(navigator.userAgent);
    if (webkitPrint) document.documentElement.classList.add('webkit-print');
    buildCinemaSelect();
    buildAdvanced();
    fillDatalists();
    fillFormatOptions();

    els.date.value = todayIso();
    els.time.value = '20:00';

    state.items = loadItems();
    bindEvents();
    refresh();
    renderList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ==========================================================================
   pdf-export.js: genera el PDF A4 de las hojas (mismas posiciones que la impresión).
   - Cada ticket se rasteriza por separado con html-to-image (~600 dpi, 49 mm ≈ 1157 px),
     en escala de grises, para no pasar límites de canvas de iOS con la hoja entera.
   - jsPDF coloca cada imagen en su posición exacta en mm y dibuja las marcas de corte
     y el troquelado como vectores.
   - El efecto térmico se pinta en el canvas (paintThermal): html-to-image no dibuja la capa
     ::after en Safari/iOS.
   - Las librerías se cargan la primera vez que se pide un PDF (una sola vez, promesa cacheada).
   Expuesta en window.TicketPdf. Depende de window.SheetLayout (js/sheet-layout.js).
   ========================================================================== */
(function (root) {
  'use strict';

  var SL = root.SheetLayout;
  var CDN = {
    jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    htmlToImage: 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js'
  };
  var DPI = 600;                       // 49 mm -> 1157 px de ancho
  var PX_PER_MM = 96 / 25.4;           // unidad CSS del navegador
  var IMAGE_FORMAT = 'JPEG';           // 'JPEG' (calidad alta, tamaño contenido) o 'PNG'
  var JPEG_QUALITY = 0.92;
  var LOAD_TIMEOUT_MS = 30000;

  var libs = null;                     // promesa cacheada de la carga de librerías

  function libError() {
    var e = new Error('No se pudieron cargar las librerías del PDF.');
    e.code = 'LIBS';
    return e;
  }

  function hasJsPDF() { return !!(root.jspdf && root.jspdf.jsPDF); }
  function hasHtmlToImage() { return !!(root.htmlToImage && root.htmlToImage.toCanvas); }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var timer = null;
      function fail() {
        clearTimeout(timer);
        if (s.parentNode) s.parentNode.removeChild(s);   // así un reintento vuelve a pedirlo
        reject(libError());
      }
      timer = setTimeout(fail, LOAD_TIMEOUT_MS);
      s.onload = function () { clearTimeout(timer); resolve(); };
      s.onerror = fail;
      s.async = true;
      s.src = src;
      document.head.appendChild(s);
    });
  }

  // Carga jsPDF y html-to-image si hacen falta. Si falla (sin conexión), la próxima vez reintenta.
  function ensureLibs() {
    if (hasJsPDF() && hasHtmlToImage()) return Promise.resolve();
    if (!libs) {
      var jobs = [];
      if (!hasJsPDF()) jobs.push(loadScript(CDN.jspdf));
      if (!hasHtmlToImage()) jobs.push(loadScript(CDN.htmlToImage));
      libs = Promise.all(jobs).then(function () {
        if (!hasJsPDF() || !hasHtmlToImage()) throw libError();
      }).catch(function (err) {
        libs = null;
        throw err;
      });
    }
    return libs;
  }

  function releaseCanvas(canvas) {
    // Libera la memoria del canvas (iOS es estricto con el total).
    if (canvas) { canvas.width = 0; canvas.height = 0; }
  }

  // Pasa el canvas a escala de grises (luma BT.601) y lo exporta como imagen.
  function toGrayImage(canvas) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = g; d[i + 1] = g; d[i + 2] = g;
    }
    ctx.putImageData(img, 0, 0);
    return IMAGE_FORMAT === 'PNG'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  }

  /* ---- Efecto térmico dibujado en el canvas ----
     html-to-image en Safari/iOS no dibuja la capa .ticket--thermal::after (motas y desvanecido),
     así que el ticket se rasteriza sin esa capa (.ticket--raster) y la capa se pinta acá, igual en
     todos los navegadores. Replica design/ticket.css: mismas texturas PNG, tamaños de tile y manchas. */
  var NOISE_TILES_MM = [9, 14];        // background-size de las dos texturas en ticket.css
  var FADES = [                        // radial-gradient(ellipse rx% ry% at cx% cy%, blanco a, transparent 70%)
    { rx: 0.60, ry: 0.22, cx: 0.78, cy: 0.30, a: 0.28 },
    { rx: 0.45, ry: 0.18, cx: 0.20, cy: 0.72, a: 0.22 }
  ];
  var BAND = { from: 0.62, peak: 0.70, to: 0.80, a: 0.12 };   // linear-gradient(90deg, …)

  var noiseImgs = null;                // promesa cacheada de las texturas

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('No se pudo cargar ' + src.slice(0, 60))); };
      img.src = src;
    });
  }

  // URLs de las texturas tal como las resolvió el CSS (rutas en el sitio, data: en el archivo único).
  function noiseUrls(node) {
    var bg = root.getComputedStyle(node, '::after').backgroundImage || '';
    var urls = [];
    bg.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, function (_, u) { urls.push(u); return _; });
    return urls.slice(0, NOISE_TILES_MM.length);
  }

  // Si las texturas no cargan, el ticket sale igual (solo con el desvanecido): nunca frena el PDF.
  function loadNoise(node) {
    if (!noiseImgs) {
      var urls = api.noiseUrls(node);
      noiseImgs = (urls.length === NOISE_TILES_MM.length
        ? Promise.all(urls.map(function (u) { return api.loadImage(u); }))
        : Promise.reject(new Error('Sin texturas térmicas en el CSS'))
      ).catch(function (err) {
        noiseImgs = null;
        if (root.console && console.warn) console.warn(err);
        return [];
      });
    }
    return noiseImgs;
  }

  function paintThermal(canvas, imgs) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height, pxmm = w / 49;
    imgs.forEach(function (img, i) {
      var tile = NOISE_TILES_MM[i] * pxmm;
      for (var y = 0; y < h; y += tile) {
        for (var x = 0; x < w; x += tile) ctx.drawImage(img, x, y, tile, tile);
      }
    });
    FADES.forEach(function (f) {
      ctx.save();
      ctx.translate(f.cx * w, f.cy * h);
      ctx.scale(f.rx * w, f.ry * h);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(255,255,255,' + f.a + ')');
      g.addColorStop(0.7, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    });
    var b = ctx.createLinearGradient(0, 0, w, 0);
    b.addColorStop(BAND.from, 'rgba(255,255,255,0)');
    b.addColorStop(BAND.peak, 'rgba(255,255,255,' + BAND.a + ')');
    b.addColorStop(BAND.to, 'rgba(255,255,255,0)');
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, w, h);
  }

  // Rasteriza un nodo .ticket a ~600 dpi. Safari a veces sale en blanco o incompleto la primera vez:
  // en el primer ticket se renderiza una vez de más y se descarta.
  function rasterize(node, state) {
    var opts = {
      pixelRatio: DPI / 96,
      width: 49 * PX_PER_MM,
      height: 123 * PX_PER_MM,
      backgroundColor: '#ffffff'
    };
    var thermal = node.classList.contains('ticket--thermal');
    var noise = thermal ? loadNoise(node) : Promise.resolve(null);
    node.classList.add('ticket--raster');     // sin la capa CSS: se pinta en el canvas
    function run() { return root.htmlToImage.toCanvas(node, opts); }
    var warm = state.warm ? Promise.resolve() : run().then(function (c) {
      releaseCanvas(c);
      state.warm = true;
    });
    return Promise.all([noise, warm.then(run)]).then(function (r) {
      var canvas = r[1];
      if (r[0]) paintThermal(canvas, r[0]);
      var url = toGrayImage(canvas);
      releaseCanvas(canvas);
      return url;
    });
  }

  // Marcas de corte y troquelado de un lugar de la hoja, como vectores.
  function drawSheetMarks(doc, slot) {
    doc.setDrawColor(0);
    doc.setLineWidth(SL.MARK_WIDTH_MM);
    SL.cutMarks(slot.xMm, slot.yMm, slot.wMm, slot.hMm).forEach(function (s) {
      doc.line(s.x1, s.y1, s.x2, s.y2);
    });
    doc.setDrawColor(SL.PERF_GRAY, SL.PERF_GRAY, SL.PERF_GRAY);
    doc.setLineWidth(SL.PERF_WIDTH_MM);
    SL.perforation(slot.xMm, slot.yMm, slot.wMm, slot.hMm).forEach(function (s) {
      doc.line(s.x1, s.y1, s.x2, s.y2);
    });
  }

  /* Arma el PDF con una página por hoja A4.
     opts.renderTicket(valores, thermal) -> HTML de un .ticket (la misma función que usa la hoja).
     opts.thermal: efecto térmico on/off. opts.onProgress(hechos, total) (opcional). */
  function exportSheets(list, opts) {
    if (!list || !list.length) return Promise.reject(new Error('No hay tickets para exportar.'));
    opts = opts || {};
    return ensureLibs().then(function () {
      var jsPDF = root.jspdf.jsPDF;
      var doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      var stage = document.createElement('div');
      stage.className = 'pdf-stage';
      stage.setAttribute('aria-hidden', 'true');
      document.body.appendChild(stage);

      var state = { warm: false };
      var chain = Promise.resolve();
      SL.sheetSlots(list.length).forEach(function (slot) {
        chain = chain.then(function () {
          stage.innerHTML = opts.renderTicket(list[slot.index], !!opts.thermal);
          return rasterize(stage.querySelector('.ticket'), state);
        }).then(function (url) {
          if (slot.slot === 0 && slot.page > 1) doc.addPage();
          doc.addImage(url, IMAGE_FORMAT, slot.xMm, slot.yMm, slot.wMm, slot.hMm);
          drawSheetMarks(doc, slot);
          if (opts.onProgress) opts.onProgress(slot.index + 1, list.length);
        });
      });

      function cleanup() { if (stage.parentNode) stage.parentNode.removeChild(stage); }
      return chain.then(function () { cleanup(); return doc; }, function (err) { cleanup(); throw err; });
    });
  }

  /* Rasteriza cada ticket a una imagen (data URL), como en el PDF. Lo usa Imprimir en Safari/iOS,
     que imprime la capa del efecto térmico sin transparencia: una imagen sale siempre bien.
     Mismas opciones que exportSheets (renderTicket, thermal, onProgress). */
  function rasterTickets(list, opts) {
    opts = opts || {};
    return ensureLibs().then(function () {
      var stage = document.createElement('div');
      stage.className = 'pdf-stage';
      stage.setAttribute('aria-hidden', 'true');
      document.body.appendChild(stage);

      var state = { warm: false };
      var urls = [];
      var chain = Promise.resolve();
      list.forEach(function (values, i) {
        chain = chain.then(function () {
          stage.innerHTML = opts.renderTicket(values, !!opts.thermal);
          return rasterize(stage.querySelector('.ticket'), state);
        }).then(function (url) {
          urls.push(url);
          if (opts.onProgress) opts.onProgress(i + 1, list.length);
        });
      });

      function cleanup() { if (stage.parentNode) stage.parentNode.removeChild(stage); }
      return chain.then(function () { cleanup(); return urls; }, function (err) { cleanup(); throw err; });
    });
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    function revokeLater() { setTimeout(function () { URL.revokeObjectURL(url); }, 60000); }
    var a = document.createElement('a');
    if ('download' in a) {
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.parentNode.removeChild(a);
      revokeLater();
      return 'downloaded';
    }
    root.open(url, '_blank');
    revokeLater();
    return 'opened';
  }

  /* Entrega el PDF siempre como descarga directa (blob URL + a.download; iOS Safari 13+ también lo soporta).
     No se usa navigator.share: en Windows abre la hoja de compartir del sistema en vez de descargar.
     Si no hay a.download, lo abre en una pestaña. Resuelve 'downloaded' | 'opened'. */
  function deliver(doc, name) {
    return Promise.resolve(downloadBlob(doc.output('blob'), name));
  }

  var api = root.TicketPdf = {
    CDN: CDN,
    DPI: DPI,
    ensureLibs: ensureLibs,
    exportSheets: exportSheets,
    rasterTickets: rasterTickets,
    deliver: deliver,
    downloadBlob: downloadBlob,
    loadImage: loadImage,          // reemplazables en tests (jsdom no carga imágenes ni
    noiseUrls: noiseUrls,          // calcula estilos de ::after)
    paintThermal: paintThermal
  };
})(typeof window !== 'undefined' ? window : globalThis);

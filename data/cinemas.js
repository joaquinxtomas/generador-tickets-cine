window.CINEMAS = {
  "updated": "2026-11-30",
  "notes": "24 complejos activos (lista oficial cinemark.com.ar/cines, nov-2026). Desde el 03/02/2026 la marca Hoyts desapareció en Argentina: los 23 complejos pasaron a llamarse Cinemark, y en julio de 2026 abrió Parque Brown (24). Por eso brand='Cinemark' en todos; 'origin_brand' indica si era Hoyts y 'legacy_ticket_name' el nombre que imprimía el ticket antes del rebrand (ej. 'Hoyts Moreno'). Ningún complejo se identifica hoy como 'Hoyts X'. IMPORTANTE: el código INCAA es por SALA (pantalla), no por complejo: cada sala tiene su propio código de 6 dígitos y el BOC empieza con el código de la sala donde se proyecta. 'incaa_code' es el único código conocido del complejo (para la sala indicada en 'incaa_code_sala'); el resto de las salas tiene otros códigos desconocidos. CE = código de empresa exhibidora INCAA: 600-416 Cinemark Argentina S.R.L. (CUIT 30-68730712-3), 600-586 Hoyts General Cinema de Argentina S.A. (CUIT 30-69345924-5). Para los ex-Hoyts se asume que la razón social Hoyts sigue facturando tras el rebrand (no se encontró cambio societario en Boletín Oficial): confianza media. Showcase Argentina estaba en venta en 2026 con Cinemark Hoyts como interesado, pero no se encontró compra cerrada: no se incluye.",
  "companies": {
    "cinemark": {
      "name": "CINEMARK ARGENTINA S.R.L.",
      "cuit": "30-68730712-3",
      "ce": "600-416",
      "sources": [
        "https://www.boletinoficial.gob.ar/detalleAviso/primera/194926/20181031"
      ]
    },
    "hoyts": {
      "name": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "cuit": "30-69345924-5",
      "ce": "600-586",
      "sources": [
        "https://www.boletinoficial.gob.ar/detalleAviso/primera/190124/20180821",
        "https://www.boletinoficial.gob.ar/pdf/linkQR/QUkwL0FORkFTTDkreFpJZ1U0d1UwZz09"
      ]
    }
  },
  "unassigned_incaa_codes": [
    {
      "code": "226340",
      "sala": 5,
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "note": "Res. INCAA 1285/2018: complejo no especificado (el sorteo fue en Hoyts NOA, Salta; no implica que la sala sea de ahí).",
      "source": "https://www.boletinoficial.gob.ar/detalleAviso/primera/190124/20180821"
    }
  ],
  "cinemas": [
    {
      "id": "puerto-madero",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Puerto Madero",
      "legacy_ticket_name": null,
      "city": "Ciudad Autónoma de Buenos Aires",
      "province": "CABA",
      "address": "AM de Justo 1920 CAB",
      "address_full": "Av. Alicia Moreau de Justo 1920, Puerto Madero, CABA",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 8,
      "formats": [
        "2D",
        "3D"
      ],
      "notes": "Primer complejo Cinemark de Argentina (1997).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "palermo",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Palermo",
      "legacy_ticket_name": null,
      "city": "Ciudad Autónoma de Buenos Aires",
      "province": "CABA",
      "address": "Beruti 3399 CAB",
      "address_full": "Beruti 3399, Palermo, CABA (Alto Palermo)",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": "025062",
      "incaa_code_sala": 10,
      "incaa_codes_by_sala": {
        "10": "025062"
      },
      "ce": "600-416",
      "rooms": 10,
      "formats": [
        "2D",
        "3D"
      ],
      "notes": "Sala 10 = cód. 025062 (Disp. INCAA 932/2018).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://cinematreasures.org/chains/994",
        "https://www.boletinoficial.gob.ar/detalleAviso/primera/194926/20181031"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "alta",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "caballito",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Caballito",
      "legacy_ticket_name": null,
      "city": "Ciudad Autónoma de Buenos Aires",
      "province": "CABA",
      "address": "AV. La Plata 96 CAB",
      "address_full": "Av. La Plata 96, Caballito, CABA",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": "024918",
      "incaa_code_sala": 4,
      "incaa_codes_by_sala": {
        "4": "024918"
      },
      "ce": "600-416",
      "rooms": 6,
      "formats": [
        "2D",
        "3D"
      ],
      "notes": "Pie de ticket real (Sala 4, 22/01/2026) usado como referencia.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "alta",
        "cuit": "alta",
        "incaa_code": "alta",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "abasto",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Abasto",
      "legacy_ticket_name": "Hoyts Abasto",
      "city": "Ciudad Autónoma de Buenos Aires",
      "province": "CABA",
      "address": "Agüero 665 CAB",
      "address_full": "Agüero 665, Abasto Shopping, Almagro, CABA",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 12,
      "formats": [
        "2D",
        "3D",
        "D-BOX"
      ],
      "notes": "Ex Hoyts Abasto.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "dot",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "DOT",
      "legacy_ticket_name": "Hoyts DOT",
      "city": "Ciudad Autónoma de Buenos Aires",
      "province": "CABA",
      "address": "Vedia 3626 CAB",
      "address_full": "Vedia 3626, Shopping DOT Baires, Saavedra, CABA",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 10,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "Premier",
        "4D",
        "Infinity Vision"
      ],
      "notes": "Ex Hoyts DOT Baires.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://www.otroscines.com/nota-2854-hoyts-inaugura-un-complejo-de-10-salas-en-el-dot-baires"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "parque-brown",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Parque Brown",
      "legacy_ticket_name": null,
      "city": "Ciudad Autónoma de Buenos Aires",
      "province": "CABA",
      "address": "Av. F. de la Cruz 4602",
      "address_full": "Av. Gral. Francisco Fernández de la Cruz 4602, Factory Parque Brown, Villa Lugano, CABA",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 5,
      "formats": [
        "2D",
        "3D",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "Abrió el 16/07/2026 (5 salas, 986 butacas). No tiene ticket histórico; INCAA desconocido.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://mercado.com.ar/negocios/cencosud-y-cinemark-inauguraron-en-factory-parque-brown-un-cine-de-cinco-salas"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "unicenter",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Unicenter",
      "legacy_ticket_name": "Hoyts Unicenter",
      "city": "Martínez",
      "province": "Buenos Aires",
      "address": "Paraná 3745 MART",
      "address_full": "Paraná 3745, Shopping Unicenter, Martínez, San Isidro, Buenos Aires",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 16,
      "formats": [
        "2D",
        "3D",
        "D-BOX",
        "Premier",
        "4D",
        "Infinity Vision"
      ],
      "notes": "BAFILMA lista 'Hoyts Unicenter' (14 salas) + 'Hoyts Unicenter Premium' (2 salas) por separado.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "soleil",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Soleil",
      "legacy_ticket_name": null,
      "city": "Boulogne",
      "province": "Buenos Aires",
      "address": "B. de Irigoyen 2647",
      "address_full": "Bernardo de Irigoyen 2647, Soleil Premium Outlet, Boulogne, San Isidro, Buenos Aires",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 6,
      "formats": [
        "2D",
        "3D",
        "Infinity Vision"
      ],
      "notes": "BAFILMA lo lista como 'CINEMARK S.I'.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "alto-avellaneda",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Avellaneda",
      "legacy_ticket_name": null,
      "city": "Avellaneda",
      "province": "Buenos Aires",
      "address": "Av. Güemes 897 AVE",
      "address_full": "Av. Gral. Güemes 897, Shopping Alto Avellaneda, Avellaneda, Buenos Aires",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 8,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "4D",
        "Infinity Vision"
      ],
      "notes": "En la web figura como 'Alto Avellaneda'; históricamente 'Cinemark Avellaneda'. El nombre exacto en ticket es dudoso.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "quilmes",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Quilmes",
      "legacy_ticket_name": "Hoyts Quilmes",
      "city": "Quilmes",
      "province": "Buenos Aires",
      "address": "Av. Calchaquí 3950",
      "address_full": "Av. Calchaquí 3950, Quilmes Factory, Quilmes, Buenos Aires",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": "103092",
      "incaa_code_sala": 5,
      "incaa_codes_by_sala": {
        "5": "103092"
      },
      "ce": "600-586",
      "rooms": 12,
      "formats": [
        "2D",
        "3D",
        "4D",
        "Infinity Vision"
      ],
      "notes": "Sala 5 = cód. 103.092 (Res. INCAA 797/2017). Ex Hoyts Quilmes.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666",
        "https://www.boletinoficial.gob.ar/detalleAviso/primera/161657/20170406"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "alta",
        "ce": "media",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "san-justo",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "San Justo",
      "legacy_ticket_name": null,
      "city": "San Justo",
      "province": "Buenos Aires",
      "address": "J. M. de Rosas 3990",
      "address_full": "Av. Brig. Gral. Juan Manuel de Rosas 3990, San Justo Shopping, La Matanza, Buenos Aires",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 6,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "BAFILMA da altura 3900.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "temperley",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Temperley",
      "legacy_ticket_name": "Hoyts Temperley",
      "city": "Temperley",
      "province": "Buenos Aires",
      "address": "H. Yrigoyen 10699 TEM",
      "address_full": "Av. Hipólito Yrigoyen 10699, Temperley, Lomas de Zamora, Buenos Aires",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 9,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "4D",
        "Infinity Vision"
      ],
      "notes": "Altura: BAFILMA 10.699, web Cinemark 10669 (probable typo).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "tortugas",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Tortugas",
      "legacy_ticket_name": null,
      "city": "Tortuguitas",
      "province": "Buenos Aires",
      "address": "Panam. km 36,5 TORT",
      "address_full": "Panamericana Ramal Pilar km 36,5, Tortugas Open Mall, Tortuguitas, Malvinas Argentinas, Buenos Aires",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": "103468",
      "incaa_code_sala": 4,
      "incaa_codes_by_sala": {
        "4": "103468"
      },
      "ce": "600-416",
      "rooms": 9,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "Sala 4 = cód. 103468 (BO 02/03/2016). Cinema Treasures dice 8 salas, BAFILMA 9.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666",
        "https://cinematreasures.org/chains/994",
        "https://www.boletinoficial.gob.ar/detalleAviso/primera/141647/20160302"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "alta",
        "ce": "alta",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "moreno",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Moreno",
      "legacy_ticket_name": "Hoyts Moreno",
      "city": "Moreno",
      "province": "Buenos Aires",
      "address": "Av Victorica 1128",
      "address_full": "Av. Victorica 1128, Nine Shopping, Moreno, Buenos Aires",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": "025178",
      "incaa_code_sala": 4,
      "incaa_codes_by_sala": {
        "4": "025178"
      },
      "ce": "600-586",
      "rooms": 10,
      "formats": [
        "2D",
        "3D",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "Ticket de referencia (Sala 4) impreso como 'Hoyts Moreno'. La web escribe 'Av. Victoria' (typo).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666"
      ],
      "confidence": {
        "name": "media",
        "address": "alta",
        "cuit": "alta",
        "incaa_code": "alta",
        "ce": "alta",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "moron",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Morón",
      "legacy_ticket_name": "Hoyts Morón",
      "city": "Morón",
      "province": "Buenos Aires",
      "address": "J. M. de Rosas 658",
      "address_full": "Av. Juan Manuel de Rosas 658, Plaza Oeste Shopping, Morón, Buenos Aires",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 8,
      "formats": [
        "2D",
        "3D",
        "D-BOX"
      ],
      "notes": "Ex Hoyts Morón.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "malvinas-argentinas",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Malvinas Argentinas",
      "legacy_ticket_name": null,
      "city": "Malvinas Argentinas",
      "province": "Buenos Aires",
      "address": "Av. Pte. Illia 3770",
      "address_full": "Av. Pte. Arturo Illia 3770 (Ruta 8), Shopping Terrazas de Mayo, Malvinas Argentinas, Buenos Aires",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 10,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://bafilma.gba.gob.ar/taxonomy/term/6666",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "rosario",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Rosario",
      "legacy_ticket_name": "Hoyts Rosario",
      "city": "Rosario",
      "province": "Santa Fe",
      "address": "Nansen 255 ROS",
      "address_full": "Nansen 255, Portal Rosario Shopping, Rosario, Santa Fe",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 8,
      "formats": [
        "2D",
        "3D",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "Ex Hoyts Rosario (abrió 2015 con 8 salas).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://www.lacapital.com.ar/la-ciudad/los-cines-la-cadena-internacional-hoyts-llegan-al-portal-rosario-shopping-n477569.html"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "media",
        "formats": "alta"
      }
    },
    {
      "id": "santa-fe",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Santa Fe",
      "legacy_ticket_name": null,
      "city": "Santa Fe",
      "province": "Santa Fe",
      "address": "Dique 1 Pto. Santa Fe",
      "address_full": "Dique 1, Puerto de Santa Fe, Ribera Shopping, Santa Fe",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 7,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "Cinema Treasures lo lista como 'Cinemark La Ribera' (atribuido a Rosario por error).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "baja",
        "formats": "alta"
      }
    },
    {
      "id": "patio-olmos",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Patio Olmos",
      "legacy_ticket_name": "Hoyts Patio Olmos",
      "city": "Córdoba",
      "province": "Córdoba",
      "address": "Vélez Sarsfield 361",
      "address_full": "Av. Vélez Sarsfield 361, Patio Olmos Shopping, Córdoba",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 6,
      "formats": [
        "2D",
        "3D"
      ],
      "notes": "Ex Hoyts Patio Olmos.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://www.otroscines.com/post/la-cadena-cinemark-hoyts-tambien-reabre-sus-complejos-en-cordoba"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "baja",
        "formats": "alta"
      }
    },
    {
      "id": "nuevo-centro",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Nuevo Centro",
      "legacy_ticket_name": "Hoyts Nuevo Centro",
      "city": "Córdoba",
      "province": "Córdoba",
      "address": "Duarte Quirós 1400",
      "address_full": "Duarte Quirós 1400, Nuevo Centro Shopping, Córdoba",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 12,
      "formats": [
        "2D",
        "3D",
        "D-BOX"
      ],
      "notes": "Ex Hoyts Nuevo Centro. Cantidad de salas no verificada.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://www.otroscines.com/post/la-cadena-cinemark-hoyts-tambien-reabre-sus-complejos-en-cordoba"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "baja",
        "formats": "alta"
      }
    },
    {
      "id": "mendoza",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Mendoza",
      "legacy_ticket_name": null,
      "city": "Godoy Cruz",
      "province": "Mendoza",
      "address": "San Martín Sur 2875",
      "address_full": "Av. San Martín Sur 2875, Palmares Open Mall, Godoy Cruz, Mendoza",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 10,
      "formats": [
        "2D",
        "3D",
        "XD",
        "Comfort",
        "Infinity Vision"
      ],
      "notes": "Cinema Treasures: 'Cinemark Palmares'.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://cinematreasures.org/chains/994"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "neuquen",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Neuquén",
      "legacy_ticket_name": null,
      "city": "Neuquén",
      "province": "Neuquén",
      "address": "Av. Dr. Ramón 355 NQN",
      "address_full": "Av. Dr. Ramón 355, Alto Comahue Shopping, Neuquén",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 6,
      "formats": [
        "2D",
        "3D",
        "XD",
        "D-BOX",
        "Infinity Vision"
      ],
      "notes": "Abrió fines de 2018 (6 salas, 1.218 butacas). La web lo escribe 'Neuquen' sin tilde.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://mercado.com.ar/protagonistas/cinemark-inaugura-un-nuevo-complejo-de-cines-en-la-ciudad-de-neuquen"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "alta",
        "formats": "alta"
      }
    },
    {
      "id": "salta-alto-noa",
      "brand": "Cinemark",
      "origin_brand": "Hoyts",
      "name": "Salta Alto NOA",
      "legacy_ticket_name": "Hoyts Salta Alto NOA",
      "city": "Salta",
      "province": "Salta",
      "address": "Av. Bicentenario 702",
      "address_full": "Av. del Bicentenario de la Batalla de Salta 702, Alto NOA Shopping, Salta",
      "cuit": "30-69345924-5",
      "company": "HOYTS GENERAL CINEMA DE ARGENTINA S.A.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-586",
      "rooms": 8,
      "formats": [
        "2D",
        "3D",
        "D-BOX"
      ],
      "notes": "Ex 'Hoyts NOA'.",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios",
        "https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark",
        "https://www.boletinoficial.gob.ar/detalleAviso/primera/190124/20180821"
      ],
      "confidence": {
        "name": "media",
        "address": "media",
        "cuit": "media",
        "incaa_code": "baja",
        "ce": "media",
        "rooms": "baja",
        "formats": "alta"
      }
    },
    {
      "id": "salta-hiper-libertad",
      "brand": "Cinemark",
      "origin_brand": "Cinemark",
      "name": "Salta Hiper Libertad",
      "legacy_ticket_name": null,
      "city": "Salta",
      "province": "Salta",
      "address": "Mons. Tavella 4400",
      "address_full": "Av. Monseñor Tavella 4400, Paseo Libertad (Hiper Libertad), Salta",
      "cuit": "30-68730712-3",
      "company": "CINEMARK ARGENTINA S.R.L.",
      "incaa_code": null,
      "incaa_code_sala": null,
      "incaa_codes_by_sala": {},
      "ce": "600-416",
      "rooms": 5,
      "formats": [
        "2D",
        "3D",
        "Infinity Vision"
      ],
      "notes": "Abrió 2016 con 5 salas según prensa (dato a verificar).",
      "sources": [
        "https://www.cinemark.com.ar/cines",
        "https://www.cinemark.com.ar/precios"
      ],
      "confidence": {
        "name": "alta",
        "address": "media",
        "cuit": "alta",
        "incaa_code": "baja",
        "ce": "alta",
        "rooms": "media",
        "formats": "alta"
      }
    }
  ]
};

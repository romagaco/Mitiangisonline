/**
 * Configuración centralizada del catálogo 1/64.
 * Edita estos valores para personalizar tu tienda sin tocar la lógica de la aplicación.
 */

export const SHEET_REFERENCE = {
  /** ID de referencia de la hoja de cálculo de Google Sheets */
  SPREADSHEET_ID: '1dBczL9UVELBXFuzk79419pDa4ixo8PIg4n1n7Dy9bMo',
  /** Nombre exacto de la pestaña del inventario */
  SHEET_NAME: 'Autos 1/64',
} as const;

export const CONFIG = {
  /**
   * URL del CSV publicado de Google Sheets.
   *
   * Opción A (Publicar en la web -> CSV):
   *   https://docs.google.com/spreadsheets/d/e/2PACX-XXXX/pub?gid=0&single=true&output=csv
   *
   * Opción B (Hoja compartida con "Cualquier persona con el enlace puede ver"):
   *   https://docs.google.com/spreadsheets/d/1dBczL9UVELBXFuzk79419pDa4ixo8PIg4n1n7Dy9bMo/gviz/tq?tqx=out:csv&sheet=Autos%201%2F64
   */
  SHEET_CSV_URL: `https://docs.google.com/spreadsheets/d/${SHEET_REFERENCE.SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(SHEET_REFERENCE.SHEET_NAME)}`,

  /** Número de WhatsApp con código de país (Guatemala: 502 + 8 dígitos, sin signos ni espacios) */
  WHATSAPP_NUMBER: '50242661562',

  /** Nombre visible de la tienda/colección */
  STORE_NAME: 'Tianguis Mixco',

  /** Descripción corta para SEO y vista previa en WhatsApp / Facebook */
  STORE_DESCRIPTION:
    'Tianguis Mixco — Catálogo interactivo de autos a escala 1/64 (Hot Wheels y Matchbox) con inventario en tiempo real. Envíos a toda Guatemala y pago contra entrega.',

  /** Muestra u oculta los precios globalmente en tarjetas, modal y carrito */
  SHOW_PRICES: true,

  /** Símbolo de moneda local */
  CURRENCY_SYMBOL: 'Q',

  /** Clave de localStorage para conservar la selección del comprador */
  STORAGE_KEY: 'coleccion_164_gt_selection_v1',
} as const;

/**
 * Configuración centralizada del catálogo 1/64.
 * Edita estos valores para personalizar tu tienda sin tocar la lógica de la aplicación.
 */

export const SHEET_REFERENCE = {
  /** ID de referencia de la hoja de cálculo de Google Sheets */
  SPREADSHEET_ID: '1dBczL9UVELBXFuzk79419pDa4ixo8PIg4n1n7Dy9bMo',
  /** Nombre exacto de la pestaña principal del inventario */
  SHEET_NAME: 'Autos 1/64',
} as const;

export function buildSheetCsvUrl(sheetName: string): string {
  return `https://docs.google.com/spreadsheets/d/${SHEET_REFERENCE.SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
}

export type CatalogTabId = 'autos' | 'especiales' | 'accesorios';

export interface CatalogTabConfig {
  id: CatalogTabId;
  label: string;
  sheetName: string;
  csvUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  quickSearches: readonly string[];
  emptyTitle: string;
  emptyDescription: string;
}

export const CATALOG_TABS: readonly CatalogTabConfig[] = [
  {
    id: 'autos',
    label: 'Autos 1/64',
    sheetName: SHEET_REFERENCE.SHEET_NAME,
    csvUrl: buildSheetCsvUrl(SHEET_REFERENCE.SHEET_NAME),
    heroTitle: '¿Qué pieza buscas hoy?',
    heroSubtitle:
      'Explora nuestro inventario 1/64 en tiempo real. Busca por modelo, marca, año o número de pieza.',
    searchPlaceholder: 'Ej. Porsche 911, Civic, Nissan GT-R, Matchbox...',
    quickSearches: ['Porsche', 'Nissan', 'Honda', 'Ferrari', 'Matchbox', '2024'],
    emptyTitle: 'Sin piezas disponibles por ahora',
    emptyDescription:
      'Cuando agregues autos en inventario dentro de la hoja principal aparecerán aquí automáticamente.',
  },
  {
    id: 'especiales',
    label: 'Piezas especiales',
    sheetName: 'Hoja 2',
    csvUrl: buildSheetCsvUrl('Hoja 2'),
    heroTitle: 'Piezas especiales de colección',
    heroSubtitle:
      'Ediciones limitadas, Premium, Treasure Hunt y modelos destacados sincronizados en vivo.',
    searchPlaceholder: 'Ej. Premium, RLC, Treasure Hunt, Porsche...',
    quickSearches: ['Premium', 'Treasure Hunt', 'Porsche', 'Ferrari', 'JDM'],
    emptyTitle: 'Próximamente en Piezas especiales',
    emptyDescription:
      'Esta sección aún no tiene piezas publicadas. En cuanto se agreguen artículos en inventario aparecerán aquí automáticamente.',
  },
  {
    id: 'accesorios',
    label: 'Accesorios',
    sheetName: 'Hoja 3',
    csvUrl: buildSheetCsvUrl('Hoja 3'),
    heroTitle: 'Accesorios para tu colección',
    heroSubtitle:
      'Protectores, exhibidores, dioramas, llantas y complementos para escala 1/64.',
    searchPlaceholder: 'Ej. Protector, exhibidor, diorama, llantas...',
    quickSearches: ['Protector', 'Exhibidor', 'Diorama', 'Llantas', 'Estuche'],
    emptyTitle: 'Próximamente en Accesorios',
    emptyDescription:
      'Esta sección aún no tiene accesorios publicados. En cuanto se agreguen artículos en inventario aparecerán aquí automáticamente.',
  },
] as const;

export const CONFIG = {
  /**
   * URL del CSV publicado de Google Sheets (pestaña principal).
   */
  SHEET_CSV_URL: buildSheetCsvUrl(SHEET_REFERENCE.SHEET_NAME),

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

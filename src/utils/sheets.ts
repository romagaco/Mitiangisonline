import Papa from 'papaparse';
import { getDriveImageUrl } from './drive';

export interface CarItem {
  /** Número de referencia estable correspondiente a su posición en la hoja (#1, #2, ...) */
  id: number;
  /** Etiqueta de referencia formateada (ej. "#75") */
  ref: string;
  /** Valor original de la columna marca (ej. "Hot Wheels (Porsche)") */
  rawBrand: string;
  /** Fabricante de la escala (ej. "Hot Wheels", "Matchbox") */
  manufacturer: string;
  /** Marca del vehículo extraída para filtros (ej. "Porsche", "Ferrari", "Otros") */
  vehicleBrand: string;
  /** Nombre del modelo */
  model: string;
  /** Año de producción / edición */
  year: string;
  /** Precio numérico parseado en Quetzales (null si no es válido) */
  price: number | null;
  /** Texto original o formateado del precio */
  priceRaw: string;
  /** URL original en Google Drive */
  driveUrl: string;
  /** URL optimizada para tarjeta (w800) */
  imageUrl: string;
  /** URL de alta resolución para Lightbox (w1200) */
  highResImageUrl: string;
  /** Estado normalizado */
  status: string;
}

/**
 * Normaliza encabezados de CSV eliminando acentos, espacios extra y mayúsculas.
 */
function normalizeHeader(header: string): string {
  return header
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Extrae el valor numérico de un precio en Quetzales.
 * Soporta formato con punto decimal ("Q30.00", "Q 1,250.50") y
 * formato regional con coma decimal ("Q20,00", "Q 1.250,50").
 */
export function parsePrice(raw: string | undefined): number | null {
  if (!raw) return null;
  let cleaned = raw.replace(/[Qq$€\s]/g, '').trim();
  if (!cleaned) return null;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    // El último separador presente es el separador decimal
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Si termina en ,d o ,dd (ej. 20,00 o 20,5) es decimal; si no, es separador de miles
    if (/,\d{1,2}$/.test(cleaned)) {
      cleaned = cleaned.replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasDot) {
    // Si tiene múltiples puntos o patrón de miles (ej. 1.250), quitar puntos
    if ((cleaned.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(cleaned)) {
      cleaned = cleaned.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Extrae la marca del vehículo desde la columna `marca`.
 * Ej: "Hot Wheels (Porsche)" -> { manufacturer: "Hot Wheels", vehicleBrand: "Porsche" }
 * Si no tiene paréntesis, usa el texto principal (ej. "Hot Wheels") o "Otros".
 */
export function parseBrandInfo(rawBrand: string): {
  manufacturer: string;
  vehicleBrand: string;
} {
  const cleaned = (rawBrand || '').trim();
  if (!cleaned) {
    return { manufacturer: 'Otros', vehicleBrand: 'Otros' };
  }

  const parenMatch = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const manufacturer = parenMatch[1].trim() || 'Otros';
    const inner = parenMatch[2].trim();
    return {
      manufacturer,
      vehicleBrand: inner || manufacturer || 'Otros',
    };
  }

  return {
    manufacturer: cleaned,
    vehicleBrand: cleaned,
  };
}

/**
 * Formatea un precio numérico con símbolo de moneda.
 */
export function formatPrice(price: number | null, currencySymbol = 'Q'): string {
  if (price === null) return 'Consultar';
  return `${currencySymbol}${price.toFixed(2)}`;
}

/**
 * Detecta filas vacías o la fila final de resumen ("Total estimado").
 */
function isIgnoredSummaryOrEmptyRow(values: string[]): boolean {
  const nonEmpty = values.map((v) => v.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return true;

  return nonEmpty.some((val) => {
    const lower = val.toLowerCase();
    return lower.includes('total estimado') || lower === 'total';
  });
}

/**
 * Busca un valor de columna usando posibles nombres normalizados.
 */
function getField(
  row: Record<string, string>,
  candidates: string[]
): string {
  for (const key of candidates) {
    if (key in row && row[key] !== undefined) {
      return String(row[key]).trim();
    }
  }
  return '';
}

/**
 * Parsea el contenido CSV de Google Sheets y filtra únicamente los autos en Inventario.
 */
export function parseCatalogCsv(csvText: string): CarItem[] {
  const trimmed = csvText.trim();
  if (!trimmed) return [];

  // Protección común: si la hoja no es pública, Google devuelve una página HTML de inicio de sesión.
  if (/^\s*<!doctype html/i.test(trimmed) || /^\s*<html/i.test(trimmed)) {
    throw new Error(
      'La hoja de Google Sheets no es pública o devolvió HTML en lugar de CSV. Verifica los permisos de publicación.'
    );
  }

  const parsed = Papa.parse<Record<string, string>>(trimmed, {
    header: true,
    skipEmptyLines: false,
    transformHeader: normalizeHeader,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(
      `Error al interpretar el archivo CSV: ${parsed.errors[0].message}`
    );
  }

  const items: CarItem[] = [];

  parsed.data.forEach((row, index) => {
    const values = Object.values(row).map((v) => String(v ?? ''));
    if (isIgnoredSummaryOrEmptyRow(values)) return;

    const statusRaw = getField(row, ['estado', 'status', 'disponibilidad']);
    const normalizedStatus = statusRaw.trim().toLowerCase();

    // Regla crítica: mostrar únicamente los autos cuyo Estado sea exactamente "inventario"
    if (normalizedStatus !== 'inventario') return;

    const rawBrand = getField(row, ['marca', 'brand']);
    const model = getField(row, ['modelo', 'model', 'nombre']);
    const year = getField(row, [
      'ano de produccion',
      'año de produccion',
      'ano',
      'year',
    ]);
    const priceRaw = getField(row, [
      'precio sugerido quetzales',
      'precio sugerido',
      'precio',
      'price',
    ]);
    const driveUrl = getField(row, [
      'foto de drive',
      'foto',
      'imagen',
      'image',
    ]);

    if (!model && !rawBrand) return;

    // Número de referencia basado en su índice real de fila de datos (1-based)
    const refNumber = index + 1;
    const { manufacturer, vehicleBrand } = parseBrandInfo(rawBrand);
    const price = parsePrice(priceRaw);

    items.push({
      id: refNumber,
      ref: `#${refNumber}`,
      rawBrand: rawBrand || 'Sin marca',
      manufacturer,
      vehicleBrand,
      model: model || 'Modelo sin especificar',
      year: year || '—',
      price,
      priceRaw,
      driveUrl,
      imageUrl: getDriveImageUrl(driveUrl, 800),
      highResImageUrl: getDriveImageUrl(driveUrl, 1200),
      status: normalizedStatus,
    });
  });

  return items;
}

/**
 * Descarga en tiempo real el CSV desde Google Sheets y retorna el inventario disponible.
 */
export async function fetchCatalogCars(csvUrl: string): Promise<CarItem[]> {
  if (!csvUrl || !csvUrl.trim()) {
    throw new Error('No se ha configurado la URL del Google Sheet en src/config.ts.');
  }

  let response: Response;
  try {
    response = await fetch(csvUrl, {
      method: 'GET',
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'No se pudo conectar con Google Sheets. Verifica tu conexión a internet o los permisos de la hoja.'
    );
  }

  if (!response.ok) {
    throw new Error(
      `Google Sheets respondió con error HTTP ${response.status}. Asegúrate de haber publicado la hoja como CSV.`
    );
  }

  const csvText = await response.text();
  return parseCatalogCsv(csvText);
}

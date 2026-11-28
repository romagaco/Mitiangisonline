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
 * Busca el índice de una columna usando posibles nombres normalizados.
 */
function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const key of candidates) {
    const idx = headers.indexOf(key);
    if (idx !== -1) return idx;
  }
  return -1;
}

/**
 * Si la columna de precio perdió su encabezado (celda vacía en Google Sheets),
 * la detecta automáticamente buscando la columna sin asignar cuyos valores
 * parezcan precios en Quetzales (ej. "Q20,00" o "25.00").
 */
function inferPriceColumnIndex(
  dataRows: string[][],
  headers: string[],
  usedIndices: Set<number>
): number {
  const sampleRows = dataRows.slice(0, 30);
  let bestIdx = -1;
  let bestScore = 0;

  for (let col = 0; col < headers.length; col++) {
    if (usedIndices.has(col)) continue;
    // Priorizar columnas sin encabezado o no reconocidas
    let currencyOrDecimalMatches = 0;
    let numericMatches = 0;

    for (const row of sampleRows) {
      const val = String(row[col] ?? '').trim();
      if (!val) continue;
      if (parsePrice(val) !== null) {
        numericMatches++;
        if (/^[Qq$€]\s*\d/.test(val) || /^\d+[.,]\d{1,2}$/.test(val)) {
          currencyOrDecimalMatches++;
        }
      }
    }

    const headerBonus = headers[col] === '' ? 2 : 0;
    const score =
      currencyOrDecimalMatches * 4 + numericMatches + (numericMatches > 0 ? headerBonus : 0);

    if (numericMatches > 0 && score > bestScore) {
      bestScore = score;
      bestIdx = col;
    }
  }

  return bestIdx;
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

  const parsed = Papa.parse<string[]>(trimmed, {
    header: false,
    skipEmptyLines: false,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(
      `Error al interpretar el archivo CSV: ${parsed.errors[0].message}`
    );
  }

  const rows = parsed.data;
  if (rows.length <= 1) return [];

  const headers = rows[0].map((h) => normalizeHeader(String(h ?? '')));
  const dataRows = rows.slice(1);

  const statusIdx = findColumnIndex(headers, ['estado', 'status', 'disponibilidad']);
  const brandIdx = findColumnIndex(headers, ['marca', 'brand']);
  const modelIdx = findColumnIndex(headers, ['modelo', 'model', 'nombre']);
  const yearIdx = findColumnIndex(headers, [
    'ano de produccion',
    'año de produccion',
    'ano',
    'year',
  ]);
  const driveIdx = findColumnIndex(headers, [
    'foto de drive',
    'foto',
    'imagen',
    'image',
  ]);

  let priceIdx = findColumnIndex(headers, [
    'precio sugerido quetzales',
    'precio sugerido',
    'precio',
    'price',
  ]);
  if (priceIdx === -1) {
    priceIdx = headers.findIndex((h) => h.includes('precio') || h.includes('price'));
  }
  if (priceIdx === -1) {
    const usedIndices = new Set(
      [statusIdx, brandIdx, modelIdx, yearIdx, driveIdx].filter((i) => i !== -1)
    );
    priceIdx = inferPriceColumnIndex(dataRows, headers, usedIndices);
  }

  const items: CarItem[] = [];

  dataRows.forEach((row, index) => {
    const values = row.map((v) => String(v ?? ''));
    if (isIgnoredSummaryOrEmptyRow(values)) return;

    const getCell = (idx: number): string =>
      idx >= 0 && idx < values.length ? values[idx].trim() : '';

    const statusRaw = getCell(statusIdx);
    const normalizedStatus = statusRaw.trim().toLowerCase();

    // Regla crítica: mostrar únicamente los autos cuyo Estado sea exactamente "inventario"
    if (normalizedStatus !== 'inventario') return;

    const rawBrand = getCell(brandIdx);
    const model = getCell(modelIdx);
    const year = getCell(yearIdx);
    const priceRaw = getCell(priceIdx);
    const driveUrl = getCell(driveIdx);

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

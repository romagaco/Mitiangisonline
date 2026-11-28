/**
 * Utilidades para convertir enlaces compartidos de Google Drive en imágenes embebibles
 * mediante el endpoint de thumbnails de Drive.
 */

export const PLACEHOLDER_IMAGE_DATA_URL =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" fill="none">
      <rect width="600" height="600" fill="#111827"/>
      <rect x="24" y="24" width="552" height="552" rx="28" stroke="#1e293b" stroke-width="4" stroke-dasharray="10 10"/>
      <path d="M165 340l35-70c10-20 30-34 54-34h92c24 0 44 14 54 34l35 70c8 4 13 12 13 21v18a14 14 0 0 1-14 14h-26a40 40 0 0 1-80 0h-56a40 40 0 0 1-80 0h-26a14 14 0 0 1-14-14v-18c0-9 5-17 13-21z" fill="#1e293b" stroke="#475569" stroke-width="6"/>
      <circle cx="222" cy="390" r="24" fill="#0f172a" stroke="#64748b" stroke-width="6"/>
      <circle cx="378" cy="390" r="24" fill="#0f172a" stroke="#64748b" stroke-width="6"/>
      <text x="300" y="468" text-anchor="middle" fill="#64748b" font-family="system-ui, sans-serif" font-size="22" font-weight="600">Foto no disponible</text>
    </svg>`
  );

const DRIVE_FILE_D_REGEX = /\/d\/([a-zA-Z0-9_-]+)/;
const DRIVE_ID_PARAM_REGEX = /[?&]id=([a-zA-Z0-9_-]+)/;

/**
 * Extrae el FILE_ID de un enlace estándar de Google Drive.
 */
export function extractDriveFileId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const dMatch = trimmed.match(DRIVE_FILE_D_REGEX);
  if (dMatch?.[1]) return dMatch[1];

  const idMatch = trimmed.match(DRIVE_ID_PARAM_REGEX);
  if (idMatch?.[1]) return idMatch[1];

  return null;
}

/**
 * Convierte un enlace de Google Drive a su URL de thumbnail renderizable en <img>.
 * Si la URL ya es una imagen externa válida que no pertenece a Drive, la devuelve sin cambios.
 */
export function getDriveImageUrl(url: string, size = 800): string {
  if (!url || typeof url !== 'string') return PLACEHOLDER_IMAGE_DATA_URL;
  const trimmed = url.trim();
  if (!trimmed) return PLACEHOLDER_IMAGE_DATA_URL;

  const fileId = extractDriveFileId(trimmed);
  if (fileId) {
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${size}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return PLACEHOLDER_IMAGE_DATA_URL;
}

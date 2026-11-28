# Colección 1/64 GT — Catálogo Web (Astro + Tailwind + Bun)

Catálogo web estático, rápido y responsivo para autos a escala 1/64 (**Hot Wheels / Matchbox**), construido con **Astro**, **Tailwind CSS** y **Bun**, listo para desplegarse gratis en **GitHub Pages**.

El inventario se consulta **en tiempo real** directamente desde **Google Sheets** en el navegador del cliente, por lo que no necesitas volver a compilar ni redesplegar el sitio cada vez que vendes o agregas un auto.

---

## Requisitos previos

- [Bun](https://bun.sh/) instalado (`v1.2+` recomendado).

## Desarrollo local

```bash
# 1. Instalar dependencias
bun install

# 2. Iniciar servidor de desarrollo
bun run dev

# 3. Ejecutar pruebas unitarias (parseo CSV y URLs de Drive)
bun test

# 4. Compilar versión de producción (genera ./dist)
bun run build
```

---

## Configuración paso a paso

### 1. Publicar la hoja de Google Sheets como CSV

La hoja de referencia actual es `1dBczL9UVELBXFuzk79419pDa4ixo8PIg4n1n7Dy9bMo` (pestaña `Autos 1/64`).

Puedes habilitar la lectura pública de dos maneras:

1. **Opción recomendada (Publicar en la web):**
   - Abre tu hoja en Google Sheets.
   - Ve a **Archivo → Compartir → Publicar en la web**.
   - En el primer desplegable elige la pestaña **`Autos 1/64`** (en lugar de "Todo el documento").
   - En el segundo desplegable elige **Valores separados por comas (.csv)**.
   - Haz clic en **Publicar** y copia el enlace generado.
   - Pega ese enlace en `SHEET_CSV_URL` dentro de `src/config.ts`.
2. **Opción alternativa (Enlace público de solo lectura):**
   - Haz clic en **Compartir** → **Acceso general** → **Cualquier persona con el enlace** (**Lector**).
   - La URL por defecto configurada en `src/config.ts` (`.../gviz/tq?tqx=out:csv&sheet=Autos%201%2F64`) funcionará automáticamente.

#### Estructura esperada de columnas (fila 1)
- `marca` (ej. `Hot Wheels (Porsche)`, `Matchbox (Volkswagen)`)
- `modelo` (ej. `Porsche 911 Carrera RS 2.7`)
- `año de producción` (ej. `2024 (modelo 1973)`)
- `precio sugerido quetzales` (ej. `Q30.00`)
- `foto de drive` (enlace de Google Drive)
- `Estado` (`Inventario` para mostrarlo en el catálogo; `Vendido` para ocultarlo automáticamente)

---

### 2. Permisos públicos en la carpeta de fotos de Google Drive

Para que las fotografías carguen en las tarjetas y el modal:

1. Abre tu carpeta **`Autos`** en Google Drive.
2. Haz clic derecho sobre la carpeta → **Compartir → Compartir**.
3. En **Acceso general**, selecciona **Cualquier persona con el enlace** y asegúrate de que el rol sea **Lector**.
4. Guarda los cambios. Todos los archivos dentro de la carpeta heredarán el permiso de lectura.

---

### 3. Configurar tu número de WhatsApp y ajustes de la tienda

Edita el archivo `src/config.ts`:

```ts
export const CONFIG = {
  SHEET_CSV_URL: 'https://docs.google.com/spreadsheets/d/...',
  WHATSAPP_NUMBER: '50212345678', // Código de país 502 + tu número de 8 dígitos
  STORE_NAME: 'Colección 1/64 GT',
  SHOW_PRICES: true,              // Cambia a false si deseas ocultar precios
  CURRENCY_SYMBOL: 'Q',
  STORAGE_KEY: 'coleccion_164_gt_selection_v1',
} as const;
```

---

### 4. Activar GitHub Pages

El proyecto ya incluye el flujo automático en `.github/workflows/deploy.yml`.

1. Crea un repositorio en GitHub y sube este proyecto a la rama `main`.
2. En tu repositorio de GitHub, ve a **Settings → Pages**.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Cada `git push` a `main` compilará el proyecto con **Bun** y lo publicará automáticamente en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.
   - *Nota:* Si usas un dominio personalizado o un repositorio `<tu-usuario>.github.io`, ajusta `BASE_PATH` en `.github/workflows/deploy.yml` a `/`.

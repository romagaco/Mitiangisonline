# Especificación de Proyecto: Catálogo Web de Autos a Escala 1/64 (Astro + GitHub Pages)

## 1. Objetivo del Proyecto
Crear una aplicación web estática, rápida y moderna usando **Astro** y **Tailwind CSS**, alojada gratuitamente en **GitHub Pages**, que funcione como un catálogo interactivo de autos a escala 1/64 (Hot Wheels / Matchbox). 

El inventario debe actualizarse **en tiempo real** leyendo directamente desde una hoja de cálculo de **Google Sheets** (sin necesidad de volver a compilar o redesplegar el sitio cada vez que se vende un auto).

---

## 2. Stack Tecnológico y Despliegue
* **Framework:** Astro (última versión estable).
* **Estilos:** Tailwind CSS (diseño *mobile-first*, ya que el 90% del tráfico vendrá de WhatsApp, Facebook Marketplace e Instagram).
* **Interactividad:** TypeScript puro en scripts de cliente de Astro (o Preact si se prefiere para el estado del carrito/filtros, manteniendo el bundle ultraligero).
* **Hosting:** GitHub Pages.
* **CI/CD:** Incluir el archivo `.github/workflows/deploy.yml` configurado para compilar y desplegar automáticamente en GitHub Pages al hacer push a `main`.
* **Configuración de Astro (`astro.config.mjs`):** Preparado con `site` y `base` parametrizables para GitHub Pages.

---

## 3. Fuente de Datos (Google Sheets + Google Drive)

### 3.1. Conexión a Google Sheets (Client-Side)
Para que los cambios de inventario se reflejen sin redesplegar GitHub Pages, la web debe hacer `fetch` desde el navegador del cliente al archivo CSV publicado de Google Sheets.

* **Archivo de configuración centralizado (`src/config.ts`):**
  Crear un archivo de configuración fácil de editar por el dueño con:
  * `SHEET_CSV_URL`: URL del CSV publicado de Google Sheets (incluir como referencia el ID actual de la hoja: `1dBczL9UVELBXFuzk79419pDa4ixo8PIg4n1n7Dy9bMo` y pestaña `Autos 1/64`).
  * `WHATSAPP_NUMBER`: Placeholder `"502XXXXXXXX"` (formato Guatemala).
  * `STORE_NAME`: `"Colección 1/64 GT"` (editable).
  * `SHOW_PRICES`: `true` (booleano para poder ocultar/mostrar precios globalmente si el dueño lo desea).
  * `CURRENCY_SYMBOL`: `"Q"`.

### 3.2. Estructura de Columnas del Google Sheet
La hoja `Autos 1/64` tiene las siguientes columnas (fila 1 son encabezados):
1. `marca`: Ej. `Hot Wheels (Porsche)`, `Matchbox (Volkswagen)`, `Hot Wheels (Ferrari)`.
2. `modelo`: Ej. `Porsche 911 Carrera RS 2.7`.
3. `año de producción`: Ej. `2024 (modelo 1973)`.
4. `precio sugerido quetzales`: Ej. `Q30.00` (limpiar símbolo `Q` y parsear a número para ordenamiento y sumas).
5. `foto de drive`: Enlace de Google Drive a la imagen del auto.
6. `Estado`: Valores posibles `Inventario` o `Vendido`.

### 3.3. Reglas de Parseo y Limpieza de Datos (CRÍTICO)
* **Parseador CSV robusto:** Usar un parser ligero (o `papaparse`) que maneje comillas y comas internas correctamente.
* **Filtrado de filas:**
  * Ignorar filas vacías y la fila final de resumen (`Total estimado`).
  * Mostrar **únicamente** los autos cuyo `Estado` (normalizado con `.trim().toLowerCase()`) sea exactamente `"inventario"`. Los autos marcados como `"vendido"` deben quedar ocultos automáticamente del catálogo.
  * Asignar un número de referencia (`#1`, `#2`, etc. correspondiente a su número de fila/índice en la hoja) para que comprador y vendedor puedan identificar cada pieza fácilmente.
* **Extracción de marca de vehículo:** Extraer automáticamente la sub-marca dentro de los paréntesis de la columna `marca` (ej. de `Hot Wheels (Porsche)` extraer `Porsche`; si no tiene paréntesis, usar `Hot Wheels` o `Otros`) para generar filtros limpios.

### 3.4. Transformación de Enlaces de Google Drive (CRÍTICO)
Los enlaces estándar de Google Drive (`https://drive.google.com/file/d/FILE_ID/view...` o `...id=FILE_ID`) no se renderizan directamente en etiquetas `<img>`.
* Crear una función utilitaria `getDriveImageUrl(url: string, size = 800)` que extraiga el `FILE_ID` mediante regex (`/\/d\/([a-zA-Z0-9_-]+)/` o `/id=([a-zA-Z0-9_-]+)/`) y devuelva:
  ```
  https://drive.google.com/thumbnail?id=${FILE_ID}&sz=w${size}
  ```
* Las etiquetas `<img>` deben incluir `loading="lazy"`, `decoding="async"`, `referrerpolicy="no-referrer"` y un manejador `onerror` que muestre un placeholder elegante si una foto no carga.

---

## 4. Diseño Visual y Experiencia de Usuario (UI/UX)

### 4.1. Estética
* Estilo **moderno, automotriz y de colección** (modo oscuro elegante por defecto: fondo `#0f172a` / `#111827`, tarjetas con bordes sutiles, acentos en rojo/ámbar/dorado estilo *motorsport* y excelente contraste para que las fotos de los autos destaquen).
* Totalmente responsivo:
  * **Móvil:** 2 columnas compactas (ideal para explorar rápido desde el teléfono).
  * **Tablet:** 3 columnas.
  * **Escritorio:** 4 columnas.

### 4.2. Secciones y Componentes
1. **Header / Hero compacto:**
   * Título de la colección, contador dinámico de piezas disponibles (ej. *"82 piezas disponibles"*).
   * Banner informativo sutil de confianza: *"Envíos a toda Guatemala • Pago contra entrega disponible"*.
2. **Barra de Búsqueda y Filtros (Sticky en móvil/desktop):**
   * **Buscador en tiempo real** por modelo, marca o año.
   * **Pills/Chips de filtro rápido por marca** (scroll horizontal en móvil): *Todos*, *Porsche*, *Ferrari*, *Lamborghini*, *Ford*, *Chevrolet*, *Nissan*, *Audi*, *Personajes/Temáticos*, etc. (generados dinámicamente según los autos disponibles).
   * **Selector de orden:** Por defecto (orden de hoja), Menor a mayor precio, Mayor a menor precio, A-Z.
3. **Tarjeta de Producto (Car Card):**
   * Foto del auto en proporción cuadrada o `4:5` con efecto zoom suave al pasar el mouse y clic para abrir **Lightbox/Modal en pantalla completa**.
   * Etiqueta/badge discreta con el número de pieza (`#75`) y la marca del vehículo.
   * Nombre del modelo y año de producción.
   * Precio en Quetzales (`Q45.00`), condicionado a `SHOW_PRICES`.
   * Botón de acción claro: **"+ Seleccionar"** (cambia a **"✓ Seleccionado"** en verde/acento cuando está en la lista del comprador).
4. **Estado de Carga (Skeleton Loader):**
   * Mostrar tarjetas *skeleton* animadas mientras se descarga el CSV de Google Sheets para que la carga se sienta instantánea y fluida.
5. **Modal de Detalle (Lightbox):**
   * Al tocar la foto de un auto, abrir un modal con la imagen en alta resolución (`sz=w1200`), todos los detalles del auto y botón para seleccionarlo o consultar directamente por esa pieza.

---

## 5. Carrito de Selección y Cierre por WhatsApp (Flujo de Venta)
Como los clientes suelen comprar lotes de 3 o 4 autos:
* **Botón flotante inferior ("Mi Selección"):** Aparece automáticamente cuando el usuario selecciona al menos 1 auto. Muestra la cantidad de piezas seleccionadas y el subtotal estimado en Quetzales.
* **Drawer / Modal de Resumen:** Al hacer clic en el botón flotante, despliega la lista de autos elegidos con opción de quitar cualquiera y un botón principal verde: **"Pedir por WhatsApp"**.
* **Mensaje prellenado de WhatsApp:** Al presionar el botón, redirige a `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}` con un texto bien formateado:
  ```text
  ¡Hola! Me interesan estas piezas de tu catálogo 1/64:
  - #8 Porsche 911 Carrera RS 2.7 (Q30.00)
  - #27 Ferrari FF (Q45.00)
  - #75 Nissan Skyline GT-R (BNR34) (Q45.00)

  Total estimado: Q120.00
  ¿Siguen disponibles?
  ```
* Persistir la selección temporalmente en `localStorage` para que el comprador no pierda sus autos elegidos si recarga la página (validando que sigan en `Inventario` al recargar).

---

## 6. Información de Envíos (Footer / Modal Informativo)
Incluir una sección limpia al pie de página (o botón de *"¿Cómo comprar y envíos?"*) con:
* **Ciudad de Guatemala:** Entrega personal en puntos céntricos o envío con mensajería pago contra entrega.
* **Departamentos:** Envío seguro por Cargo Expreso / Forza Delivery (pago contra entrega disponible).
* **Nota:** Todas las piezas son sueltas (*loose*) en excelente estado de colección y se envían bien protegidas.

---

## 7. Estructura de Carpetas Sugerida
```text
/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Despliegue automático a GitHub Pages
├── public/
│   └── favicon.svg
├── src/
│   ├── config.ts               # Configuración (URL Sheet, WhatsApp, flags)
│   ├── layouts/
│   │   └── Layout.astro        # Layout base con SEO y OpenGraph (para vista previa en WhatsApp)
│   ├── utils/
│   │   ├── sheets.ts           # Fetch, parseo CSV y filtrado de Inventario
│   │   └── drive.ts            # Conversión de links de Google Drive a thumbnail
│   ├── components/
│   │   ├── Header.astro
│   │   ├── CatalogApp.astro    # Contenedor principal de filtros, grid, modal y carrito
│   │   └── Footer.astro
│   └── pages/
│       └── index.astro
├── astro.config.mjs
├── package.json
└── README.md                   # Instrucciones claras de configuración y despliegue
```

---

## 8. Entregables Esperados del Agente
1. Proyecto completo funcional en Astro + Tailwind CSS listo para `npm install && npm run dev`.
2. Metatags OpenGraph (`og:title`, `og:description`, `og:image`) en `Layout.astro` para que al compartir el enlace por WhatsApp o Facebook se vea una vista previa atractiva.
3. Manejo de errores elegante si la hoja no está publicada o no hay conexión.
4. `README.md` con los pasos exactos para:
   * Publicar la hoja de Google Sheets como CSV (`Archivo > Compartir > Publicar en la web > CSV`).
   * Configurar los permisos públicos de lectura en la carpeta `Autos` de Google Drive.
   * Configurar el número de WhatsApp en `src/config.ts` y activar GitHub Pages.
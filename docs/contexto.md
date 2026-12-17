# Contexto del Proyecto — CRR Facturador (`Facturador`)

**Ruta local del proyecto:** `C:\Users\croja\Downloads\PROGRA\Facturador`

**Empresa:** Constructora Rojas y Rojas (CRR Constructora)

**Dirección física:** Alajuela, San Antonio, Ciruelas, de la rotonda la patriótica 150m sureste, Calle Marginal Sur.

**Contacto:** `cmorales@construryr.com`

**Entorno de ejecución:** Laptop de oficina (Windows, operación 100% local / sin dependencia obligatoria de internet).

## 1. Alcance y Visión a Futuro (Por Fases)

Para garantizar que la aplicación se termine rápido, sea estable y permita relevo técnico sin fricción, se adopta una arquitectura **modular por fases** que entrega valor inmediato en la Fase 1 mientras deja los cimientos listos para crecer:

* **Fase 1 (Actual — MVP Funcional):**
  * Únicamente el módulo **Reporte Recibidor de Tierra (Botadero)** con el diseño exacto aprobado en hoja Carta (`215.9 mm x 279.4 mm`):
    * Encabezado con logotipo de **CRR Constructora**, título y **N° de Reporte consecutivo** editable con candado (ej. `00247`) + **Fecha del Reporte**.
    * Bloque limpio de **Cliente / A nombre de**.
    * Tabla de 6 columnas: `FECHAS`, `DESCRIPCIÓN`, `CANTIDAD`, `N° BOLETA`, `PRECIO UNITARIO (₡)`, `TOTAL (₡)`.
    * Marca de agua centrada y sutil del logotipo CRR detrás de las filas.
    * Bloque inferior de **Observaciones** y bloque de totales en colones: `SUBTOTAL`, `IVA (13%)` y `TOTAL FINAL`.
    * Pie de página con franja naranja (`GRACIAS POR SU CONFIANZA`) y dirección/correo en una sola línea.
  * Vista previa en pantalla dividida en tiempo real (formulario a la izquierda, hoja exacta a la derecha).
  * Exportación directa a **PDF vectorial** (`printToPDF`).
  * Persistencia local en **SQLite** con historial consultable, consecutivo automático y guardado de PDFs en la ruta elegida por el usuario (con opción de cambiarla o escoger ubicación puntual al exportar).

* **Fase 2 (Futuro — Expansión a Multi-módulo y Proformas):**
  * Pantalla de inicio con **3 tarjetas animadas y transiciones fluidas** (ej. *Framer Motion* o *View Transitions API*) para elegir qué hacer: **Reporte del Botadero**, **Facturas Proforma** y **Propuestas por Obra**.
  * Módulo **Facturas Proforma** con un motor único que soporte hasta **4 variantes configurables** (por ejemplo: columnas visibles, moneda colones/dólares, aplicación o exoneración de IVA, encabezados o términos específicos) sin duplicar lógica de cálculo.
  * Catálogos compartidos: directorio de clientes frecuente (autocompletado en los 3 módulos) y lista de partidas/servicios habituales.

* **Fase 3 (Futuro — Propuestas por Obra / Alta Variabilidad):**
  * Constructor visual **por bloques activables y reordenables** para generar documentos de múltiples páginas con paginación automática limpia (`break-inside: avoid`, `break-after: page`).
  * Bloques previstos: *Portada/introducción, Alcance, Tabla de partidas, Forma de pago/hitos, Cronograma, Exclusiones, Anexos fotográficos y Firmas*.
  * Biblioteca de cláusulas y alcances reutilizables para insertar párrafos estándar con un clic.

## 2. Previstas de Arquitectura (Qué dejar listo hoy para no reescribir mañana)

Aunque en la **Fase 1** solo se construirá la interfaz del Botadero, estas 6 previstas deben respetarse desde el primer día para que agregar las Fases 2 y 3 sea conectar piezas nuevas y no rehacer el programa:

1. **Base de datos multi-documento desde el inicio:**
   La tabla `documentos` ya incluye `tipo` (`'BOTADERO' | 'PROFORMA' | 'PROPUESTA'`), `variante` (`'ESTANDAR'` por ahora) y `version_plantilla` (`1`). La tabla `secuencias` maneja un contador independiente por cada `tipo`. Así, cuando entren Proformas y Propuestas, **no habrá que migrar ni romper el historial viejo**.

2. **Snapshot JSON inmutable (`datos_json`):**
   Nunca depender de enlaces "en vivo" hacia precios, clientes o dirección de la empresa para reconstruir un PDF pasado. Cada documento emitido guarda una fotografía completa en `datos_json` con los datos vigentes ese día (incluido el porcentaje de IVA y el texto exacto).

3. **Motor de cálculos desacoplado de la moneda y el impuesto fijo:**
   Aunque el Botadero siempre usa colones (`₡`) y `13%` de IVA, las funciones puras en `src/core/domain/` deben recibir `moneda` e `ivaPorcentaje` como parámetros (con valores por defecto `'CRC'` y `13`). Esto evita refactorizar fórmulas cuando las Proformas requieran dólares (`USD`) o exoneraciones.

4. **Registro de módulos y variantes (*Strategy / Registry Pattern*):**
   Mantener el shell de la app (`App.tsx`) separado de la lógica de cada documento. En Fase 1 `App.tsx` abre directo `botadero`; en Fase 2 solo se intercala la pantalla de selección con 3 tarjetas y se registran las 4 variantes de `proforma` como configuraciones declarativas.

5. **Contenedor de vista previa y paginación escalable (`@media print`):**
   Diseñar el visor derecho para que hoy muestre 1 hoja Carta exacta, pero estructurado en CSS para soportar `N` páginas apiladas en el futuro (útil para las Propuestas de la Fase 3).

6. **Ruta de salida elegida por el usuario (con organización opcional por tipo):**
   En lugar de fijar una carpeta rígida en el código, el usuario decide dónde descargar/guardar sus PDFs desde la Fase 1:
   * **Carpeta base configurable:** mediante el selector nativo del sistema (`dialog.showOpenDialog`) al configurar la app o al emitir el primer reporte. Esa preferencia se guarda en la tabla `configuracion` de SQLite (y no en el código), para poder cambiarla en cualquier momento y que no se pierda al actualizar la aplicación.
   * **Opción puntual «Guardar como…»:** al exportar un PDF, ofrecer también elegir una ubicación distinta para esa descarga específica (`dialog.showSaveDialog`), registrando la ruta exacta usada en `documentos.ruta_pdf`.
   * **Nombre sugerido y subcarpetas opcionales:** sugerir automáticamente `{consecutivo}_{cliente}.pdf` (ej. `00247_Cliente.pdf`) y ofrecer un ajuste opcional (*activable/desactivable*) para crear subcarpetas por tipo y fecha dentro de la ruta que eligió el usuario: `{ruta_elegida}/{tipo}/{año}/{mes}/{consecutivo}_{cliente}.pdf`. Así, cuando entren Proformas y Propuestas, el usuario decide si mantiene todo separado por carpeta o en un único lugar.

## 3. Stack Tecnológico Recomendado (Longevidad y Relevo)

Elegido priorizando **mantenibilidad a largo plazo** y facilidad para que cualquier desarrollador web retome el proyecto:

| Capa | Tecnología | Justificación para aplicaciones duraderas |
| :--- | :--- | :--- |
| **Empaquetado Desktop** | **Electron** | Un solo lenguaje (TypeScript) de punta a punta, acceso nativo a disco/diálogos de sistema (`dialog`) y motor `printToPDF` de Chromium que garantiza que la vista previa HTML/CSS sea 100% idéntica al PDF final y soporte múltiples páginas en Fase 3. |
| **Interfaz y Plantillas** | **React + TypeScript + Vite** | Ecosistema estándar masivo. TypeScript previene errores silenciosos de cálculo o tipos en el tiempo. |
| **Estilos y Paginación** | **CSS3 (`@media print` / CSS Grid)** | Sin dependencias pesadas de generación de PDF. Una sola plantilla que se ve en pantalla y se imprime a escala real Carta. |
| **Base de Datos Local** | **SQLite** (`better-sqlite3`) | Estándar de facto para apps de escritorio longevas. Un solo archivo `.db` portable, transaccional (ACID), rápido y respaldable copiando un archivo. |
| **Validación de Datos** | **Zod** | Valida entradas y esquemas JSON históricos antes de guardar o renderizar, evitando datos corruptos. |
| **Calidad / Linting** | **ESLint + Prettier** | Mantiene un estilo de código uniforme entre desarrolladores. |
| **Pruebas Críticas** | **Vitest** | Tests unitarios rápidos para la lógica financiera (`cantidad * precio`, `IVA 13%`, redondeo y consecutivos). |

## 4. Estándares de Calidad (ISO/IEC 25010:2023) y Buenas Prácticas

Para que la aplicación sea sólida y no se degrade con el tiempo, cada decisión sigue la norma **ISO/IEC 25010:2023** (modelo de calidad de producto de software):

1. **Mantenibilidad (Modularidad, Analizabilidad, Modificabilidad):**
   * **Dependencias mínimas:** En comunidades de arquitectura de software (`r/programming`, `r/softwarearchitecture`) se enfatiza evitar árboles de dependencias gigantes e innecesarios. Si algo se resuelve con JavaScript/CSS nativo (`Intl.NumberFormat('es-CR')`, CSS Grid, API de archivos de Node), no se instala una librería externa.
   * **Dominio separado de infraestructura:** La lógica de cálculo de totales, impuestos y formato de consecutivos (`src/core/domain/`) nunca importa React ni SQLite directamente. Esto permite probarla y reutilizarla en las Fases 2 y 3.
   * **Configuración desacoplada:** Datos cambiantes de la empresa (nombre, dirección, correo, porcentaje `0.13` de IVA) viven en `config/empresa.json`, mientras que las preferencias propias del equipo (como la ruta elegida para descargar PDFs) viven en SQLite (`configuracion`).

2. **Fiabilidad (Tolerancia a fallos y Recuperabilidad):**
   * **Transacciones atómicas para consecutivos:** El consecutivo (`00247`) se asigna dentro de una transacción de SQLite **solo al emitir el PDF definitivo**, evitando saltos de numeración por borradores descartados. Los documentos emitidos nunca se borran: se marcan como `ANULADO`.
   * **Tolerancia a rutas movidas o desconectadas:** Si la carpeta de descarga elegida por el usuario fue movida, renombrada o estaba en una unidad desconectada, la app lo detecta antes de escribir y abre el selector del sistema para elegir una nueva ruta sin fallar ni perder el registro en SQLite.
   * **Doble respaldo físico:**
     * PDFs congelados guardados en la ruta que eligió el usuario (con ruta exacta registrada en `documentos.ruta_pdf`).
     * Copia automática del archivo `facturador.db` a una carpeta sincronizada (OneDrive / Google Drive) al cerrar la app.

3. **Seguridad e Integridad:**
   * Electron configurado con `contextIsolation: true` y `nodeIntegration: false`, comunicando la interfaz con el disco, los diálogos nativos y SQLite únicamente mediante un puente IPC explícito (`preload.ts`).
   * Consultas SQL **siempre parametrizadas** (nunca concatenar strings en SQL).
   * Sanitizar el nombre del cliente antes de sugerir el nombre de archivo PDF (quitar caracteres inválidos en Windows como `\ / : * ? " < > |`).

4. **Capacidad de Interacción (Prevención de errores de usuario):**
   * Formateo automático en colones (`₡`) al digitar.
   * Alerta visual si el usuario intenta agregar más filas de las que caben limpiamente en una hoja Carta sin romper el diseño.
   * Registro de decisiones técnicas breves en `docs/adr/` (*Architecture Decision Records*) para que quien herede el proyecto entienda el *porqué* de cada decisión.

## 5. Estructura de Carpetas Propuesta

Pensada para iniciar liviana en la Fase 1 y permitir agregar Proformas y Propuestas en el futuro sin reescribir la base:

```text
C:\Users\croja\Downloads\PROGRA\Facturador\
├── config/
│   └── empresa.json                 # Datos fijos de CRR y porcentaje de IVA (13%)
├── docs/
│   ├── contexto.md                  # Este documento
│   └── adr/                         # Registro corto de decisiones de arquitectura
├── assets/
│   ├── logo-crr.png                 # Logotipo principal (y versión marca de agua)
│   └── fonts/                       # Fuentes locales (para funcionar 100% sin internet)
├── database/
│   └── schema.sql                   # Tablas: configuracion, secuencias, documentos
├── electron/
│   ├── main.ts                      # Ventana, menú, dialog de rutas, printToPDF, respaldos
│   ├── preload.ts                   # Puente seguro IPC (contextBridge)
│   └── db.ts                        # Conexión y transacciones SQLite
├── src/
│   ├── core/
│   │   ├── domain/                  # Lógica pura: cálculos IVA, monedas, consecutivos
│   │   ├── types/                   # Interfaces TypeScript compartidas
│   │   └── utils/                   # Formateadores, sanitización de nombres de archivo y Zod
│   ├── components/                  # Componentes UI reutilizables (botones, inputs, modal)
│   ├── modules/
│   │   ├── botadero/                # ← FASE 1 (Único módulo activo ahora)
│   │   │   ├── BotaderoEditor.tsx   # Formulario izquierdo + controles de emisión y ruta
│   │   │   ├── BotaderoPreview.tsx  # Plantilla visual Carta exacta (pantalla + PDF)
│   │   │   ├── botadero.schema.ts   # Validación Zod y tipos de datos del reporte
│   │   │   └── botadero.print.css   # Estilos exactos de impresión @media print
│   │   ├── proforma/                # (Reservado para Fase 2 — 4 variantes configurables)
│   │   └── propuestas/              # (Reservado para Fase 3 — editor por bloques)
│   ├── App.tsx                      # Navegación principal (directo a Botadero en Fase 1)
│   └── main.tsx                     # Punto de entrada React
├── tests/
│   └── calculos.test.ts             # Pruebas unitarias de Subtotal, IVA 13% y Total
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 6. Esquema Base de SQLite (`database/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS configuracion (
    clave TEXT PRIMARY KEY,          -- Ej: 'ruta_salida_pdf', 'organizar_subcarpetas', 'ruta_respaldo_db'
    valor TEXT NOT NULL,
    actualizado_en TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS secuencias (
    tipo TEXT PRIMARY KEY,           -- Ej: 'BOTADERO', 'PROFORMA', 'PROPUESTA'
    prefijo TEXT DEFAULT '',         -- Ej: '' para 00247, 'PF-' para proformas
    ultimo_numero INTEGER NOT NULL DEFAULT 0,
    digitos INTEGER NOT NULL DEFAULT 5
);

CREATE TABLE IF NOT EXISTS documentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT NOT NULL,              -- 'BOTADERO' | 'PROFORMA' | 'PROPUESTA'
    variante TEXT DEFAULT 'ESTANDAR',-- En Fase 2 soportará las 4 variantes de proforma
    consecutivo TEXT UNIQUE,         -- Ej: '00247' (NULL mientras sea borrador)
    fecha_reporte TEXT NOT NULL,     -- ISO 'YYYY-MM-DD'
    cliente_nombre TEXT NOT NULL,
    subtotal REAL NOT NULL,
    iva_porcentaje REAL NOT NULL,    -- Ej: 13
    iva_monto REAL NOT NULL,
    total REAL NOT NULL,
    estado TEXT NOT NULL DEFAULT 'BORRADOR', -- 'BORRADOR' | 'EMITIDO' | 'ANULADO'
    version_plantilla INTEGER NOT NULL DEFAULT 1,
    datos_json TEXT NOT NULL,        -- Snapshot inmutable completo del documento
    ruta_pdf TEXT,                   -- Ruta absoluta elegida por el usuario donde se guardó este PDF
    creado_en TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Tablas previstas para activar en Fase 2 / Fase 3 (sin romper documentos previos)
-- clientes (id, nombre, cedula, correo, telefono, direccion)
-- catalogo_items (id, modulo, descripcion, unidad, precio_sugerido, moneda)
-- bloques_clausulas (id, titulo, categoria, contenido_html_o_md)
```

## 7. Reglas de Código para Mantener el Proyecto Sano

* **No mezclar lógica de negocio en componentes visuales:** `BotaderoPreview.tsx` solo recibe datos ya calculados y los pinta en HTML/CSS.
* **Funciones pequeñas y tipadas:** Evitar `any` en TypeScript; cada módulo define su esquema en `*.schema.ts`.
* **Comentarios que expliquen el *porqué*, no el *qué*:** Especialmente en reglas de negocio (ej. por qué el consecutivo se asigna solo al emitir y no al crear borrador).
* **Control de versiones con Git:** Hacer commits pequeños y claros desde el primer día dentro de `Facturador\`.
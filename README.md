# CRR Facturador

Aplicación de escritorio en **Electron + React + TypeScript** para **Constructora Rojas y Rojas (CRR Constructora)**, diseñada para operar 100% local en Windows, generar reportes con vista previa en vivo en tamaño Carta y exportar directamente a **PDF vectorial**.

## Características principales

- **Módulo Reporte Recibidor de Tierra (Botadero — Fase 1):**
  - Vista dividida en tiempo real: formulario a la izquierda y hoja Carta exacta (`215.9 mm × 279.4 mm`) a la derecha.
  - Paginación automática para **N filas** (12 filas por página) con salto de página limpio (`break-after: page`) y totales al final de la última hoja.
  - **Normalizador y validador de fechas:** acepta múltiples formatos, abreviaturas de meses (`17 de dic 2026`, `5-set-26`, `hoy`, `ayer`) y errores de sintaxis, normalizando a `DD/MM/AAAA` y validando fechas reales de calendario.
  - **Normalización a mayúsculas:** todos los campos de texto del documento se normalizan automáticamente a mayúsculas.
  - **Consecutivos atómicos y persistencia local (SQLite):** el consecutivo (iniciando en `00001`, editable con candado) se asigna dentro de una transacción al emitir el PDF definitivo, guardando un snapshot JSON inmutable (`datos_json`).
- **Exportación directa a PDF vectorial:** mediante `printToPDF` de Electron hacia la carpeta elegida por el usuario (o ubicación puntual con *Guardar como…*).
- **Actualizaciones automáticas:** configurado con `electron-updater` y `electron-builder` apuntando a los releases de GitHub (`MocaPan/facturador-crr`).

## Estructura del proyecto

```text
config/            # Datos de empresa e IVA (empresa.json)
database/          # Esquema SQLite (schema.sql)
electron/          # Proceso principal Electron, puente IPC (preload.ts) y SQLite (db.ts)
public/            # Recursos estáticos (LOGO.png)
src/
├── core/
│   ├── domain/    # Lógica pura de cálculos (subtotal, IVA, consecutivos)
│   ├── types/     # Interfaces TypeScript compartidas
│   └── utils/     # Formateadores, normalizador/validador de fechas y sanitización
└── modules/
    └── botadero/  # Editor, vista previa Carta, esquema Zod y estilos @media print
tests/             # Pruebas unitarias (Vitest)
```

## Requisitos

- **Node.js** 20 o superior
- **npm**

## Instalación y uso

```bash
# Instalar dependencias
npm install

# Ejecutar pruebas unitarias (Vitest)
npm test

# Compilar TypeScript, Vite y Electron
npm run build

# Generar instalador para Windows (setup.exe) en release/
npm run dist:win
```

## Tecnologías

- **Electron** + **React** + **TypeScript** + **Vite**
- **sql.js** (SQLite local), **Zod** (validación de esquemas)
- **Vitest** (pruebas automatizadas), **electron-builder** + **electron-updater** (empaquetado y actualizaciones)

## Hoja de ruta

- **Fase 2:** Pantalla de inicio multi-módulo, **Facturas Proforma** con variantes configurables (colones/dólares, exoneración de IVA) y catálogos compartidos de clientes y partidas.
- **Fase 3:** Constructor visual por bloques para **Propuestas por Obra** multipágina y biblioteca de cláusulas reutilizables.

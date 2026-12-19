import { z } from 'zod';

export const columnaExtraSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().default('Columna'),
});

export const seccionExtraSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().default('Nueva sección'),
  contenido: z.string().default(''),
});

export const proformaLineaSchema = z.object({
  id: z.string().min(1),
  descripcion: z.string().default(''),
  unidad: z.string().default(''),
  cantidad: z.number().finite().min(0).default(0),
  precioUnitario: z.number().finite().min(0).default(0),
  ivaManual: z.number().finite().min(0).default(0),
  valoresExtra: z.record(z.string(), z.string()).default({}),
});

export const FILAS_POR_PAGINA_PROFORMA = 8;

export const columnaDefaultConfigSchema = z.object({
  visible: z.boolean().default(true),
  titulo: z.string().default(''),
});

export const columnasBaseSchema = z.object({
  descripcion: columnaDefaultConfigSchema.default({ visible: true, titulo: 'DESCRIPCIÓN' }),
  unidad: columnaDefaultConfigSchema.default({ visible: true, titulo: 'UNIDAD' }),
  cantidad: columnaDefaultConfigSchema.default({ visible: true, titulo: 'CANT.' }),
  precioUnitario: columnaDefaultConfigSchema.default({ visible: true, titulo: 'P. UNITARIO' }),
  costoTotal: columnaDefaultConfigSchema.default({ visible: true, titulo: 'COSTO TOTAL' }),
});

export const DEFAULT_COLUMNAS_BASE: z.infer<typeof columnasBaseSchema> = {
  descripcion: { visible: true, titulo: 'DESCRIPCIÓN' },
  unidad: { visible: true, titulo: 'UNIDAD' },
  cantidad: { visible: true, titulo: 'CANT.' },
  precioUnitario: { visible: true, titulo: 'P. UNITARIO' },
  costoTotal: { visible: true, titulo: 'COSTO TOTAL' },
};

export const proformaDocumentoSchema = z.object({
  consecutivo: z.string().min(1, 'El número de oferta es obligatorio'),
  consecutivoManual: z.boolean().default(false),
  fecha: z.string().min(1, 'La fecha es obligatoria'),
  clienteNombre: z.string().default(''),
  proyectoNombre: z.string().default(''),
  proyectoUbicacion: z.string().default(''),

  // Secciones opcionales (controladas por checkboxes)
  mostrarPresentacion: z.boolean().default(true),
  saludo: z.string().default('Estimados señores:'),
  textoPresentacion: z
    .string()
    .default(
      'Nuestra empresa tiene el agrado de presentar al cliente {{cliente}} la siguiente propuesta formal para la ejecución del proyecto de construcción {{proyecto}}, ubicado en {{ubicacion}}, con su respectivo alcance, condiciones comerciales y desglose económico:'
    ),

  mostrarCondiciones: z.boolean().default(true),
  condiciones: z
    .string()
    .default(
      'Vigencia de la oferta: ___ días naturales a partir de la fecha.\nForma de pago: ___% de adelanto y ___% contra entrega de avance de obra.'
    ),

  mostrarAclaraciones: z.boolean().default(true),
  aclaraciones: z
    .string()
    .default(
      'Precios indicados en colones costarricenses (₡).\nEl plazo de ejecución inicia tras recibir el anticipo y la orden de inicio.'
    ),

  mostrarIncluye: z.boolean().default(true),
  incluye: z
    .string()
    .default(
      'Mano de obra calificada, supervisión técnica y herramienta menor.\nMateriales constructivos según el detalle del presupuesto.'
    ),

  mostrarNoIncluye: z.boolean().default(true),
  noIncluye: z
    .string()
    .default(
      'Permisos municipales, planos, pólizas o trámites institucionales.\nTrabajos adicionales no contemplados en el desglose.'
    ),

  mostrarContacto: z.boolean().default(true),
  contactoId: z.string().default('luis-rojas'),

  // Moneda, tipo de cambio e IVA
  aplicarIva: z.boolean().default(true),
  mostrarColumnaIva: z.boolean().default(false),
  ivaPorcentaje: z.number().finite().min(0).max(100).default(13),
  moneda: z.enum(['CRC', 'USD']).default('CRC'),
  mostrarAmbasMonedas: z.boolean().default(false),
  tipoCambio: z.number().finite().positive().default(515),

  // Columnas base (renombrables / ocultables) y personalizadas
  columnasBase: columnasBaseSchema.default(DEFAULT_COLUMNAS_BASE),
  columnasExtra: z.array(columnaExtraSchema).max(5).default([]),
  seccionesExtra: z.array(seccionExtraSchema).default([]),

  lineas: z.array(proformaLineaSchema).min(1, 'Agregue al menos una fila'),
});

export type ColumnaExtra = z.infer<typeof columnaExtraSchema>;
export type SeccionExtra = z.infer<typeof seccionExtraSchema>;
export type ProformaLinea = z.infer<typeof proformaLineaSchema>;
export type ProformaDocumento = z.infer<typeof proformaDocumentoSchema>;

export function crearSeccionExtra(index: number): SeccionExtra {
  return {
    id: `pf-sec-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    titulo: `Sección ${index + 1}`,
    contenido: '',
  };
}

export function crearLineaProforma(index: number): ProformaLinea {
  return {
    id: `pf-linea-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    descripcion: '',
    unidad: '',
    cantidad: 0,
    precioUnitario: 0,
    ivaManual: 0,
    valoresExtra: {},
  };
}

export function crearColumnaExtra(index: number): ColumnaExtra {
  return {
    id: `pf-col-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    titulo: `Extra ${index + 1}`,
  };
}

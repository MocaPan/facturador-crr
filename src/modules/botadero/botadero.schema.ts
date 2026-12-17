import { z } from 'zod';

export const FILAS_POR_PAGINA_BOTADERO = 12;

export const botaderoLineaSchema = z.object({
  id: z.string(),
  fechas: z.string().default(''),
  descripcion: z.string().default(''),
  cantidad: z.number().nonnegative().default(0),
  numeroBoleta: z.string().default(''),
  precioUnitario: z.number().nonnegative().default(0),
});

export const botaderoDocumentoSchema = z.object({
  consecutivo: z.string().default('00001'),
  consecutivoManual: z.boolean().default(false),
  fechaReporte: z.string().min(1, 'La fecha del reporte es obligatoria'),
  clienteNombre: z.string().min(1, 'El nombre del cliente es obligatorio'),
  observaciones: z.string().default(''),
  ivaPorcentaje: z.number().min(0).max(100).default(13),
  moneda: z.enum(['CRC', 'USD']).default('CRC'),
  convertirDolares: z.boolean().default(false),
  tipoCambio: z.number().positive().default(515),
  lineas: z.array(botaderoLineaSchema),
});

export type BotaderoLinea = z.infer<typeof botaderoLineaSchema>;
export type BotaderoDocumento = z.infer<typeof botaderoDocumentoSchema>;

export function crearLineaVacia(index: number): BotaderoLinea {
  return {
    id: `linea-${Date.now()}-${index}`,
    fechas: '',
    descripcion: '',
    cantidad: 0,
    numeroBoleta: '',
    precioUnitario: 0,
  };
}

export type TipoDocumento = 'BOTADERO' | 'PROFORMA' | 'PROPUESTA';
export type EstadoDocumento = 'BORRADOR' | 'EMITIDO' | 'ANULADO' | 'PAGO' | 'NO PAGO';
export type Moneda = 'CRC' | 'USD';

export interface LineaCalculable {
  cantidad: number;
  precioUnitario: number;
}

export interface ResultadoTotales {
  subtotal: number;
  ivaPorcentaje: number;
  ivaMonto: number;
  total: number;
  moneda: Moneda;
}

export interface DocumentoResumen {
  id: number;
  tipo: TipoDocumento;
  variante: string;
  consecutivo: string | null;
  fecha_reporte: string;
  cliente_nombre: string;
  subtotal: number;
  iva_porcentaje: number;
  iva_monto: number;
  total: number;
  estado: EstadoDocumento;
  version_plantilla: number;
  datos_json: string;
  ruta_pdf: string | null;
  creado_en: string;
}

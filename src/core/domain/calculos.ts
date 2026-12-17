import type { LineaCalculable, Moneda, ResultadoTotales } from '../types/documento';

/**
 * Redondea a 2 decimales evitando imprecisiones de punto flotante.
 */
export function redondearMoneda(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula el total de una línea (cantidad * precioUnitario).
 */
export function calcularTotalLinea(cantidad: number, precioUnitario: number): number {
  const cant = Number.isFinite(cantidad) && cantidad > 0 ? cantidad : 0;
  const precio = Number.isFinite(precioUnitario) && precioUnitario >= 0 ? precioUnitario : 0;
  return redondearMoneda(cant * precio);
}

/**
 * Calcula subtotal, IVA y total final de forma desacoplada de la moneda y el porcentaje fijo.
 * Por defecto usa CRC y 13% (Costa Rica), pero soporta USD o exoneración (0%) para Fase 2.
 */
export function calcularTotalesDocumento(
  lineas: LineaCalculable[],
  ivaPorcentaje = 13,
  moneda: Moneda = 'CRC'
): ResultadoTotales {
  const subtotalBruto = lineas.reduce(
    (acc, linea) => acc + calcularTotalLinea(linea.cantidad, linea.precioUnitario),
    0
  );
  const subtotal = redondearMoneda(subtotalBruto);
  const tasa = Number.isFinite(ivaPorcentaje) && ivaPorcentaje >= 0 ? ivaPorcentaje : 0;
  const ivaMonto = redondearMoneda(subtotal * (tasa / 100));
  const total = redondearMoneda(subtotal + ivaMonto);

  return {
    subtotal,
    ivaPorcentaje: tasa,
    ivaMonto,
    total,
    moneda,
  };
}

/**
 * Formatea un número secuencial con ceros a la izquierda y prefijo opcional.
 * Ej: (1, 5, '') -> '00001'
 */
export function formatearConsecutivo(numero: number, digitos = 5, prefijo = ''): string {
  const entero = Math.max(0, Math.floor(Number.isFinite(numero) ? numero : 0));
  return `${prefijo}${String(entero).padStart(digitos, '0')}`;
}

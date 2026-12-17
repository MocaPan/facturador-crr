import { describe, expect, it } from 'vitest';
import {
  calcularTotalLinea,
  calcularTotalesDocumento,
  formatearConsecutivo,
  redondearMoneda,
} from '../src/core/domain/calculos';
import {
  descomponerFechaISO,
  normalizarFecha,
  sanitizarNombreArchivo,
} from '../src/core/utils/formatters';

describe('Cálculos financieros y consecutivos', () => {
  it('calcula el total de una línea correctamente', () => {
    expect(calcularTotalLinea(3, 15000)).toBe(45000);
    expect(calcularTotalLinea(2.5, 10000)).toBe(25000);
    expect(calcularTotalLinea(0, 10000)).toBe(0);
    expect(calcularTotalLinea(-2, 10000)).toBe(0);
  });

  it('calcula subtotal, IVA 13% y total final en colones', () => {
    const res = calcularTotalesDocumento(
      [
        { cantidad: 2, precioUnitario: 25000 },
        { cantidad: 1, precioUnitario: 10000 },
      ],
      13,
      'CRC'
    );
    expect(res.subtotal).toBe(60000);
    expect(res.ivaPorcentaje).toBe(13);
    expect(res.ivaMonto).toBe(7800);
    expect(res.total).toBe(67800);
    expect(res.moneda).toBe('CRC');
  });

  it('soporta exoneración de IVA (0%) y moneda USD', () => {
    const res = calcularTotalesDocumento([{ cantidad: 4, precioUnitario: 125.5 }], 0, 'USD');
    expect(res.subtotal).toBe(502);
    expect(res.ivaMonto).toBe(0);
    expect(res.total).toBe(502);
    expect(res.moneda).toBe('USD');
  });

  it('redondea correctamente decimales de punto flotante', () => {
    expect(redondearMoneda(10.005)).toBe(10.01);
    expect(redondearMoneda(19.994)).toBe(19.99);
  });

  it('formatea consecutivos con ceros a la izquierda', () => {
    expect(formatearConsecutivo(1, 5, '')).toBe('00001');
    expect(formatearConsecutivo(247, 5, '')).toBe('00247');
    expect(formatearConsecutivo(12, 4, 'PF-')).toBe('PF-0012');
  });

  it('sanitiza nombres de archivo en Windows y descompone fechas ISO', () => {
    expect(sanitizarNombreArchivo('Constructora: Rojas / S.A.')).toBe('Constructora_Rojas_S.A.');
    expect(descomponerFechaISO('2026-12-17')).toEqual({ dia: '17', mes: '12', anioCorto: '26' });
  });

  it('normaliza distintas formas y errores de sintaxis de fecha a DD/MM/AAAA', () => {
    expect(normalizarFecha('17-12-26')).toBe('17/12/2026');
    expect(normalizarFecha('1.2.2026')).toBe('01/02/2026');
    expect(normalizarFecha('2026-12-17')).toBe('17/12/2026');
    expect(normalizarFecha('17//12--26.')).toBe('17/12/2026');
    expect(normalizarFecha('17122026')).toBe('17/12/2026');
    expect(normalizarFecha('5 3', 2026)).toBe('05/03/2026');
    expect(normalizarFecha('17 de dic 2026')).toBe('17/12/2026');
    expect(normalizarFecha('5-set-26')).toBe('05/09/2026');
    expect(normalizarFecha('dic 17 2026')).toBe('17/12/2026');
    expect(normalizarFecha('17 de enero', 2026)).toBe('17/01/2026');
  });
});

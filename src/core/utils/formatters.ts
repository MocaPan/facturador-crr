import type { Moneda } from '../types/documento';

/**
 * Formatea un monto numérico en colones (₡) o dólares ($).
 */
export function formatearMoneda(valor: number, moneda: Moneda = 'CRC'): string {
  const numero = Number.isFinite(valor) ? valor : 0;
  if (moneda === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numero);
  }
  const formateado = new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero);
  return `₡ ${formateado}`;
}

/**
 * Sanitiza el nombre del cliente para usarlo en nombres de archivo en Windows.
 */
export function sanitizarNombreArchivo(nombre: string): string {
  const limpio = nombre
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_');
  return limpio.length > 0 ? limpio.slice(0, 60) : 'Cliente';
}

const MESES_MAP: Record<string, string> = {
  ene: '01', enero: '01', jan: '01',
  feb: '02', febrero: '02',
  mar: '03', marzo: '03',
  abr: '04', abril: '04', apr: '04',
  may: '05', mayo: '05',
  jun: '06', junio: '06',
  jul: '07', julio: '07',
  ago: '08', agosto: '08', aug: '08',
  sep: '09', sept: '09', septiembre: '09', set: '09', setiembre: '09',
  oct: '10', octubre: '10',
  nov: '11', noviembre: '11',
  dic: '12', diciembre: '12', dec: '12',
};

/**
 * Normaliza distintas formas de escribir una fecha (números, letras, abreviaturas,
 * formas coloquiales como "17 de dic 26", "hoy", "ayer", "mañana" y errores de sintaxis)
 * al formato estándar DD/MM/AAAA. Si no se puede interpretar, devuelve el texto limpio.
 */
export function normalizarFecha(entrada: string, anioPorDefecto = new Date().getFullYear()): string {
  const limpia = entrada.trim().replace(/[.,;]+$/g, '');
  if (!limpia) return '';

  const lower = limpia
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Formas coloquiales relativas
  if (lower === 'hoy' || lower === 'ayer' || lower === 'manana') {
    const base = new Date();
    if (lower === 'ayer') base.setDate(base.getDate() - 1);
    if (lower === 'manana') base.setDate(base.getDate() + 1);
    const d = String(base.getDate()).padStart(2, '0');
    const m = String(base.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${base.getFullYear()}`;
  }

  // Formato ISO: YYYY-MM-DD o YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/.\s]+(\d{1,2})[-/.\s]+(\d{1,2})$/.exec(limpia);
  if (isoMatch) {
    const anio = isoMatch[1];
    const mes = isoMatch[2].padStart(2, '0');
    const dia = isoMatch[3].padStart(2, '0');
    return `${dia}/${mes}/${anio}`;
  }

  // Solo dígitos: DDMMAAAA (8) o DDMMAA (6)
  const soloDigitos = limpia.replace(/\D/g, '');
  if (/^\d{8}$/.test(limpia)) {
    return `${soloDigitos.slice(0, 2)}/${soloDigitos.slice(2, 4)}/${soloDigitos.slice(4, 8)}`;
  }
  if (/^\d{6}$/.test(limpia)) {
    return `${soloDigitos.slice(0, 2)}/${soloDigitos.slice(2, 4)}/20${soloDigitos.slice(4, 6)}`;
  }

  // Separadores variados incluyendo "de" / "del" (ej. "17 de dic 2026", "17-set-26")
  const partesTexto = lower
    .replace(/\b(de|del)\b/g, ' ')
    .split(/[-/.,\s]+/)
    .filter(Boolean);

  if (partesTexto.length >= 2 && partesTexto.length <= 3) {
    const [p1, p2, p3] = partesTexto;

    // Caso: "17 dic 2026" o "17 dic"
    if (/^\d{1,2}$/.test(p1) && MESES_MAP[p2]) {
      const dia = p1.padStart(2, '0');
      const mes = MESES_MAP[p2];
      let anio = String(anioPorDefecto);
      if (p3 && /^\d{2,4}$/.test(p3)) {
        anio = p3.length === 2 ? `20${p3}` : p3.length === 4 ? p3 : anio;
      }
      return `${dia}/${mes}/${anio}`;
    }

    // Caso: "dic 17 2026" o "dic 17"
    if (MESES_MAP[p1] && /^\d{1,2}$/.test(p2)) {
      const dia = p2.padStart(2, '0');
      const mes = MESES_MAP[p1];
      let anio = String(anioPorDefecto);
      if (p3 && /^\d{2,4}$/.test(p3)) {
        anio = p3.length === 2 ? `20${p3}` : p3.length === 4 ? p3 : anio;
      }
      return `${dia}/${mes}/${anio}`;
    }
  }

  // Separadores numéricos variados: /, -, ., espacios, comas o barras repetidas
  const partes = limpia.split(/[-/.,\s]+/).filter(Boolean);
  if (partes.length === 3 && partes.every((p) => /^\d+$/.test(p))) {
    const dia = partes[0].padStart(2, '0');
    const mes = partes[1].padStart(2, '0');
    let anio = partes[2];
    if (anio.length === 2) {
      anio = `20${anio}`;
    } else if (anio.length !== 4) {
      anio = String(anioPorDefecto);
    }
    return `${dia}/${mes}/${anio}`;
  }

  // Sin año: DD/MM o DD-MM -> usa año por defecto
  if (partes.length === 2 && partes.every((p) => /^\d+$/.test(p))) {
    const dia = partes[0].padStart(2, '0');
    const mes = partes[1].padStart(2, '0');
    return `${dia}/${mes}/${anioPorDefecto}`;
  }

  return limpia;
}

/**
 * Verifica si una fecha (en cualquiera de los formatos soportados) es una fecha calendario válida.
 */
export function esFechaValida(entrada: string): boolean {
  const normalizada = normalizarFecha(entrada);
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(normalizada);
  if (!match) return false;

  const dia = parseInt(match[1], 10);
  const mes = parseInt(match[2], 10);
  const anio = parseInt(match[3], 10);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;

  const date = new Date(anio, mes - 1, dia);
  return (
    date.getFullYear() === anio &&
    date.getMonth() === mes - 1 &&
    date.getDate() === dia
  );
}

/**
 * Descompone una fecha (DD/MM/YYYY o YYYY-MM-DD) en { dia, mes, anioCorto } para el formato visual.
 */
export function descomponerFechaISO(fecha: string): { dia: string; mes: string; anioCorto: string } {
  const normalizada = normalizarFecha(fecha);
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(normalizada);
  if (!dmyMatch) {
    return { dia: '', mes: '', anioCorto: '' };
  }
  return {
    dia: dmyMatch[1],
    mes: dmyMatch[2],
    anioCorto: dmyMatch[3].slice(-2),
  };
}

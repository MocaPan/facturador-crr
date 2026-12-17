import { useEffect, useMemo, useState } from 'react';
import empresaConfig from '../config/empresa.json';
import { calcularTotalesDocumento } from './core/domain/calculos';
import { esFechaValida, normalizarFecha, sanitizarNombreArchivo } from './core/utils/formatters';
import { BotaderoEditor } from './modules/botadero/BotaderoEditor';
import { BotaderoPreview } from './modules/botadero/BotaderoPreview';
import {
  botaderoDocumentoSchema,
  crearLineaVacia,
  type BotaderoDocumento,
  type BotaderoLinea,
} from './modules/botadero/botadero.schema';

function hoyFormateado(): string {
  return normalizarFecha(new Date().toISOString().slice(0, 10));
}

function crearDocumentoInicial(consecutivo = '00001'): BotaderoDocumento {
  return {
    consecutivo,
    consecutivoManual: false,
    fechaReporte: hoyFormateado(),
    clienteNombre: '',
    observaciones: '',
    ivaPorcentaje: empresaConfig.ivaPorcentaje,
    moneda: 'CRC',
    lineas: [crearLineaVacia(0)],
  };
}

export default function App() {
  const [documento, setDocumento] = useState<BotaderoDocumento>(() => crearDocumentoInicial());
  const [rutaSalida, setRutaSalida] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);

  useEffect(() => {
    const api = (window as unknown as { electronAPI?: {
      getProximoConsecutivo: (tipo: string) => Promise<string>;
      getConfig: (clave: string) => Promise<string | null>;
    } }).electronAPI;

    if (!api) return;

    api.getProximoConsecutivo('BOTADERO').then((next) => {
      setDocumento((prev) => ({ ...prev, consecutivo: next }));
    });
    api.getConfig('ruta_salida_pdf').then((ruta) => {
      setRutaSalida(ruta);
    });
  }, []);

  const totales = useMemo(
    () =>
      calcularTotalesDocumento(
        documento.lineas.map((l) => ({
          cantidad: l.cantidad,
          precioUnitario: l.precioUnitario,
        })),
        documento.ivaPorcentaje,
        documento.moneda
      ),
    [documento.lineas, documento.ivaPorcentaje, documento.moneda]
  );

  const handleAgregarLinea = () => {
    setDocumento((prev) => ({
      ...prev,
      lineas: [...prev.lineas, crearLineaVacia(prev.lineas.length)],
    }));
  };

  const handleEliminarLinea = (id: string) => {
    setDocumento((prev) => ({
      ...prev,
      lineas: prev.lineas.filter((l) => l.id !== id),
    }));
  };

  const handleLimpiarFilas = () => {
    setDocumento((prev) => ({
      ...prev,
      lineas: [crearLineaVacia(0)],
    }));
  };

  const handleActualizarLinea = (
    id: string,
    campo: keyof BotaderoLinea,
    valor: string | number
  ) => {
    setDocumento((prev) => ({
      ...prev,
      lineas: prev.lineas.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)),
    }));
  };

  const handleSeleccionarCarpeta = async () => {
    const api = (window as unknown as { electronAPI?: { seleccionarCarpeta: () => Promise<string | null> } }).electronAPI;
    if (!api) return;
    const carpeta = await api.seleccionarCarpeta();
    if (carpeta) {
      setRutaSalida(carpeta);
    }
  };

  const handleExportarPdf = async (elegirUbicacionPuntual: boolean) => {
    setMensajeEstado(null);
    if (!esFechaValida(documento.fechaReporte)) {
      setMensajeEstado('La fecha del reporte no es válida. Corrígela antes de exportar.');
      return;
    }
    const filaFechaInvalida = documento.lineas.find(
      (l) => l.fechas.trim() !== '' && !esFechaValida(l.fechas)
    );
    if (filaFechaInvalida) {
      setMensajeEstado('Hay una fecha no válida en el detalle. Corrígela antes de exportar.');
      return;
    }
    const validacion = botaderoDocumentoSchema.safeParse(documento);
    if (!validacion.success) {
      setMensajeEstado(validacion.error.errors[0]?.message ?? 'Revise los campos obligatorios.');
      return;
    }

    const api = (window as unknown as { electronAPI?: {
      emitirYExportarPdf: (p: unknown) => Promise<{ ok: boolean; consecutivo?: string; rutaPdf?: string; error?: string }>;
      getProximoConsecutivo: (tipo: string) => Promise<string>;
      getConfig: (clave: string) => Promise<string | null>;
    } }).electronAPI;

    if (!api) {
      window.print();
      return;
    }

    setExportando(true);
    try {
      const nombreSugerido = `${documento.consecutivo}_${sanitizarNombreArchivo(documento.clienteNombre)}.pdf`;
      const res = await api.emitirYExportarPdf({
        tipo: 'BOTADERO',
        consecutivoManual: documento.consecutivoManual ? documento.consecutivo : null,
        fechaReporte: documento.fechaReporte,
        clienteNombre: documento.clienteNombre,
        subtotal: totales.subtotal,
        ivaPorcentaje: totales.ivaPorcentaje,
        ivaMonto: totales.ivaMonto,
        total: totales.total,
        datosJson: JSON.stringify({ documento, totales }),
        nombreArchivoSugerido: nombreSugerido,
        elegirUbicacionPuntual,
      });

      if (res.ok) {
        setMensajeEstado(`Reporte ${res.consecutivo} guardado en: ${res.rutaPdf}`);
        const siguiente = await api.getProximoConsecutivo('BOTADERO');
        const rutaActual = await api.getConfig('ruta_salida_pdf');
        setRutaSalida(rutaActual);
        setDocumento((prev) => ({ ...prev, consecutivo: siguiente, consecutivoManual: false }));
      } else {
        setMensajeEstado(res.error ?? 'No se pudo exportar el PDF.');
      }
    } finally {
      setExportando(false);
    }
  };

  const handleNuevoReporte = async () => {
    setMensajeEstado(null);
    const api = (window as unknown as { electronAPI?: { getProximoConsecutivo: (tipo: string) => Promise<string> } }).electronAPI;
    const next = api ? await api.getProximoConsecutivo('BOTADERO') : '00001';
    setDocumento(crearDocumentoInicial(next));
  };

  return (
    <main className="app-shell">
      <BotaderoEditor
        documento={documento}
        totales={totales}
        rutaSalida={rutaSalida}
        exportando={exportando}
        mensajeEstado={mensajeEstado}
        onChangeDocumento={setDocumento}
        onAgregarLinea={handleAgregarLinea}
        onEliminarLinea={handleEliminarLinea}
        onLimpiarFilas={handleLimpiarFilas}
        onActualizarLinea={handleActualizarLinea}
        onSeleccionarCarpeta={handleSeleccionarCarpeta}
        onExportarPdf={handleExportarPdf}
        onNuevoReporte={handleNuevoReporte}
      />

      <section className="preview-pane">
        <BotaderoPreview documento={documento} totales={totales} />
      </section>
    </main>
  );
}

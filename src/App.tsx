import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import empresaConfig from '../config/empresa.json';
import { calcularTotalesDocumento } from './core/domain/calculos';
import type { DocumentoResumen } from './core/types/documento';
import { esFechaValida, normalizarFecha, sanitizarNombreArchivo } from './core/utils/formatters';
import { BotaderoEditor, type MensajeEstado } from './modules/botadero/BotaderoEditor';
import { BotaderoPreview } from './modules/botadero/BotaderoPreview';

const HistorialModal = lazy(() =>
  import('./modules/botadero/HistorialModal').then((m) => ({ default: m.HistorialModal }))
);
import {
  botaderoDocumentoSchema,
  crearLineaVacia,
  type BotaderoDocumento,
  type BotaderoLinea,
} from './modules/botadero/botadero.schema';

function hoyFormateado(): string {
  return normalizarFecha(new Date().toISOString().slice(0, 10));
}

function obtenerTipoCambioGuardado(): number {
  const raw = localStorage.getItem('crr_tipo_cambio');
  const parsed = raw ? parseFloat(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 515;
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
    convertirDolares: false,
    tipoCambio: obtenerTipoCambioGuardado(),
    lineas: [crearLineaVacia(0)],
  };
}

export default function App() {
  const [documento, setDocumento] = useState<BotaderoDocumento>(() => crearDocumentoInicial());
  const [exportando, setExportando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState<MensajeEstado | null>(null);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [historialDocs, setHistorialDocs] = useState<DocumentoResumen[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [borrandoProgreso, setBorrandoProgreso] = useState<number | null>(null);
  const [clientesSugeridos, setClientesSugeridos] = useState<string[]>([]);

  useEffect(() => {
    const api = (window as unknown as { electronAPI?: {
      getProximoConsecutivo: (tipo: string) => Promise<string>;
      getConfig: (clave: string) => Promise<string | null>;
    } }).electronAPI;

    if (!api) return;

    api.getProximoConsecutivo('BOTADERO').then((next) => {
      setDocumento((prev) => ({ ...prev, consecutivo: next }));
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

  const handleExportarPdf = async () => {
    setMensajeEstado(null);
    if (!esFechaValida(documento.fechaReporte)) {
      setMensajeEstado({
        tipo: 'error',
        texto: 'La fecha del reporte no es válida. Corrígela antes de exportar.',
      });
      return;
    }
    const filaFechaInvalida = documento.lineas.find(
      (l) => l.fechas.trim() !== '' && !esFechaValida(l.fechas)
    );
    if (filaFechaInvalida) {
      setMensajeEstado({
        tipo: 'error',
        texto: 'Hay una fecha no válida en el detalle. Corrígela antes de exportar.',
      });
      return;
    }
    const validacion = botaderoDocumentoSchema.safeParse(documento);
    if (!validacion.success) {
      setMensajeEstado({
        tipo: 'error',
        texto: validacion.error.errors[0]?.message ?? 'Revise los campos obligatorios.',
      });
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
        elegirUbicacionPuntual: true,
      });

      if (res.ok) {
        setMensajeEstado({
          tipo: 'ok',
          texto: `Reporte ${res.consecutivo} guardado en: ${res.rutaPdf}`,
        });
        const clienteLimpio = documento.clienteNombre.trim();
        if (clienteLimpio && !clientesSugeridos.includes(clienteLimpio)) {
          setClientesSugeridos((prev) => [clienteLimpio, ...prev]);
        }
        const siguiente = await api.getProximoConsecutivo('BOTADERO');
        setDocumento((prev) => ({ ...prev, consecutivo: siguiente, consecutivoManual: false }));
      } else {
        setMensajeEstado({
          tipo: 'error',
          texto: res.error ?? 'No se pudo exportar el PDF.',
        });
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

  const handleAbrirHistorial = async () => {
    setHistorialAbierto(true);
    const api = (window as unknown as {
      electronAPI?: { listarDocumentos: (tipo?: string) => Promise<DocumentoResumen[]> };
    }).electronAPI;
    if (!api) return;
    setCargandoHistorial(true);
    try {
      const docs = await api.listarDocumentos('BOTADERO');
      setHistorialDocs(docs);
    } finally {
      setCargandoHistorial(false);
    }
  };

  const handleCargarDocumento = (doc: DocumentoResumen) => {
    try {
      const parsed = JSON.parse(doc.datos_json) as { documento?: BotaderoDocumento };
      if (parsed.documento) {
        setDocumento(parsed.documento);
        setMensajeEstado({
          tipo: 'ok',
          texto: `Reporte ${doc.consecutivo ?? ''} cargado desde el historial.`,
        });
      }
    } catch {
      setMensajeEstado({
        tipo: 'error',
        texto: 'No se pudo leer el snapshot del reporte.',
      });
    }
    setHistorialAbierto(false);
  };

  const handleCambiarEstadoPago = async (id: number, nuevoEstado: 'PAGO' | 'NO PAGO') => {
    const api = (window as unknown as {
      electronAPI?: {
        cambiarEstadoPago: (docId: number, estado: 'PAGO' | 'NO PAGO') => Promise<void>;
        listarDocumentos: (tipo?: string) => Promise<DocumentoResumen[]>;
      };
    }).electronAPI;
    if (!api) return;
    await api.cambiarEstadoPago(id, nuevoEstado);
    const docs = await api.listarDocumentos('BOTADERO');
    setHistorialDocs(docs);
  };

  const handleEliminarDocumento = async (id: number) => {
    const api = (window as unknown as {
      electronAPI?: {
        eliminarDocumento: (docId: number) => Promise<void>;
        listarDocumentos: (tipo?: string) => Promise<DocumentoResumen[]>;
      };
    }).electronAPI;
    if (!api) return;
    await api.eliminarDocumento(id);
    const docs = await api.listarDocumentos('BOTADERO');
    setHistorialDocs(docs);
  };

  const handleReiniciarHistorial = async () => {
    const api = (window as unknown as {
      electronAPI?: {
        reiniciarHistorial: (tipo: string) => Promise<void>;
        getProximoConsecutivo: (tipo: string) => Promise<string>;
      };
    }).electronAPI;
    if (!api) return;

    setHistorialAbierto(false);
    setBorrandoProgreso(8);

    const timer = window.setInterval(() => {
      setBorrandoProgreso((prev) => {
        if (prev === null) return null;
        if (prev >= 90) return prev;
        const paso = Math.floor(Math.random() * 18) + 7;
        return Math.min(92, prev + paso);
      });
    }, 180);

    try {
      await api.reiniciarHistorial('BOTADERO');
      setHistorialDocs([]);
      const next = await api.getProximoConsecutivo('BOTADERO');
      setDocumento(crearDocumentoInicial(next));
      setMensajeEstado({
        tipo: 'ok',
        texto: 'Historial vaciado y consecutivo reiniciado a 00001.',
      });
    } finally {
      window.clearInterval(timer);
      setBorrandoProgreso(100);
      window.setTimeout(() => {
        setBorrandoProgreso(null);
        window.setTimeout(() => {
          document.getElementById('clienteNombre')?.focus();
        }, 30);
      }, 350);
    }
  };

  return (
    <main className="app-shell">
      <BotaderoEditor
        documento={documento}
        totales={totales}
        clientesSugeridos={clientesSugeridos}
        exportando={exportando}
        mensajeEstado={mensajeEstado}
        onChangeDocumento={setDocumento}
        onAgregarLinea={handleAgregarLinea}
        onEliminarLinea={handleEliminarLinea}
        onLimpiarFilas={handleLimpiarFilas}
        onActualizarLinea={handleActualizarLinea}
        onExportarPdf={handleExportarPdf}
        onNuevoReporte={handleNuevoReporte}
        onAbrirHistorial={handleAbrirHistorial}
      />

      <section className="preview-pane">
        <BotaderoPreview documento={documento} totales={totales} />
      </section>

      {historialAbierto && (
        <Suspense fallback={null}>
          <HistorialModal
            abierto={historialAbierto}
            documentos={historialDocs}
            cargando={cargandoHistorial}
            onCerrar={() => setHistorialAbierto(false)}
            onCargarDocumento={handleCargarDocumento}
            onCambiarEstadoPago={handleCambiarEstadoPago}
            onEliminarDocumento={handleEliminarDocumento}
            onReiniciarHistorial={handleReiniciarHistorial}
          />
        </Suspense>
      )}
      {borrandoProgreso !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(107, 114, 128, 0.65)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div
            style={{
              background: '#ffffff',
              padding: '22px 28px',
              borderRadius: 10,
              width: 340,
              boxShadow: '0 16px 36px rgba(0,0,0,0.22)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 10, color: '#111827' }}>
              Borrando datos... {borrandoProgreso}%
            </div>
            <div
              style={{
                width: '100%',
                height: 10,
                background: '#e5e7eb',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${borrandoProgreso}%`,
                  height: '100%',
                  background: '#f59e1d',
                  transition: 'width 150ms ease',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

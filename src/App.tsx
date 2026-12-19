import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import empresaConfig from '../config/empresa.json';
import { HomeSelector, type ModuloActivo } from './components/HomeSelector';
import { calcularTotalesDocumento } from './core/domain/calculos';
import type { DocumentoResumen } from './core/types/documento';
import { esFechaValida, normalizarFecha, sanitizarNombreArchivo } from './core/utils/formatters';
import { BotaderoEditor, type MensajeEstado } from './modules/botadero/BotaderoEditor';
import { BotaderoPreview } from './modules/botadero/BotaderoPreview';
import { ProformaEditor } from './modules/proforma/ProformaEditor';
import { ProformaPreview } from './modules/proforma/ProformaPreview';
import { ProformaSetup } from './modules/proforma/ProformaSetup';
import contactosConfig from '../config/contactos.json';
import {
  crearLineaProforma,
  DEFAULT_COLUMNAS_BASE,
  proformaDocumentoSchema,
  type ProformaDocumento,
  type ProformaLinea,
} from './modules/proforma/proforma.schema';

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

function crearProformaInicial(consecutivo = 'PF-00001'): ProformaDocumento {
  return {
    consecutivo,
    consecutivoManual: false,
    fecha: hoyFormateado(),
    clienteNombre: '',
    proyectoNombre: '',
    proyectoUbicacion: '',
    mostrarPresentacion: true,
    saludo: 'Estimados señores:',
    textoPresentacion:
      'Nuestra empresa tiene el agrado de presentar al cliente {{cliente}} la siguiente propuesta formal para la ejecución del proyecto de construcción {{proyecto}}, ubicado en {{ubicacion}}, con su respectivo alcance, condiciones comerciales y desglose económico:',
    mostrarCondiciones: true,
    condiciones:
      'Vigencia de la oferta: ___ días naturales a partir de la fecha.\nForma de pago: ___% de adelanto y ___% contra entrega de avance de obra.',
    mostrarAclaraciones: true,
    aclaraciones:
      'Precios indicados en colones costarricenses (₡).\nEl plazo de ejecución inicia tras recibir el anticipo y la orden de inicio.',
    mostrarIncluye: true,
    incluye:
      'Mano de obra calificada, supervisión técnica y herramienta menor.\nMateriales constructivos según el detalle del presupuesto.',
    mostrarNoIncluye: true,
    noIncluye:
      'Permisos municipales, planos, pólizas o trámites institucionales.\nTrabajos adicionales no contemplados en el desglose.',
    mostrarContacto: true,
    contactoId: contactosConfig.defaultContactoId,
    aplicarIva: true,
    mostrarColumnaIva: false,
    ivaPorcentaje: empresaConfig.ivaPorcentaje,
    moneda: 'CRC',
    mostrarAmbasMonedas: false,
    tipoCambio: obtenerTipoCambioGuardado(),
    columnasBase: DEFAULT_COLUMNAS_BASE,
    columnasExtra: [],
    seccionesExtra: [],
    lineas: [crearLineaProforma(0)],
  };
}

export default function App() {
  const [moduloActivo, setModuloActivo] = useState<ModuloActivo>('HOME');
  const [proformaConfigurada, setProformaConfigurada] = useState(false);
  const [editorWidth, setEditorWidth] = useState<number>(() => {
    const saved = localStorage.getItem('crr_editor_width');
    const parsed = saved ? parseInt(saved, 10) : NaN;
    return Number.isFinite(parsed) && parsed >= 380 && parsed <= 900 ? parsed : 540;
  });

  const handleStartResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (moveEvent: MouseEvent) => {
      const next = Math.min(900, Math.max(380, moveEvent.clientX));
      setEditorWidth(next);
      localStorage.setItem('crr_editor_width', String(next));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  const [documento, setDocumento] = useState<BotaderoDocumento>(() => crearDocumentoInicial());
  const [proforma, setProforma] = useState<ProformaDocumento>(() => crearProformaInicial());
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
    api.getProximoConsecutivo('PROFORMA').then((next) => {
      setProforma((prev) => ({ ...prev, consecutivo: next }));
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

  const totalesProforma = useMemo(() => {
    const base = calcularTotalesDocumento(
      proforma.lineas.map((l) => ({
        cantidad: l.cantidad,
        precioUnitario: l.precioUnitario,
      })),
      proforma.aplicarIva && !proforma.mostrarColumnaIva ? proforma.ivaPorcentaje : 0,
      proforma.moneda
    );

    if (proforma.mostrarColumnaIva) {
      const ivaSum = proforma.lineas.reduce((acc, l) => acc + (l.ivaManual || 0), 0);
      return {
        ...base,
        ivaMonto: Math.round((ivaSum + Number.EPSILON) * 100) / 100,
        total: Math.round((base.subtotal + ivaSum + Number.EPSILON) * 100) / 100,
      };
    }

    return base;
  }, [
    proforma.lineas,
    proforma.aplicarIva,
    proforma.mostrarColumnaIva,
    proforma.ivaPorcentaje,
    proforma.moneda,
  ]);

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

  const handleAgregarLineaProforma = () => {
    setProforma((prev) => ({
      ...prev,
      lineas: [...prev.lineas, crearLineaProforma(prev.lineas.length)],
    }));
  };

  const handleEliminarLineaProforma = (id: string) => {
    setProforma((prev) => ({
      ...prev,
      lineas: prev.lineas.length > 1 ? prev.lineas.filter((l) => l.id !== id) : prev.lineas,
    }));
  };

  const handleLimpiarFilasProforma = () => {
    setProforma((prev) => ({
      ...prev,
      lineas: [crearLineaProforma(0)],
    }));
  };

  const handleActualizarLineaProforma = (
    id: string,
    campo: keyof ProformaLinea,
    valor: string | number
  ) => {
    setProforma((prev) => ({
      ...prev,
      lineas: prev.lineas.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)),
    }));
  };

  const handleExportarProformaPdf = async () => {
    setMensajeEstado(null);
    const validacion = proformaDocumentoSchema.safeParse(proforma);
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
    } }).electronAPI;

    if (!api) {
      window.print();
      return;
    }

    setExportando(true);
    try {
      const nombreCliente = proforma.clienteNombre.trim() || 'Machote';
      const nombreSugerido = `${proforma.consecutivo}_${sanitizarNombreArchivo(nombreCliente)}.pdf`;
      const res = await api.emitirYExportarPdf({
        tipo: 'PROFORMA',
        consecutivoManual: proforma.consecutivoManual ? proforma.consecutivo : null,
        fechaReporte: proforma.fecha,
        clienteNombre: nombreCliente,
        subtotal: totalesProforma.subtotal,
        ivaPorcentaje: totalesProforma.ivaPorcentaje,
        ivaMonto: totalesProforma.ivaMonto,
        total: totalesProforma.total,
        datosJson: JSON.stringify({ documento: proforma, totales: totalesProforma }),
        nombreArchivoSugerido: nombreSugerido,
        elegirUbicacionPuntual: true,
      });

      if (res.ok) {
        setMensajeEstado({
          tipo: 'ok',
          texto: `Oferta ${res.consecutivo} guardada en: ${res.rutaPdf}`,
        });
        const siguiente = await api.getProximoConsecutivo('PROFORMA');
        setProforma((prev) => ({ ...prev, consecutivo: siguiente, consecutivoManual: false }));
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

  const handleNuevaProforma = async () => {
    setMensajeEstado(null);
    const api = (window as unknown as { electronAPI?: { getProximoConsecutivo: (tipo: string) => Promise<string> } }).electronAPI;
    const next = api ? await api.getProximoConsecutivo('PROFORMA') : 'PF-00001';
    setProforma(crearProformaInicial(next));
  };

  const handleAbrirHistorial = async () => {
    setHistorialAbierto(true);
    const api = (window as unknown as {
      electronAPI?: { listarDocumentos: (tipo?: string) => Promise<DocumentoResumen[]> };
    }).electronAPI;
    if (!api) return;
    setCargandoHistorial(true);
    try {
      const tipo = moduloActivo === 'PROFORMA' ? 'PROFORMA' : 'BOTADERO';
      const docs = await api.listarDocumentos(tipo);
      setHistorialDocs(docs);
    } finally {
      setCargandoHistorial(false);
    }
  };

  const handleCargarDocumento = (doc: DocumentoResumen) => {
    try {
      const parsed = JSON.parse(doc.datos_json) as {
        documento?: BotaderoDocumento | ProformaDocumento;
      };
      if (parsed.documento) {
        if (doc.tipo === 'PROFORMA') {
          setProforma(parsed.documento as ProformaDocumento);
          setProformaConfigurada(true);
          setMensajeEstado({
            tipo: 'ok',
            texto: `Propuesta ${doc.consecutivo ?? ''} cargada desde el historial.`,
          });
        } else {
          setDocumento(parsed.documento as BotaderoDocumento);
          setMensajeEstado({
            tipo: 'ok',
            texto: `Reporte ${doc.consecutivo ?? ''} cargado desde el historial.`,
          });
        }
      }
    } catch {
      setMensajeEstado({
        tipo: 'error',
        texto: 'No se pudo leer el snapshot del documento.',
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
    const tipo = moduloActivo === 'PROFORMA' ? 'PROFORMA' : 'BOTADERO';
    const docs = await api.listarDocumentos(tipo);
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
    const tipo = moduloActivo === 'PROFORMA' ? 'PROFORMA' : 'BOTADERO';
    const docs = await api.listarDocumentos(tipo);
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

  if (moduloActivo === 'HOME') {
    return (
      <HomeSelector
        onSeleccionar={(modulo) => {
          setMensajeEstado(null);
          if (modulo === 'PROFORMA') setProformaConfigurada(false);
          setModuloActivo(modulo);
        }}
      />
    );
  }

  if (moduloActivo === 'PROFORMA' && !proformaConfigurada) {
    return (
      <ProformaSetup
        documento={proforma}
        onChangeDocumento={setProforma}
        onContinuar={() => setProformaConfigurada(true)}
        onVolverMenu={() => setModuloActivo('HOME')}
      />
    );
  }

  return (
    <main
      className="app-shell"
      style={{ '--editor-width': `${editorWidth}px` } as React.CSSProperties}
    >
      {moduloActivo === 'BOTADERO' ? (
        <>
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
            onVolverMenu={() => setModuloActivo('HOME')}
          />

          <div
            className="split-resizer"
            onMouseDown={handleStartResize}
            title="Arrastrar para ajustar el ancho del formulario"
          />

          <section className="preview-pane">
            <BotaderoPreview documento={documento} totales={totales} />
          </section>
        </>
      ) : (
        <>
          <ProformaEditor
            documento={proforma}
            totales={totalesProforma}
            exportando={exportando}
            mensajeEstado={mensajeEstado}
            onVolverMenu={() => setModuloActivo('HOME')}
            onChangeDocumento={setProforma}
            onAgregarLinea={handleAgregarLineaProforma}
            onEliminarLinea={handleEliminarLineaProforma}
            onLimpiarFilas={handleLimpiarFilasProforma}
            onActualizarLinea={handleActualizarLineaProforma}
            onExportarPdf={handleExportarProformaPdf}
            onNuevoDocumento={handleNuevaProforma}
            onAbrirHistorial={handleAbrirHistorial}
          />

          <div
            className="split-resizer"
            onMouseDown={handleStartResize}
            title="Arrastrar para ajustar el ancho del formulario"
          />

          <section className="preview-pane">
            <ProformaPreview documento={proforma} totales={totalesProforma} />
          </section>
        </>
      )}

      {historialAbierto && (
        <Suspense fallback={null}>
          <HistorialModal
            abierto={historialAbierto}
            tipo={moduloActivo === 'PROFORMA' ? 'PROFORMA' : 'BOTADERO'}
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

import React, { useMemo, useState } from 'react';
import type { DocumentoResumen } from '../../core/types/documento';
import { formatearMoneda } from '../../core/utils/formatters';

interface ComprobanteFila {
  id: string;
  numero: string;
  fecha: string;
  abonado: number;
  nota: string;
}

type EstadoProforma = 'ACEPTADO PAGO' | 'ACEPTADO NO PAGO' | 'RECHAZADO';

const COMPROBANTES_STORAGE_KEY = 'crr_comprobantes_v1';
const PROFORMA_ESTADOS_KEY = 'crr_proforma_estados_v1';

function leerEstadosProforma(): Record<string, EstadoProforma> {
  try {
    const raw = localStorage.getItem(PROFORMA_ESTADOS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, EstadoProforma>) : {};
  } catch {
    return {};
  }
}

function guardarEstadosProforma(data: Record<string, EstadoProforma>): void {
  try {
    localStorage.setItem(PROFORMA_ESTADOS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function estiloEstadoProforma(estado: EstadoProforma): { background: string; color: string; border: string } {
  if (estado === 'ACEPTADO PAGO') {
    return { background: '#dcfce7', color: '#166534', border: '#86efac' };
  }
  if (estado === 'ACEPTADO NO PAGO') {
    return { background: '#fef3c7', color: '#92400e', border: '#fcd34d' };
  }
  return { background: '#fee2e2', color: '#991b1b', border: '#fca5a5' };
}

function leerComprobantes(): Record<string, ComprobanteFila[]> {
  try {
    const raw = localStorage.getItem(COMPROBANTES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ComprobanteFila[]>) : {};
  } catch {
    return {};
  }
}

function guardarComprobantes(data: Record<string, ComprobanteFila[]>): void {
  try {
    localStorage.setItem(COMPROBANTES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function crearFilaComprobante(): ComprobanteFila {
  return {
    id: `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    numero: '',
    fecha: new Date().toISOString().slice(0, 10),
    abonado: 0,
    nota: '',
  };
}

interface HistorialModalProps {
  abierto: boolean;
  tipo?: 'BOTADERO' | 'PROFORMA';
  documentos: DocumentoResumen[];
  cargando: boolean;
  onCerrar: () => void;
  onCargarDocumento: (doc: DocumentoResumen) => void;
  onCambiarEstadoPago: (id: number, nuevoEstado: 'PAGO' | 'NO PAGO') => void;
  onEliminarDocumento: (id: number) => void;
  onReiniciarHistorial: () => void;
}

type SortField = 'consecutivo' | 'fecha_reporte' | 'cliente_nombre' | 'total' | 'estado';
type SortDir = 'asc' | 'desc';

const ITEMS_POR_PAGINA = 40;

export const HistorialModal: React.FC<HistorialModalProps> = ({
  abierto,
  tipo = 'BOTADERO',
  documentos,
  cargando,
  onCerrar,
  onCargarDocumento,
  onCambiarEstadoPago,
  onEliminarDocumento,
  onReiniciarHistorial,
}) => {
  const [confirmandoVaciar, setConfirmandoVaciar] = useState(false);
  const [confirmandoId, setConfirmandoId] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [sortField, setSortField] = useState<SortField>('consecutivo');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [pagina, setPagina] = useState(1);

  const [docComprobantes, setDocComprobantes] = useState<DocumentoResumen | null>(null);
  const [comprobantesMap, setComprobantesMap] = useState<Record<string, ComprobanteFila[]>>(() =>
    leerComprobantes()
  );
  const [estadosProformaMap, setEstadosProformaMap] = useState<Record<string, EstadoProforma>>(() =>
    leerEstadosProforma()
  );

  const esProforma = tipo === 'PROFORMA';

  const obtenerEstadoProforma = (doc: DocumentoResumen): EstadoProforma => {
    const guardado = estadosProformaMap[String(doc.id)];
    if (guardado) return guardado;
    return doc.estado === 'PAGO' ? 'ACEPTADO PAGO' : 'RECHAZADO';
  };

  const cambiarEstadoProforma = (doc: DocumentoResumen, nuevo: EstadoProforma) => {
    const next = { ...estadosProformaMap, [String(doc.id)]: nuevo };
    setEstadosProformaMap(next);
    guardarEstadosProforma(next);
    if (nuevo === 'ACEPTADO PAGO') {
      if (doc.estado !== 'PAGO') onCambiarEstadoPago(doc.id, 'PAGO');
    } else {
      if (doc.estado !== 'NO PAGO') onCambiarEstadoPago(doc.id, 'NO PAGO');
    }
  };

  const filtradosYOrdenados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const filtrados = q
      ? documentos.filter((doc) => {
          const estadoTexto = esProforma
            ? obtenerEstadoProforma(doc).toLowerCase()
            : doc.estado === 'PAGO'
              ? 'pago'
              : 'no pago';
          const coincideEstado =
            q === 'pago'
              ? estadoTexto === 'pago' || estadoTexto === 'aceptado pago'
              : q === 'no pago'
                ? estadoTexto === 'no pago' || estadoTexto === 'aceptado no pago'
                : estadoTexto.includes(q);
          return (
            (doc.consecutivo ?? '').toLowerCase().includes(q) ||
            doc.cliente_nombre.toLowerCase().includes(q) ||
            doc.fecha_reporte.toLowerCase().includes(q) ||
            String(doc.total).includes(q) ||
            formatearMoneda(doc.total, 'CRC').toLowerCase().includes(q) ||
            coincideEstado
          );
        })
      : documentos;

    return [...filtrados].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'total') {
        cmp = a.total - b.total;
      } else if (sortField === 'estado' && esProforma) {
        cmp = obtenerEstadoProforma(a).localeCompare(obtenerEstadoProforma(b), 'es');
      } else {
        const va = String(a[sortField] ?? '');
        const vb = String(b[sortField] ?? '');
        cmp = va.localeCompare(vb, 'es', { numeric: true });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [documentos, busqueda, sortField, sortDir, esProforma, estadosProformaMap]);

  const totalPaginas = Math.max(1, Math.ceil(filtradosYOrdenados.length / ITEMS_POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtradosYOrdenados.slice(
    (paginaActual - 1) * ITEMS_POR_PAGINA,
    paginaActual * ITEMS_POR_PAGINA
  );

  if (!abierto) return null;

  const actualizarFilasComprobante = (doc: DocumentoResumen, nuevasFilas: ComprobanteFila[]) => {
    const key = String(doc.id);
    const nextMap = { ...comprobantesMap, [key]: nuevasFilas };
    setComprobantesMap(nextMap);
    guardarComprobantes(nextMap);

    const totalAbonado = nuevasFilas.reduce((acc, f) => acc + (Number(f.abonado) || 0), 0);
    if (doc.total > 0 && totalAbonado >= doc.total) {
      if (esProforma) {
        if (obtenerEstadoProforma(doc) !== 'RECHAZADO') {
          cambiarEstadoProforma(doc, 'ACEPTADO PAGO');
          setDocComprobantes({ ...doc, estado: 'PAGO' });
        }
      } else if (doc.estado !== 'PAGO') {
        onCambiarEstadoPago(doc.id, 'PAGO');
        setDocComprobantes({ ...doc, estado: 'PAGO' });
      }
    }
  };

  const abrirComprobantes = (doc: DocumentoResumen) => {
    const key = String(doc.id);
    if (!comprobantesMap[key]) {
      const nextMap = { ...comprobantesMap, [key]: [crearFilaComprobante()] };
      setComprobantesMap(nextMap);
      guardarComprobantes(nextMap);
    }
    setDocComprobantes(doc);
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setPagina(1);
  };

  const renderFlecha = (field: SortField) => {
    if (sortField !== field) return <span style={{ opacity: 0.35, marginLeft: 4 }}>↕</span>;
    return <span style={{ marginLeft: 4 }}>{sortDir === 'asc' ? '▲' : '▼'}</span>;
  };

  const cerrarTodo = () => {
    setConfirmandoVaciar(false);
    setConfirmandoId(null);
    setDocComprobantes(null);
    onCerrar();
  };

  if (docComprobantes) {
    const filas = comprobantesMap[String(docComprobantes.id)] ?? [];
    const totalAbonado = filas.reduce((acc, f) => acc + (Number(f.abonado) || 0), 0);
    const faltanteFinal = Math.max(0, docComprobantes.total - totalAbonado);
    const estaPagado = docComprobantes.total > 0 && totalAbonado >= docComprobantes.total;
    let acumulado = 0;

    return (
      <div className="modal-backdrop" onClick={cerrarTodo}>
        <div
          className="modal-surface"
          style={{
            background: '#ffffff',
            borderRadius: 12,
            width: '96vw',
            maxWidth: 1240,
            height: '88vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 24px 48px rgba(0,0,0,0.28)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="btn"
                onClick={() => setDocComprobantes(null)}
              >
                ← Historial
              </button>
              <div>
                <h3 style={{ margin: 0, fontSize: 17 }}>
                  Comprobantes — N° {docComprobantes.consecutivo ?? '-'}
                </h3>
                <span style={{ fontSize: 12, color: '#6b7280' }}>
                  {docComprobantes.cliente_nombre} &bull; {docComprobantes.fecha_reporte}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  actualizarFilasComprobante(docComprobantes, [...filas, crearFilaComprobante()])
                }
              >
                + Agregar fila
              </button>
              <button type="button" className="btn" onClick={cerrarTodo}>
                Cerrar
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 12,
              padding: '12px 18px',
              background: '#f9fafb',
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>TOTAL DOCUMENTO</div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>
                {formatearMoneda(docComprobantes.total, 'CRC')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>TOTAL ABONADO</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#166534' }}>
                {formatearMoneda(totalAbonado, 'CRC')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>
                {estaPagado ? 'ESTADO' : 'FALTANTE'}
              </div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  color: estaPagado ? '#166534' : '#991b1b',
                }}
              >
                {estaPagado ? 'PAGADO ✓' : formatearMoneda(faltanteFinal, 'CRC')}
              </div>
            </div>
          </div>

          <div style={{ overflowY: 'auto', padding: 16, flex: 1 }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13,
                border: '1px solid #d1d5db',
              }}
            >
              <thead>
                <tr style={{ background: '#1f2022', color: '#ffffff', textAlign: 'left' }}>
                  <th style={{ padding: '8px 10px', border: '1px solid #3f4246', width: '20%' }}>
                    N° Comprobante
                  </th>
                  <th style={{ padding: '8px 10px', border: '1px solid #3f4246', width: '17%' }}>
                    Fecha
                  </th>
                  <th
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #3f4246',
                      width: '20%',
                      textAlign: 'right',
                    }}
                  >
                    Dinero abonado (₡)
                  </th>
                  <th
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #3f4246',
                      width: '20%',
                      textAlign: 'right',
                    }}
                  >
                    Faltante (₡)
                  </th>
                  <th style={{ padding: '8px 10px', border: '1px solid #3f4246' }}>
                    Nota
                  </th>
                  <th
                    style={{
                      padding: '8px 6px',
                      border: '1px solid #3f4246',
                      width: 44,
                      textAlign: 'center',
                    }}
                  />
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => {
                  acumulado += Number(fila.abonado) || 0;
                  const faltanteFila = Math.max(0, docComprobantes.total - acumulado);

                  const actualizarCampo = (patch: Partial<ComprobanteFila>) => {
                    const next = filas.map((f) => (f.id === fila.id ? { ...f, ...patch } : f));
                    actualizarFilasComprobante(docComprobantes, next);
                  };

                  return (
                    <tr key={fila.id}>
                      <td style={{ border: '1px solid #d1d5db', padding: 0 }}>
                        <input
                          type="text"
                          value={fila.numero}
                          placeholder="Ej: 001234"
                          onChange={(e) => actualizarCampo({ numero: e.target.value })}
                          style={{
                            width: '100%',
                            border: 'none',
                            padding: '8px 10px',
                            fontSize: 13,
                            background: 'transparent',
                            outline: 'none',
                          }}
                        />
                      </td>
                      <td style={{ border: '1px solid #d1d5db', padding: 0 }}>
                        <input
                          type="date"
                          value={fila.fecha}
                          onChange={(e) => actualizarCampo({ fecha: e.target.value })}
                          style={{
                            width: '100%',
                            border: 'none',
                            padding: '7px 8px',
                            fontSize: 13,
                            background: 'transparent',
                            outline: 'none',
                          }}
                        />
                      </td>
                      <td style={{ border: '1px solid #d1d5db', padding: 0 }}>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={fila.abonado || ''}
                          placeholder="0"
                          onChange={(e) =>
                            actualizarCampo({ abonado: parseFloat(e.target.value) || 0 })
                          }
                          style={{
                            width: '100%',
                            border: 'none',
                            padding: '8px 10px',
                            fontSize: 13,
                            textAlign: 'right',
                            background: 'transparent',
                            outline: 'none',
                            fontWeight: 600,
                          }}
                        />
                      </td>
                      <td
                        style={{
                          border: '1px solid #d1d5db',
                          padding: '8px 10px',
                          textAlign: 'right',
                          background: '#f9fafb',
                          fontWeight: 700,
                          color: faltanteFila === 0 ? '#166534' : '#374151',
                        }}
                      >
                        {formatearMoneda(faltanteFila, 'CRC')}
                      </td>
                      <td style={{ border: '1px solid #d1d5db', padding: 0 }}>
                        <input
                          type="text"
                          value={fila.nota}
                          placeholder="Opcional"
                          onChange={(e) => actualizarCampo({ nota: e.target.value })}
                          style={{
                            width: '100%',
                            border: 'none',
                            padding: '8px 10px',
                            fontSize: 13,
                            background: 'transparent',
                            outline: 'none',
                          }}
                        />
                      </td>
                      <td style={{ border: '1px solid #d1d5db', textAlign: 'center', padding: 2 }}>
                        <button
                          type="button"
                          className="btn"
                          title="Eliminar fila"
                          style={{ padding: '2px 7px', color: '#b91c1c', border: 'none' }}
                          onClick={() => {
                            const next = filas.filter((f) => f.id !== fila.id);
                            actualizarFilasComprobante(docComprobantes, next);
                          }}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filas.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        padding: 18,
                        textAlign: 'center',
                        color: '#6b7280',
                        border: '1px solid #d1d5db',
                      }}
                    >
                      No hay abonos registrados. Usa &quot;+ Agregar fila&quot; para añadir un comprobante.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" onClick={cerrarTodo}>
      <div
        className="modal-surface"
        style={{
          background: '#ffffff',
          borderRadius: 12,
          width: '96vw',
          maxWidth: 1240,
          height: '88vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 48px rgba(0,0,0,0.28)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 17 }}>
              {esProforma ? 'Historial de Propuestas / Ofertas' : 'Historial de Reportes'}
            </h3>
            <span style={{ fontSize: 12, color: '#6b7280' }}>
              {esProforma ? 'Últimas propuestas registradas' : 'Últimos reportes registrados'}
            </span>
          </div>

          <input
            type="text"
            placeholder="Buscar por cliente, N°, fecha, monto o estado..."
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setPagina(1);
            }}
            style={{
              flex: 1,
              minWidth: 240,
              maxWidth: 380,
              border: '1px solid #d1d5db',
              borderRadius: 6,
              padding: '7px 10px',
              fontSize: 13,
            }}
          />

          <div style={{ display: 'flex', gap: 8 }}>
            {documentos.length > 0 && !confirmandoVaciar && (
              <button
                type="button"
                className="btn"
                style={{ color: '#b91c1c', borderColor: '#fecaca' }}
                onClick={() => setConfirmandoVaciar(true)}
              >
                Vaciar y Reiniciar Historial
              </button>
            )}
            {confirmandoVaciar && (
              <button
                type="button"
                className="btn"
                style={{ background: '#dc2626', borderColor: '#b91c1c', color: '#ffffff' }}
                onClick={() => {
                  setConfirmandoVaciar(false);
                  onReiniciarHistorial();
                }}
              >
                ¿Confirmar borrado total?
              </button>
            )}
            <button type="button" className="btn" onClick={cerrarTodo}>
              Cerrar
            </button>
          </div>
        </div>

        <div style={{ overflowY: 'auto', padding: 16, flex: 1 }}>
          {cargando ? (
            <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
              Cargando historial...
            </p>
          ) : visibles.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
              {busqueda ? 'No hay reportes que coincidan con la búsqueda.' : 'Aún no hay reportes emitidos.'}
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left', userSelect: 'none' }}>
                  <th style={{ padding: '8px 6px', cursor: 'pointer' }} onClick={() => toggleSort('consecutivo')}>
                    N°{renderFlecha('consecutivo')}
                  </th>
                  <th style={{ padding: '8px 6px', cursor: 'pointer' }} onClick={() => toggleSort('fecha_reporte')}>
                    Fecha{renderFlecha('fecha_reporte')}
                  </th>
                  <th style={{ padding: '8px 6px', cursor: 'pointer' }} onClick={() => toggleSort('cliente_nombre')}>
                    Cliente{renderFlecha('cliente_nombre')}
                  </th>
                  <th
                    style={{ padding: '8px 6px', textAlign: 'right', cursor: 'pointer' }}
                    onClick={() => toggleSort('total')}
                  >
                    Total{renderFlecha('total')}
                  </th>
                  <th style={{ padding: '8px 6px', textAlign: 'right' }}>
                    Faltante
                  </th>
                  <th
                    style={{ padding: '8px 6px', textAlign: 'center', cursor: 'pointer' }}
                    onClick={() => toggleSort('estado')}
                  >
                    Estado{renderFlecha('estado')}
                  </th>
                  <th style={{ padding: '8px 6px', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((doc) => {
                  const esPago = doc.estado === 'PAGO';
                  const siguienteEstado: 'PAGO' | 'NO PAGO' = esPago ? 'NO PAGO' : 'PAGO';
                  const confirmandoEste = confirmandoId === doc.id;
                  const filasDoc = comprobantesMap[String(doc.id)] ?? [];
                  const totalAbonadoDoc = filasDoc.reduce((acc, f) => acc + (Number(f.abonado) || 0), 0);
                  const faltanteDoc = Math.max(0, doc.total - totalAbonadoDoc);

                  return (
                    <tr key={doc.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '8px 6px', fontWeight: 700 }}>{doc.consecutivo ?? '-'}</td>
                      <td style={{ padding: '8px 6px' }}>{doc.fecha_reporte}</td>
                      <td style={{ padding: '8px 6px' }}>{doc.cliente_nombre}</td>
                      <td style={{ padding: '8px 6px', textAlign: 'right', fontWeight: 600 }}>
                        {formatearMoneda(doc.total, 'CRC')}
                      </td>
                      <td
                        style={{
                          padding: '8px 6px',
                          textAlign: 'right',
                          fontWeight: 600,
                          color: faltanteDoc === 0 ? '#166534' : '#991b1b',
                        }}
                      >
                        {formatearMoneda(faltanteDoc, 'CRC')}
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                        {esProforma ? (
                          (() => {
                            const est = obtenerEstadoProforma(doc);
                            const estilo = estiloEstadoProforma(est);
                            return (
                              <select
                                value={est}
                                onChange={(e) =>
                                  cambiarEstadoProforma(doc, e.target.value as EstadoProforma)
                                }
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '4px 8px',
                                  borderRadius: 999,
                                  background: estilo.background,
                                  color: estilo.color,
                                  border: `1px solid ${estilo.border}`,
                                  cursor: 'pointer',
                                  outline: 'none',
                                }}
                              >
                                <option value="ACEPTADO PAGO">ACEPTADO PAGO</option>
                                <option value="ACEPTADO NO PAGO">ACEPTADO NO PAGO</option>
                                <option value="RECHAZADO">RECHAZADO</option>
                              </select>
                            );
                          })()
                        ) : (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 999,
                              background: esPago ? '#dcfce7' : '#fee2e2',
                              color: esPago ? '#166534' : '#991b1b',
                            }}
                          >
                            {esPago ? 'PAGO' : 'NO PAGO'}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            onClick={() => onCargarDocumento(doc)}
                          >
                            Ver
                          </button>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            onClick={() => abrirComprobantes(doc)}
                          >
                            Comprobantes
                          </button>
                          {!esProforma && (
                            <button
                              type="button"
                              className="btn"
                              style={{
                                padding: '4px 8px',
                                fontSize: 12,
                                color: esPago ? '#991b1b' : '#166534',
                              }}
                              onClick={() => onCambiarEstadoPago(doc.id, siguienteEstado)}
                            >
                              {esPago ? 'Marcar NO PAGO' : 'Marcar PAGO'}
                            </button>
                          )}
                          {!confirmandoEste ? (
                            <button
                              type="button"
                              className="btn"
                              style={{ padding: '4px 8px', fontSize: 12, color: '#b91c1c' }}
                              onClick={() => setConfirmandoId(doc.id)}
                            >
                              Eliminar
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn"
                              style={{
                                padding: '4px 8px',
                                fontSize: 12,
                                background: '#dc2626',
                                borderColor: '#b91c1c',
                                color: '#ffffff',
                              }}
                              onClick={() => {
                                setConfirmandoId(null);
                                onEliminarDocumento(doc.id);
                              }}
                            >
                              ¿Confirmar?
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {totalPaginas > 1 && (
          <div
            style={{
              padding: '10px 18px',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
              color: '#4b5563',
            }}
          >
            <span>
              Mostrando {visibles.length} de {filtradosYOrdenados.length} reportes
            </span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="btn"
                disabled={paginaActual <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <span>
                Página {paginaActual} de {totalPaginas}
              </span>
              <button
                type="button"
                className="btn"
                disabled={paginaActual >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

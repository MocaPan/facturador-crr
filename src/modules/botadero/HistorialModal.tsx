import React, { useMemo, useState } from 'react';
import type { DocumentoResumen } from '../../core/types/documento';
import { formatearMoneda } from '../../core/utils/formatters';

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

  const filtradosYOrdenados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const filtrados = q
      ? documentos.filter((doc) => {
          const estadoTexto = doc.estado === 'PAGO' ? 'pago' : 'no pago';
          const coincideEstado =
            q === 'pago'
              ? estadoTexto === 'pago'
              : q === 'no pago'
                ? estadoTexto === 'no pago'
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
      } else {
        const va = String(a[sortField] ?? '');
        const vb = String(b[sortField] ?? '');
        cmp = va.localeCompare(vb, 'es', { numeric: true });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [documentos, busqueda, sortField, sortDir]);

  const totalPaginas = Math.max(1, Math.ceil(filtradosYOrdenados.length / ITEMS_POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtradosYOrdenados.slice(
    (paginaActual - 1) * ITEMS_POR_PAGINA,
    paginaActual * ITEMS_POR_PAGINA
  );

  if (!abierto) return null;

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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
      }}
      onClick={onCerrar}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 10,
          width: '94vw',
          maxWidth: 1040,
          height: '88vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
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
              {tipo === 'PROFORMA' ? 'Historial de Propuestas / Ofertas' : 'Historial de Reportes'}
            </h3>
            <span style={{ fontSize: 12, color: '#6b7280' }}>
              {tipo === 'PROFORMA' ? 'Últimas propuestas registradas' : 'Últimos reportes registrados'}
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
            <button
              type="button"
              className="btn"
              onClick={() => {
                setConfirmandoVaciar(false);
                setConfirmandoId(null);
                onCerrar();
              }}
            >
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

                  return (
                    <tr key={doc.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '8px 6px', fontWeight: 700 }}>{doc.consecutivo ?? '-'}</td>
                      <td style={{ padding: '8px 6px' }}>{doc.fecha_reporte}</td>
                      <td style={{ padding: '8px 6px' }}>{doc.cliente_nombre}</td>
                      <td style={{ padding: '8px 6px', textAlign: 'right', fontWeight: 600 }}>
                        {formatearMoneda(doc.total, 'CRC')}
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'center' }}>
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
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            onClick={() => onCargarDocumento(doc)}
                          >
                            Ver / Cargar
                          </button>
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

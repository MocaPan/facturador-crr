import React from 'react';
import type { ResultadoTotales } from '../../core/types/documento';
import { esFechaValida, formatearMoneda, normalizarFecha } from '../../core/utils/formatters';
import {
  FILAS_POR_PAGINA_BOTADERO,
  type BotaderoDocumento,
  type BotaderoLinea,
} from './botadero.schema';

interface BotaderoEditorProps {
  documento: BotaderoDocumento;
  totales: ResultadoTotales;
  rutaSalida: string | null;
  exportando: boolean;
  mensajeEstado: string | null;
  onChangeDocumento: (doc: BotaderoDocumento) => void;
  onAgregarLinea: () => void;
  onEliminarLinea: (id: string) => void;
  onLimpiarFilas: () => void;
  onActualizarLinea: (id: string, campo: keyof BotaderoLinea, valor: string | number) => void;
  onSeleccionarCarpeta: () => void;
  onExportarPdf: (elegirUbicacionPuntual: boolean) => void;
  onNuevoReporte: () => void;
}

export const BotaderoEditor: React.FC<BotaderoEditorProps> = ({
  documento,
  totales,
  rutaSalida,
  exportando,
  mensajeEstado,
  onChangeDocumento,
  onAgregarLinea,
  onEliminarLinea,
  onLimpiarFilas,
  onActualizarLinea,
  onSeleccionarCarpeta,
  onExportarPdf,
  onNuevoReporte,
}) => {
  const totalPaginas = Math.max(1, Math.ceil(documento.lineas.length / FILAS_POR_PAGINA_BOTADERO));

  return (
    <aside className="editor-pane">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16 }}>Reporte Recibidor de Tierra</h2>
          <span style={{ fontSize: 12, color: '#6b7280' }}>Fase 1 &bull; Botadero CRR</span>
        </div>
        <button type="button" className="btn" onClick={onNuevoReporte}>
          Nuevo
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label htmlFor="consecutivo">N° Reporte</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              id="consecutivo"
              type="text"
              value={documento.consecutivo}
              disabled={!documento.consecutivoManual}
              onChange={(e) =>
                onChangeDocumento({ ...documento, consecutivo: e.target.value.toUpperCase() })
              }
              style={{ flex: 1, background: documento.consecutivoManual ? '#fff' : '#f3f4f6' }}
            />
            <button
              type="button"
              className="btn"
              title={documento.consecutivoManual ? 'Bloquear consecutivo' : 'Desbloquear para editar'}
              onClick={() =>
                onChangeDocumento({
                  ...documento,
                  consecutivoManual: !documento.consecutivoManual,
                })
              }
            >
              {documento.consecutivoManual ? '🔓' : '🔒'}
            </button>
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="fechaReporte">Fecha del Reporte</label>
          <input
            id="fechaReporte"
            type="text"
            placeholder="Ej: 17/12/2026 o 17-12-26"
            value={documento.fechaReporte}
            onChange={(e) =>
              onChangeDocumento({ ...documento, fechaReporte: e.target.value })
            }
            onBlur={(e) =>
              onChangeDocumento({ ...documento, fechaReporte: normalizarFecha(e.target.value) })
            }
            style={{
              borderColor:
                documento.fechaReporte.trim() && !esFechaValida(documento.fechaReporte)
                  ? '#dc2626'
                  : undefined,
            }}
          />
          {documento.fechaReporte.trim() && !esFechaValida(documento.fechaReporte) && (
            <span style={{ fontSize: 11, color: '#dc2626' }}>
              Fecha no válida. Usa formato día/mes/año (ej. 17/12/2026).
            </span>
          )}
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="clienteNombre">Cliente / A nombre de</label>
        <input
          id="clienteNombre"
          type="text"
          placeholder="Nombre completo o empresa"
          value={documento.clienteNombre}
          onChange={(e) =>
            onChangeDocumento({ ...documento, clienteNombre: e.target.value.toUpperCase() })
          }
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <strong style={{ fontSize: 13 }}>
          Detalle ({documento.lineas.length} {documento.lineas.length === 1 ? 'fila' : 'filas'} &bull;{' '}
          {totalPaginas} {totalPaginas === 1 ? 'página' : 'páginas'})
        </strong>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn"
            disabled={documento.lineas.length <= 1}
            title="Eliminar todas las filas adicionales (deja 1 fila)"
            onClick={onLimpiarFilas}
          >
            Limpiar
          </button>
          <button type="button" className="btn" onClick={onAgregarLinea}>
            + Agregar fila
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {documento.lineas.map((linea, idx) => (
          <div
            key={linea.id}
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: 10,
              background: '#f9fafb',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                Fila #{idx + 1}
              </span>
              <button
                type="button"
                className="btn"
                style={{ padding: '2px 8px', fontSize: 11 }}
                onClick={() => onEliminarLinea(linea.id)}
              >
                Quitar
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <input
                  type="text"
                  placeholder="Fechas (ej. 17/12/2026)"
                  value={linea.fechas}
                  onChange={(e) => onActualizarLinea(linea.id, 'fechas', e.target.value)}
                  onBlur={(e) =>
                    onActualizarLinea(linea.id, 'fechas', normalizarFecha(e.target.value))
                  }
                  style={{
                    borderColor:
                      linea.fechas.trim() && !esFechaValida(linea.fechas) ? '#dc2626' : undefined,
                  }}
                />
                {linea.fechas.trim() && !esFechaValida(linea.fechas) && (
                  <span style={{ fontSize: 10.5, color: '#dc2626' }}>Fecha no válida</span>
                )}
              </div>
              <input
                type="text"
                placeholder="N° Boleta"
                value={linea.numeroBoleta}
                onChange={(e) =>
                  onActualizarLinea(linea.id, 'numeroBoleta', e.target.value.toUpperCase())
                }
              />
            </div>

            <input
              type="text"
              placeholder="Descripción"
              value={linea.descripcion}
              onChange={(e) =>
                onActualizarLinea(linea.id, 'descripcion', e.target.value.toUpperCase())
              }
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 6 }}>
              <input
                type="number"
                min={0}
                step="any"
                placeholder="Cantidad"
                value={linea.cantidad || ''}
                onChange={(e) =>
                  onActualizarLinea(linea.id, 'cantidad', parseFloat(e.target.value) || 0)
                }
              />
              <input
                type="number"
                min={0}
                step="any"
                placeholder="Precio Unitario (₡)"
                value={linea.precioUnitario || ''}
                onChange={(e) =>
                  onActualizarLinea(linea.id, 'precioUnitario', parseFloat(e.target.value) || 0)
                }
              />
            </div>
          </div>
        ))}
      </div>

      <div className="field-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="observaciones">Observaciones</label>
          <span style={{ fontSize: 11, color: '#6b7280' }}>
            {documento.observaciones.length}/240
          </span>
        </div>
        <textarea
          id="observaciones"
          rows={3}
          maxLength={240}
          placeholder="Notas adicionales del reporte..."
          value={documento.observaciones}
          onChange={(e) =>
            onChangeDocumento({ ...documento, observaciones: e.target.value.toUpperCase() })
          }
          style={{ resize: 'vertical', minHeight: 62, maxHeight: 96 }}
        />
      </div>

      <div
        style={{
          background: '#f3f4f6',
          padding: 10,
          borderRadius: 8,
          fontSize: 13,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal:</span>
          <strong>{formatearMoneda(totales.subtotal, totales.moneda)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>IVA ({totales.ivaPorcentaje}%):</span>
          <strong>{formatearMoneda(totales.ivaMonto, totales.moneda)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
          <span>Total Final:</span>
          <strong style={{ color: '#d97706' }}>{formatearMoneda(totales.total, totales.moneda)}</strong>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 11, color: '#4b5563', wordBreak: 'break-all' }}>
          <strong>Carpeta PDF:</strong> {rutaSalida ?? 'No configurada (se pedirá al exportar)'}
        </div>
        <button type="button" className="btn" onClick={onSeleccionarCarpeta}>
          Cambiar carpeta de guardado
        </button>
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={exportando}
            onClick={() => onExportarPdf(false)}
          >
            {exportando ? 'Exportando...' : 'Emitir y Guardar PDF'}
          </button>
          <button
            type="button"
            className="btn btn-dark"
            disabled={exportando}
            onClick={() => onExportarPdf(true)}
          >
            Guardar como…
          </button>
        </div>
      </div>

      {mensajeEstado && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #10b981',
            color: '#065f46',
            padding: '8px 10px',
            borderRadius: 6,
            fontSize: 12,
          }}
        >
          {mensajeEstado}
        </div>
      )}
    </aside>
  );
};

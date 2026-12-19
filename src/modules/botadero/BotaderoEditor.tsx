import React from 'react';
import type { ResultadoTotales } from '../../core/types/documento';
import { esFechaValida, formatearMoneda, normalizarFecha } from '../../core/utils/formatters';
import {
  FILAS_POR_PAGINA_BOTADERO,
  type BotaderoDocumento,
  type BotaderoLinea,
} from './botadero.schema';

export interface MensajeEstado {
  tipo: 'ok' | 'error';
  texto: string;
}

interface BotaderoEditorProps {
  documento: BotaderoDocumento;
  totales: ResultadoTotales;
  clientesSugeridos: string[];
  exportando: boolean;
  mensajeEstado: MensajeEstado | null;
  onChangeDocumento: (doc: BotaderoDocumento) => void;
  onAgregarLinea: () => void;
  onEliminarLinea: (id: string) => void;
  onLimpiarFilas: () => void;
  onActualizarLinea: (id: string, campo: keyof BotaderoLinea, valor: string | number) => void;
  onExportarPdf: () => void;
  onNuevoReporte: () => void;
  onAbrirHistorial: () => void;
  onVolverMenu?: () => void;
}

export const BotaderoEditor: React.FC<BotaderoEditorProps> = ({
  documento,
  totales,
  clientesSugeridos,
  exportando,
  mensajeEstado,
  onChangeDocumento,
  onAgregarLinea,
  onEliminarLinea,
  onLimpiarFilas,
  onActualizarLinea,
  onExportarPdf,
  onNuevoReporte,
  onAbrirHistorial,
  onVolverMenu,
}) => {
  const totalPaginas = Math.max(1, Math.ceil(documento.lineas.length / FILAS_POR_PAGINA_BOTADERO));

  const sugerenciaCliente = React.useMemo(() => {
    const q = documento.clienteNombre.trim().toUpperCase();
    if (!q) return '';
    return (
      clientesSugeridos.find(
        (c) => c.toUpperCase().startsWith(q) && c.toUpperCase() !== q
      ) ?? ''
    );
  }, [documento.clienteNombre, clientesSugeridos]);

  const handleEnterCampo = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    siguienteCampo?: string,
    esUltimoDeFila = false
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    if (esUltimoDeFila) {
      if (rowIdx === documento.lineas.length - 1) {
        onAgregarLinea();
        window.setTimeout(() => {
          document.getElementById(`fila-${rowIdx + 1}-fechas`)?.focus();
        }, 30);
      } else {
        document.getElementById(`fila-${rowIdx + 1}-fechas`)?.focus();
      }
      return;
    }

    if (siguienteCampo) {
      document.getElementById(`fila-${rowIdx}-${siguienteCampo}`)?.focus();
    }
  };

  return (
    <aside className="editor-pane">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          {onVolverMenu && (
            <button
              type="button"
              className="btn"
              style={{ padding: '3px 8px', fontSize: 11.5, marginBottom: 6 }}
              onClick={onVolverMenu}
            >
              ← Menú
            </button>
          )}
          <h2 style={{ margin: 0, fontSize: 16 }}>Reporte Recibidor de Tierra</h2>
          <span style={{ fontSize: 12, color: '#6b7280' }}>Botadero CRR</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn" onClick={onAbrirHistorial}>
            Historial
          </button>
          <button type="button" className="btn" onClick={onNuevoReporte}>
            Nuevo
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label htmlFor="consecutivo">N° Reporte</label>
          <input
            id="consecutivo"
            type="text"
            value={documento.consecutivo}
            readOnly
            disabled
            style={{ background: '#f3f4f6', color: '#374151', fontWeight: 700 }}
          />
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="clienteNombre">Cliente / A nombre de</label>
          {sugerenciaCliente && (
            <span style={{ fontSize: 11, color: '#d97706', fontWeight: 600 }}>
              Tab → {sugerenciaCliente}
            </span>
          )}
        </div>
        <input
          id="clienteNombre"
          type="text"
          list="clientes-sugeridos"
          placeholder="Nombre completo o empresa"
          value={documento.clienteNombre}
          onChange={(e) =>
            onChangeDocumento({ ...documento, clienteNombre: e.target.value.toUpperCase() })
          }
          onKeyDown={(e) => {
            if (e.key === 'Tab' && sugerenciaCliente) {
              e.preventDefault();
              onChangeDocumento({ ...documento, clienteNombre: sugerenciaCliente });
            }
          }}
        />
        <datalist id="clientes-sugeridos">
          {clientesSugeridos.map((nombre) => (
            <option key={nombre} value={nombre} />
          ))}
        </datalist>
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
                  id={`fila-${idx}-fechas`}
                  type="text"
                  placeholder="Fechas (ej. 17/12/2026)"
                  value={linea.fechas}
                  onChange={(e) => onActualizarLinea(linea.id, 'fechas', e.target.value)}
                  onBlur={(e) =>
                    onActualizarLinea(linea.id, 'fechas', normalizarFecha(e.target.value))
                  }
                  onKeyDown={(e) => handleEnterCampo(e, idx, 'boleta')}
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
                id={`fila-${idx}-boleta`}
                type="text"
                placeholder="N° Boleta"
                value={linea.numeroBoleta}
                onChange={(e) =>
                  onActualizarLinea(linea.id, 'numeroBoleta', e.target.value.toUpperCase())
                }
                onKeyDown={(e) => handleEnterCampo(e, idx, 'descripcion')}
              />
            </div>

            <input
              id={`fila-${idx}-descripcion`}
              type="text"
              placeholder="Descripción"
              value={linea.descripcion}
              onChange={(e) =>
                onActualizarLinea(linea.id, 'descripcion', e.target.value.toUpperCase())
              }
              onKeyDown={(e) => handleEnterCampo(e, idx, 'cantidad')}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 6 }}>
              <input
                id={`fila-${idx}-cantidad`}
                type="number"
                min={0}
                step="any"
                placeholder="Cantidad"
                value={linea.cantidad || ''}
                onChange={(e) =>
                  onActualizarLinea(linea.id, 'cantidad', parseFloat(e.target.value) || 0)
                }
                onKeyDown={(e) => handleEnterCampo(e, idx, 'precio')}
              />
              <input
                id={`fila-${idx}-precio`}
                type="number"
                min={0}
                step="any"
                placeholder="Precio Unitario (₡)"
                value={linea.precioUnitario || ''}
                onChange={(e) =>
                  onActualizarLinea(linea.id, 'precioUnitario', parseFloat(e.target.value) || 0)
                }
                onKeyDown={(e) => handleEnterCampo(e, idx, undefined, true)}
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
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={documento.convertirDolares}
            onChange={(e) =>
              onChangeDocumento({ ...documento, convertirDolares: e.target.checked })
            }
          />
          Conversión a Dólares
        </label>

        {documento.convertirDolares && (
          <div className="field-group">
            <label htmlFor="tipoCambio">Tipo de cambio (₡ por $1)</label>
            <input
              id="tipoCambio"
              type="number"
              min={1}
              step="any"
              value={documento.tipoCambio || ''}
              onChange={(e) => {
                const tc = parseFloat(e.target.value) || 0;
                if (tc > 0) {
                  localStorage.setItem('crr_tipo_cambio', String(tc));
                }
                onChangeDocumento({ ...documento, tipoCambio: tc });
              }}
            />
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center', padding: '10px 14px', fontSize: 14 }}
          disabled={exportando}
          onClick={onExportarPdf}
        >
          {exportando ? 'Generando PDF...' : 'Emitir y Guardar PDF'}
        </button>
      </div>

      {mensajeEstado && (
        <div
          style={{
            background: mensajeEstado.tipo === 'error' ? '#fef2f2' : '#ecfdf5',
            border: `1px solid ${mensajeEstado.tipo === 'error' ? '#ef4444' : '#10b981'}`,
            color: mensajeEstado.tipo === 'error' ? '#991b1b' : '#065f46',
            padding: '8px 10px',
            borderRadius: 6,
            fontSize: 12,
          }}
        >
          {mensajeEstado.texto}
        </div>
      )}
    </aside>
  );
};

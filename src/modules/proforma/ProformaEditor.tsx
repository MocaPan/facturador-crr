import { useEffect, useState } from 'react';
import { cargarContactos, guardarContactos, type ContactoItem } from './contactosStorage';
import type { ResultadoTotales } from '../../core/types/documento';
import { formatearMoneda } from '../../core/utils/formatters';
import type { MensajeEstado } from '../botadero/BotaderoEditor';
import {
  crearColumnaExtra,
  crearSeccionExtra,
  DEFAULT_COLUMNAS_BASE,
  type ProformaDocumento,
  type ProformaLinea,
} from './proforma.schema';

function formatConVinetas(texto: string): string {
  if (!texto) return '';
  return texto
    .split('\n')
    .map((line) => {
      const sinVineta = line.replace(/^\s*[•\-*]\s*/, '');
      return sinVineta.length > 0 ? `• ${sinVineta}` : line;
    })
    .join('\n');
}

interface ProformaEditorProps {
  documento: ProformaDocumento;
  totales: ResultadoTotales;
  exportando: boolean;
  mensajeEstado: MensajeEstado | null;
  onVolverMenu: () => void;
  onChangeDocumento: (next: ProformaDocumento) => void;
  onAgregarLinea: () => void;
  onEliminarLinea: (id: string) => void;
  onLimpiarFilas: () => void;
  onActualizarLinea: (
    id: string,
    campo: keyof ProformaLinea,
    valor: string | number
  ) => void;
  onExportarPdf: () => void;
  onNuevoDocumento: () => void;
  onAbrirHistorial: () => void;
}

const SECCIONES_OPCIONALES: Array<{
  key: keyof Pick<
    ProformaDocumento,
    | 'mostrarPresentacion'
    | 'mostrarCondiciones'
    | 'mostrarAclaraciones'
    | 'mostrarIncluye'
    | 'mostrarNoIncluye'
    | 'mostrarContacto'
  >;
  label: string;
}> = [
  { key: 'mostrarPresentacion', label: 'Presentación' },
  { key: 'mostrarCondiciones', label: 'Condiciones' },
  { key: 'mostrarAclaraciones', label: 'Aclaraciones' },
  { key: 'mostrarIncluye', label: 'Oferta incluye' },
  { key: 'mostrarNoIncluye', label: 'Oferta no incluye' },
  { key: 'mostrarContacto', label: 'Contacto' },
];

export function ProformaEditor({
  documento,
  totales,
  exportando,
  mensajeEstado,
  onVolverMenu,
  onChangeDocumento,
  onAgregarLinea,
  onEliminarLinea,
  onLimpiarFilas,
  onActualizarLinea,
  onExportarPdf,
  onNuevoDocumento,
  onAbrirHistorial,
}: ProformaEditorProps) {
  const update = <K extends keyof ProformaDocumento>(campo: K, valor: ProformaDocumento[K]) => {
    onChangeDocumento({ ...documento, [campo]: valor });
  };

  const [contactos, setContactos] = useState<ContactoItem[]>(() => cargarContactos());
  const [configContactosAbierto, setConfigContactosAbierto] = useState(false);
  const [nuevoContactoNombre, setNuevoContactoNombre] = useState('');
  const [nuevoContactoTel, setNuevoContactoTel] = useState('');
  const [nuevoContactoCorreo, setNuevoContactoCorreo] = useState('');

  useEffect(() => {
    const sync = () => setContactos(cargarContactos());
    window.addEventListener('crr-contactos-updated', sync);
    return () => window.removeEventListener('crr-contactos-updated', sync);
  }, []);

  const agregarContacto = () => {
    const nombre = nuevoContactoNombre.trim();
    const correo = nuevoContactoCorreo.trim();
    if (!nombre || !correo) return;
    const nuevo: ContactoItem = {
      id: `contacto-${Date.now()}`,
      nombre,
      telefono: nuevoContactoTel.trim(),
      correo,
    };
    const next = [...contactos, nuevo];
    setContactos(next);
    guardarContactos(next);
    update('contactoId', nuevo.id);
    setNuevoContactoNombre('');
    setNuevoContactoTel('');
    setNuevoContactoCorreo('');
  };

  const eliminarContacto = (id: string) => {
    if (contactos.length <= 1) return;
    const next = contactos.filter((c) => c.id !== id);
    setContactos(next);
    guardarContactos(next);
    if (documento.contactoId === id) {
      update('contactoId', next[0].id);
    }
  };

  const totalCamposFila = 4 + documento.columnasExtra.length;

  const handleEnterFila = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    fieldIdx: number
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (fieldIdx < totalCamposFila - 1) {
      document.getElementById(`pf-fila-${rowIdx}-${fieldIdx + 1}`)?.focus();
    } else if (rowIdx < documento.lineas.length - 1) {
      document.getElementById(`pf-fila-${rowIdx + 1}-0`)?.focus();
    } else {
      onAgregarLinea();
      window.setTimeout(() => {
        document.getElementById(`pf-fila-${rowIdx + 1}-0`)?.focus();
      }, 30);
    }
  };

  return (
    <aside className="editor-pane">
      {/* Header idéntico a Botadero */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div>
          <button
            type="button"
            className="btn"
            style={{ padding: '3px 8px', fontSize: 11.5, marginBottom: 6 }}
            onClick={onVolverMenu}
          >
            ← Menú
          </button>
          <h2 style={{ margin: 0, fontSize: 16 }}>Propuesta / Oferta</h2>
          <span style={{ fontSize: 12, color: '#6b7280' }}>Proforma estilo machote CRR</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn" onClick={onAbrirHistorial}>
            Historial
          </button>
          <button type="button" className="btn" onClick={onNuevoDocumento}>
            Nueva
          </button>
        </div>
      </div>

      {mensajeEstado && (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: 6,
            fontSize: 12.5,
            background: mensajeEstado.tipo === 'ok' ? '#ecfdf5' : '#fef2f2',
            color: mensajeEstado.tipo === 'ok' ? '#065f46' : '#991b1b',
            border: `1px solid ${mensajeEstado.tipo === 'ok' ? '#a7f3d0' : '#fecaca'}`,
          }}
          role="status"
        >
          {mensajeEstado.texto}
        </div>
      )}

      {/* Encabezado */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label htmlFor="pf-consecutivo">Oferta N°</label>
          <input
            id="pf-consecutivo"
            type="text"
            value={documento.consecutivo}
            disabled={!documento.consecutivoManual}
            style={
              !documento.consecutivoManual
                ? { background: '#f3f4f6', color: '#374151', fontWeight: 700 }
                : undefined
            }
            onChange={(e) => update('consecutivo', e.target.value)}
          />
        </div>
        <div className="field-group">
          <label htmlFor="pf-fecha">Fecha</label>
          <input
            id="pf-fecha"
            type="text"
            placeholder="DD/MM/YYYY"
            value={documento.fecha}
            onChange={(e) => update('fecha', e.target.value)}
          />
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#374151', marginTop: -6 }}>
        <input
          type="checkbox"
          checked={documento.consecutivoManual}
          onChange={(e) => update('consecutivoManual', e.target.checked)}
        />
        <span>Editar número de oferta manualmente</span>
      </label>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="field-group">
          <label htmlFor="pf-moneda">Moneda</label>
          <select
            id="pf-moneda"
            value={documento.moneda}
            onChange={(e) => update('moneda', e.target.value as 'CRC' | 'USD')}
          >
            <option value="CRC">Colones (₡)</option>
            <option value="USD">Dólares ($)</option>
          </select>
        </div>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 12.5,
            color: '#374151',
            paddingTop: 18,
          }}
        >
          <input
            type="checkbox"
            checked={documento.mostrarAmbasMonedas}
            onChange={(e) => update('mostrarAmbasMonedas', e.target.checked)}
          />
          <span>Mostrar en ₡ y $</span>
        </label>
      </div>

      {documento.mostrarAmbasMonedas && (
        <div className="field-group">
          <label htmlFor="pf-tc">Tipo de cambio (1 USD en colones)</label>
          <input
            id="pf-tc"
            type="number"
            min="1"
            step="any"
            value={documento.tipoCambio}
            onChange={(e) => update('tipoCambio', Math.max(1, parseFloat(e.target.value) || 515))}
          />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 12.5,
            color: '#374151',
          }}
        >
          <input
            type="checkbox"
            checked={documento.aplicarIva}
            onChange={(e) => update('aplicarIva', e.target.checked)}
          />
          <span>Aplicar IVA ({documento.ivaPorcentaje}%)</span>
        </label>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 12.5,
            color: '#374151',
          }}
        >
          <input
            type="checkbox"
            checked={documento.mostrarColumnaIva}
            onChange={(e) => update('mostrarColumnaIva', e.target.checked)}
          />
          <span>Columna IVA por fila</span>
        </label>
      </div>

      {/* Secciones opcionales */}
      <div
        style={{
          borderTop: '1px solid #e5e7eb',
          paddingTop: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>
            Secciones del documento
          </div>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 9px', fontSize: 12 }}
            onClick={() =>
              update('seccionesExtra', [
                ...(documento.seccionesExtra ?? []),
                crearSeccionExtra((documento.seccionesExtra ?? []).length),
              ])
            }
          >
            + Sección
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            padding: 10,
          }}
        >
          {SECCIONES_OPCIONALES.map((sec) => (
            <label
              key={sec.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: '#374151',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={documento[sec.key]}
                onChange={(e) => update(sec.key, e.target.checked)}
              />
              <span>{sec.label}</span>
            </label>
          ))}
        </div>

        {documento.mostrarPresentacion && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="field-group">
              <label htmlFor="pf-saludo">Saludo</label>
              <input
                id="pf-saludo"
                type="text"
                value={documento.saludo}
                onChange={(e) => update('saludo', e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="pf-presentacion-texto">
                Texto de presentación (usa {'{{cliente}}'}, {'{{proyecto}}'}, {'{{ubicacion}}'})
              </label>
              <textarea
                id="pf-presentacion-texto"
                rows={4}
                value={documento.textoPresentacion}
                onChange={(e) => update('textoPresentacion', e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="pf-cliente">Cliente</label>
              <input
                id="pf-cliente"
                type="text"
                placeholder={
                  documento.textoPresentacion.includes('{{cliente}}')
                    ? 'Dejar en blanco para estilo machote'
                    : 'Bloqueado: agrega {{cliente}} en el texto'
                }
                disabled={!documento.textoPresentacion.includes('{{cliente}}')}
                style={{
                  background: !documento.textoPresentacion.includes('{{cliente}}')
                    ? '#f3f4f6'
                    : undefined,
                }}
                value={documento.clienteNombre}
                onChange={(e) => update('clienteNombre', e.target.value)}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field-group">
                <label htmlFor="pf-proyecto">Proyecto</label>
                <input
                  id="pf-proyecto"
                  type="text"
                  placeholder={
                    documento.textoPresentacion.includes('{{proyecto}}')
                      ? 'Opcional'
                      : 'Bloqueado: falta {{proyecto}}'
                  }
                  disabled={!documento.textoPresentacion.includes('{{proyecto}}')}
                  style={{
                    background: !documento.textoPresentacion.includes('{{proyecto}}')
                      ? '#f3f4f6'
                      : undefined,
                  }}
                  value={documento.proyectoNombre}
                  onChange={(e) => update('proyectoNombre', e.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="pf-ubicacion">Ubicación</label>
                <input
                  id="pf-ubicacion"
                  type="text"
                  placeholder={
                    documento.textoPresentacion.includes('{{ubicacion}}')
                      ? 'Opcional'
                      : 'Bloqueado: falta {{ubicacion}}'
                  }
                  disabled={!documento.textoPresentacion.includes('{{ubicacion}}')}
                  style={{
                    background: !documento.textoPresentacion.includes('{{ubicacion}}')
                      ? '#f3f4f6'
                      : undefined,
                  }}
                  value={documento.proyectoUbicacion}
                  onChange={(e) => update('proyectoUbicacion', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {documento.mostrarCondiciones && (
          <div className="field-group">
            <label htmlFor="pf-condiciones">Condiciones</label>
            <textarea
              id="pf-condiciones"
              rows={3}
              value={formatConVinetas(documento.condiciones)}
              onChange={(e) => update('condiciones', e.target.value)}
            />
          </div>
        )}

        {documento.mostrarAclaraciones && (
          <div className="field-group">
            <label htmlFor="pf-aclaraciones">Aclaraciones</label>
            <textarea
              id="pf-aclaraciones"
              rows={3}
              value={formatConVinetas(documento.aclaraciones)}
              onChange={(e) => update('aclaraciones', e.target.value)}
            />
          </div>
        )}

        {documento.mostrarIncluye && (
          <div className="field-group">
            <label htmlFor="pf-incluye">Oferta incluye</label>
            <textarea
              id="pf-incluye"
              rows={3}
              value={formatConVinetas(documento.incluye)}
              onChange={(e) => update('incluye', e.target.value)}
            />
          </div>
        )}

        {documento.mostrarNoIncluye && (
          <div className="field-group">
            <label htmlFor="pf-no-incluye">Oferta no incluye</label>
            <textarea
              id="pf-no-incluye"
              rows={3}
              value={formatConVinetas(documento.noIncluye)}
              onChange={(e) => update('noIncluye', e.target.value)}
            />
          </div>
        )}

        {(documento.seccionesExtra ?? []).map((sec) => (
          <div
            key={sec.id}
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: 8,
              background: '#f9fafb',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div className="field-group" style={{ flex: 1 }}>
                <input
                  type="text"
                  placeholder="Título de la sección"
                  value={sec.titulo}
                  onChange={(e) =>
                    update(
                      'seccionesExtra',
                      (documento.seccionesExtra ?? []).map((s) =>
                        s.id === sec.id ? { ...s, titulo: e.target.value } : s
                      )
                    )
                  }
                />
              </div>
              <button
                type="button"
                className="btn"
                style={{
                  padding: '6px 9px',
                  fontSize: 12,
                  background: '#fef2f2',
                  borderColor: '#fca5a5',
                  color: '#dc2626',
                }}
                title="Eliminar sección"
                onClick={() =>
                  update(
                    'seccionesExtra',
                    (documento.seccionesExtra ?? []).filter((s) => s.id !== sec.id)
                  )
                }
              >
                ✕
              </button>
            </div>
            <div className="field-group">
              <textarea
                rows={3}
                placeholder="Escribe cada punto en una línea"
                value={formatConVinetas(sec.contenido)}
                onChange={(e) =>
                  update(
                    'seccionesExtra',
                    (documento.seccionesExtra ?? []).map((s) =>
                      s.id === sec.id ? { ...s, contenido: e.target.value } : s
                    )
                  )
                }
              />
            </div>
          </div>
        ))}

        {documento.mostrarContacto && (
          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="pf-contacto">Contacto de coordinación</label>
              <button
                type="button"
                className="btn"
                title="Configurar contactos"
                style={{ padding: '2px 8px', fontSize: 12 }}
                onClick={() => setConfigContactosAbierto((v) => !v)}
              >
                ⚙ Contactos
              </button>
            </div>
            <select
              id="pf-contacto"
              value={documento.contactoId}
              onChange={(e) => update('contactoId', e.target.value)}
            >
              {contactos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} — {c.correo}
                </option>
              ))}
            </select>

            {configContactosAbierto && (
              <div
                style={{
                  marginTop: 6,
                  padding: 10,
                  border: '1px solid #d1d5db',
                  borderRadius: 8,
                  background: '#f9fafb',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}>
                  Administrar contactos
                </div>
                {contactos.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12,
                      background: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: 6,
                      padding: '5px 8px',
                    }}
                  >
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      <strong>{c.nombre}</strong>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        {c.telefono ? `${c.telefono} • ` : ''}{c.correo}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn"
                      disabled={contactos.length <= 1}
                      style={{ padding: '2px 7px', fontSize: 11.5, color: '#b91c1c' }}
                      onClick={() => eliminarContacto(c.id)}
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input
                    type="text"
                    placeholder="Nombre"
                    value={nuevoContactoNombre}
                    onChange={(e) => setNuevoContactoNombre(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Teléfono (opcional)"
                    value={nuevoContactoTel}
                    onChange={(e) => setNuevoContactoTel(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="email"
                    placeholder="Correo electrónico"
                    value={nuevoContactoCorreo}
                    onChange={(e) => setNuevoContactoCorreo(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!nuevoContactoNombre.trim() || !nuevoContactoCorreo.trim()}
                    onClick={agregarContacto}
                  >
                    Agregar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Columnas base y personalizadas */}
      <div
        style={{
          borderTop: '1px solid #e5e7eb',
          paddingTop: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>
            Columnas de la tabla
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn"
              disabled={documento.columnasExtra.length >= 5}
              title={
                documento.columnasExtra.length >= 5
                  ? 'Máximo 5 columnas extra por hoja'
                  : 'Agregar columna extra'
              }
              onClick={() => {
                if (documento.columnasExtra.length >= 5) return;
                update('columnasExtra', [
                  ...documento.columnasExtra,
                  crearColumnaExtra(documento.columnasExtra.length),
                ]);
              }}
            >
              + Columna ({documento.columnasExtra.length}/5)
            </button>
            {documento.columnasExtra.length > 0 && (
              <button
                type="button"
                className="btn"
                onClick={() => update('columnasExtra', [])}
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {(Object.keys(DEFAULT_COLUMNAS_BASE) as Array<keyof typeof DEFAULT_COLUMNAS_BASE>)
            .filter((key) => (documento.columnasBase?.[key] ?? DEFAULT_COLUMNAS_BASE[key]).visible)
            .map((key) => {
              const col = documento.columnasBase?.[key] ?? DEFAULT_COLUMNAS_BASE[key];
              return (
                <div key={key} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <div className="field-group" style={{ flex: 1 }}>
                    <input
                      type="text"
                      value={col.titulo}
                      onChange={(e) =>
                        update('columnasBase', {
                          ...(documento.columnasBase ?? DEFAULT_COLUMNAS_BASE),
                          [key]: { ...col, titulo: e.target.value },
                        })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="btn"
                    style={{
                      padding: '6px 9px',
                      fontSize: 12,
                      background: '#fef2f2',
                      borderColor: '#fca5a5',
                      color: '#dc2626',
                    }}
                    title="Eliminar columna"
                    onClick={() =>
                      update('columnasBase', {
                        ...(documento.columnasBase ?? DEFAULT_COLUMNAS_BASE),
                        [key]: { ...col, visible: false },
                      })
                    }
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          {(Object.keys(DEFAULT_COLUMNAS_BASE) as Array<keyof typeof DEFAULT_COLUMNAS_BASE>).some(
            (key) => !(documento.columnasBase?.[key] ?? DEFAULT_COLUMNAS_BASE[key]).visible
          ) && (
            <button
              type="button"
              className="btn"
              style={{ alignSelf: 'flex-start', fontSize: 11.5, padding: '4px 8px' }}
              onClick={() => update('columnasBase', DEFAULT_COLUMNAS_BASE)}
            >
              Restaurar columnas base
            </button>
          )}
        </div>

        {documento.columnasExtra.map((col) => (
          <div key={col.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <div className="field-group" style={{ flex: 1 }}>
              <input
                type="text"
                placeholder="Título de columna"
                value={col.titulo}
                onChange={(e) =>
                  update(
                    'columnasExtra',
                    documento.columnasExtra.map((c) =>
                      c.id === col.id ? { ...c, titulo: e.target.value } : c
                    )
                  )
                }
              />
            </div>
            <button
              type="button"
              className="btn"
              style={{
                padding: '6px 9px',
                fontSize: 12,
                background: '#fef2f2',
                borderColor: '#fca5a5',
                color: '#dc2626',
              }}
              onClick={() =>
                update(
                  'columnasExtra',
                  documento.columnasExtra.filter((c) => c.id !== col.id)
                )
              }
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Detalle de la oferta (sin etapas) */}
      <div
        style={{
          borderTop: '1px solid #e5e7eb',
          paddingTop: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>Detalle de la oferta</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn" onClick={onAgregarLinea}>
              + Fila
            </button>
            <button type="button" className="btn" onClick={onLimpiarFilas}>
              Limpiar
            </button>
          </div>
        </div>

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
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#4b5563' }}>
                Ítem #{idx + 1}
              </span>
              <button
                type="button"
                className="btn"
                style={{
                  padding: '2px 7px',
                  fontSize: 11,
                  background: '#fef2f2',
                  borderColor: '#fca5a5',
                  color: '#dc2626',
                }}
                onClick={() => onEliminarLinea(linea.id)}
              >
                ✕
              </button>
            </div>
            <div className="field-group">
              <input
                id={`pf-fila-${idx}-0`}
                type="text"
                placeholder="Descripción del trabajo o material"
                value={linea.descripcion}
                onChange={(e) => onActualizarLinea(linea.id, 'descripcion', e.target.value)}
                onKeyDown={(e) => handleEnterFila(e, idx, 0)}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: 6 }}>
              <div className="field-group">
                <input
                  id={`pf-fila-${idx}-1`}
                  type="text"
                  list="pf-unidades-sugeridas"
                  placeholder="Unidad (ej. m², m³, un)"
                  value={linea.unidad}
                  onChange={(e) => onActualizarLinea(linea.id, 'unidad', e.target.value)}
                  onKeyDown={(e) => handleEnterFila(e, idx, 1)}
                />
                {idx === 0 && (
                  <datalist id="pf-unidades-sugeridas">
                    <option value="m²" />
                    <option value="m³" />
                    <option value="ml" />
                    <option value="un" />
                    <option value="gl" />
                    <option value="kg" />
                    <option value="ton" />
                    <option value="hr" />
                    <option value="día" />
                    <option value="viaje" />
                    <option value="pza" />
                    <option value="lote" />
                    <option value="m" />
                    <option value="lt" />
                    <option value="sac" />
                  </datalist>
                )}
              </div>
              <div className="field-group">
                <input
                  id={`pf-fila-${idx}-2`}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Cant."
                  value={linea.cantidad || ''}
                  onChange={(e) =>
                    onActualizarLinea(linea.id, 'cantidad', parseFloat(e.target.value) || 0)
                  }
                  onKeyDown={(e) => handleEnterFila(e, idx, 2)}
                />
              </div>
              <div className="field-group">
                <input
                  id={`pf-fila-${idx}-3`}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Precio unit."
                  value={linea.precioUnitario || ''}
                  onChange={(e) =>
                    onActualizarLinea(linea.id, 'precioUnitario', parseFloat(e.target.value) || 0)
                  }
                  onKeyDown={(e) => handleEnterFila(e, idx, 3)}
                />
              </div>
            </div>
            {documento.mostrarColumnaIva && (
              <div className="field-group">
                <label style={{ fontSize: 11 }}>
                  IVA ({documento.moneda === 'USD' ? '$' : '₡'})
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="IVA manual"
                  value={linea.ivaManual || ''}
                  onChange={(e) =>
                    onActualizarLinea(linea.id, 'ivaManual', parseFloat(e.target.value) || 0)
                  }
                />
              </div>
            )}
            {documento.columnasExtra.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {documento.columnasExtra.map((col, colIdx) => (
                  <div key={col.id} className="field-group">
                    <label style={{ fontSize: 11 }}>{col.titulo || 'Columna'}</label>
                    <input
                      id={`pf-fila-${idx}-${4 + colIdx}`}
                      type="text"
                      placeholder={col.titulo || 'Valor'}
                      value={linea.valoresExtra?.[col.id] ?? ''}
                      onKeyDown={(e) => handleEnterFila(e, idx, 4 + colIdx)}
                      onChange={(e) => {
                        const nextValores = {
                          ...(linea.valoresExtra ?? {}),
                          [col.id]: e.target.value,
                        };
                        onChangeDocumento({
                          ...documento,
                          lineas: documento.lineas.map((l) =>
                            l.id === linea.id ? { ...l, valoresExtra: nextValores } : l
                          ),
                        });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Totales y exportar */}
      <div
        style={{
          borderTop: '1px solid #e5e7eb',
          paddingTop: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <span>Subtotal</span>
          <strong>{formatearMoneda(totales.subtotal, documento.moneda)}</strong>
        </div>
        {documento.aplicarIva && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>IVA ({documento.ivaPorcentaje}%)</span>
            <strong>{formatearMoneda(totales.ivaMonto, documento.moneda)}</strong>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, marginBottom: 6 }}>
          <span>Total Final</span>
          <span>{formatearMoneda(totales.total, documento.moneda)}</span>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center', padding: '10px 12px' }}
          disabled={exportando}
          onClick={onExportarPdf}
        >
          {exportando ? 'Exportando PDF...' : 'Exportar PDF'}
        </button>
      </div>
    </aside>
  );
}

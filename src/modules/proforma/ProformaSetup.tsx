import type { ProformaDocumento } from './proforma.schema';

interface ProformaSetupProps {
  documento: ProformaDocumento;
  onChangeDocumento: (next: ProformaDocumento) => void;
  onContinuar: () => void;
  onVolverMenu: () => void;
}

const OPCIONES: Array<{
  key: keyof Pick<
    ProformaDocumento,
    | 'mostrarPresentacion'
    | 'mostrarCondiciones'
    | 'mostrarAclaraciones'
    | 'mostrarIncluye'
    | 'mostrarNoIncluye'
    | 'mostrarContacto'
  >;
  titulo: string;
  descripcion: string;
}> = [
  {
    key: 'mostrarPresentacion',
    titulo: 'Presentación',
    descripcion: 'Saludo y párrafo con espacios para cliente, proyecto y ubicación.',
  },
  {
    key: 'mostrarCondiciones',
    titulo: 'Condiciones',
    descripcion: 'Vigencia de la oferta, forma de pago y adelantos.',
  },
  {
    key: 'mostrarAclaraciones',
    titulo: 'Aclaraciones',
    descripcion: 'Moneda, inicio de plazo y notas comerciales.',
  },
  {
    key: 'mostrarIncluye',
    titulo: 'Oferta incluye',
    descripcion: 'Mano de obra, materiales y alcance incluido.',
  },
  {
    key: 'mostrarNoIncluye',
    titulo: 'Oferta no incluye',
    descripcion: 'Permisos, planos o trabajos adicionales excluidos.',
  },
  {
    key: 'mostrarContacto',
    titulo: 'Contacto de coordinación',
    descripcion: 'Bloque inferior con teléfono y correo del encargado.',
  },
];

export function ProformaSetup({
  documento,
  onChangeDocumento,
  onContinuar,
  onVolverMenu,
}: ProformaSetupProps) {
  const toggle = (key: (typeof OPCIONES)[number]['key']) => {
    onChangeDocumento({ ...documento, [key]: !documento[key] });
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(145deg, #f3f4f6 0%, #e5e7eb 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 680,
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e5e7eb',
          boxShadow: '0 14px 36px rgba(0,0,0,0.08)',
          padding: '28px 30px',
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#1f2022' }}>
            ¿Qué secciones deseas incluir?
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#4b5563' }}>
            Selecciona las secciones previas a la tabla. Después podrás activarlas o quitarlas
            cuando quieras dentro del formulario.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 12,
            marginBottom: 24,
          }}
        >
          {OPCIONES.map((op) => {
            const activo = documento[op.key];
            return (
              <label
                key={op.key}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: `1.5px solid ${activo ? '#f59e1d' : '#e5e7eb'}`,
                  background: activo ? '#fffbeb' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 140ms ease',
                }}
              >
                <input
                  type="checkbox"
                  checked={activo}
                  onChange={() => toggle(op.key)}
                  style={{ marginTop: 3 }}
                />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
                    {op.titulo}
                  </div>
                  <div style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.35, marginTop: 2 }}>
                    {op.descripcion}
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="btn" onClick={onVolverMenu}>
            ← Volver al menú
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '9px 20px', fontSize: 13.5 }}
            onClick={onContinuar}
          >
            Continuar al formulario →
          </button>
        </div>
      </div>
    </main>
  );
}

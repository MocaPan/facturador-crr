export type ModuloActivo = 'HOME' | 'BOTADERO' | 'PROFORMA';

interface HomeSelectorProps {
  onSeleccionar: (modulo: ModuloActivo) => void;
}

export function HomeSelector({ onSeleccionar }: HomeSelectorProps) {
  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(145deg, #f3f4f6 0%, #e5e7eb 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        fontFamily: "'Segoe UI', Arial, sans-serif",
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <img
          src="./LOGO.png"
          alt="CRR Constructora"
          style={{ width: 150, height: 'auto', marginBottom: 14 }}
        />
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: '#1c1c1c' }}>
          CRR Facturador
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 14.5, color: '#4b5563' }}>
          Seleccione el módulo con el que desea trabajar
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 20,
          width: '100%',
          maxWidth: 920,
        }}
      >
        <button
          type="button"
          onClick={() => onSeleccionar('BOTADERO')}
          style={{
            textAlign: 'left',
            background: '#ffffff',
            border: '1px solid #e5e7eb',
            borderTop: '4px solid #f28c00',
            borderRadius: 12,
            padding: '24px 22px',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
            transition: 'transform 160ms ease, box-shadow 160ms ease',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: '#f28c00', marginBottom: 6 }}>
            FASE 1 • ACTIVO
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#1c1c1c', marginBottom: 8 }}>
            Reporte del Botadero
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: '#4b5563', lineHeight: 1.45 }}>
            Recibidor de tierra con consecutivo editable, boletas, detalle en colones, IVA 13% y
            exportación directa a PDF.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSeleccionar('PROFORMA')}
          style={{
            textAlign: 'left',
            background: '#ffffff',
            border: '1px solid #e5e7eb',
            borderTop: '4px solid #1c1c1c',
            borderRadius: 12,
            padding: '24px 22px',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
            transition: 'transform 160ms ease, box-shadow 160ms ease',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: '#1c1c1c', marginBottom: 6 }}>
            FASE 2 • NUEVO
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#1c1c1c', marginBottom: 8 }}>
            Propuesta / Oferta
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: '#4b5563', lineHeight: 1.45 }}>
            Proforma ejecutiva estilo machote con secciones opcionales (condiciones, aclaraciones,
            incluye / no incluye) y tabla con etapas.
          </p>
        </button>

        <div
          style={{
            textAlign: 'left',
            background: '#f9fafb',
            border: '1px dashed #d1d5db',
            borderRadius: 12,
            padding: '24px 22px',
            opacity: 0.72,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: '#6b7280', marginBottom: 6 }}>
            FASE 3 • PRÓXIMAMENTE
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#374151', marginBottom: 8 }}>
            Propuestas por Obra
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: '#6b7280', lineHeight: 1.45 }}>
            Constructor multipágina por bloques reordenables, alcances, cronogramas y anexos
            fotográficos.
          </p>
        </div>
      </div>
    </main>
  );
}

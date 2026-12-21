import './HomeSelector.css';

export type ModuloActivo = 'HOME' | 'BOTADERO' | 'PROFORMA';

interface HomeSelectorProps {
  onSeleccionar: (modulo: ModuloActivo) => void;
}

export function HomeSelector({ onSeleccionar }: HomeSelectorProps) {
  return (
    <main
      className="home-screen"
      style={{ backgroundImage: "url('./excavator-bg.jpg')" }}
    >
      <div className="home-overlay" aria-hidden="true" />

      <div className="home-content">
        <header className="home-header">
          <img src="./LOGO.png" alt="CRR Constructora" className="home-logo" />
          <h1 className="home-title">CRR Facturador</h1>
          <p className="home-subtitle">Seleccione el módulo con el que desea trabajar</p>
        </header>

        <div className="home-grid">
          <button
            type="button"
            className="home-card"
            onClick={() => onSeleccionar('BOTADERO')}
          >
            <div className="home-card-icon" aria-hidden="true">
              🚜
            </div>
            <h2 className="home-card-title">Reporte del Botadero</h2>
            <p className="home-card-desc">
              Recibidor de tierra con consecutivo automático, boletas, detalle en colones, IVA 13%,
              conversión opcional a dólares y exportación directa a PDF.
            </p>
            <span className="home-card-cta">
              Abrir módulo <span className="home-card-arrow">→</span>
            </span>
          </button>

          <button
            type="button"
            className="home-card"
            onClick={() => onSeleccionar('PROFORMA')}
          >
            <div className="home-card-icon" aria-hidden="true">
              📄
            </div>
            <h2 className="home-card-title">Propuesta / Oferta</h2>
            <p className="home-card-desc">
              Proforma ejecutiva con secciones opcionales, columnas personalizables, IVA manual por
              fila, ambas monedas y paginación automática en PDF.
            </p>
            <span className="home-card-cta">
              Abrir módulo <span className="home-card-arrow">→</span>
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}

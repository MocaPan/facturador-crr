import empresaConfig from '../../../config/empresa.json';
import contactosConfig from '../../../config/contactos.json';
import { calcularTotalLinea } from '../../core/domain/calculos';
import type { ResultadoTotales } from '../../core/types/documento';
import {
  DEFAULT_COLUMNAS_BASE,
  FILAS_POR_PAGINA_PROFORMA,
  type ProformaDocumento,
  type ProformaLinea,
} from './proforma.schema';
import './proforma.print.css';

interface ProformaPreviewProps {
  documento: ProformaDocumento;
  totales: ResultadoTotales;
}

function splitBullets(texto: string): string[] {
  return texto
    .split('\n')
    .map((line) => line.replace(/^\s*[•\-*]\s*/, '').trim())
    .filter(Boolean);
}

function formatMonto(valor: number): string {
  if (!valor) return '';
  return new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

function chunkLineas(lineas: ProformaLinea[], size: number): ProformaLinea[][] {
  if (lineas.length === 0) return [[]];
  const pages: ProformaLinea[][] = [];
  for (let i = 0; i < lineas.length; i += size) {
    pages.push(lineas.slice(i, i + size));
  }
  return pages;
}

export function ProformaPreview({ documento, totales }: ProformaPreviewProps) {
  const simbolo = documento.moneda === 'USD' ? '$' : '₡';
  const simboloAlt = documento.moneda === 'USD' ? '₡' : '$';
  const convertirMonto = (monto: number): number => {
    const tc = documento.tipoCambio > 0 ? documento.tipoCambio : 515;
    return documento.moneda === 'USD' ? monto * tc : monto / tc;
  };

  const cols = documento.columnasBase ?? DEFAULT_COLUMNAS_BASE;
  const condicionesItems = splitBullets(documento.condiciones);
  const aclaracionesItems = splitBullets(documento.aclaraciones);
  const incluyeItems = splitBullets(documento.incluye);
  const noIncluyeItems = splitBullets(documento.noIncluye);
  const mostrarGridIncluye = documento.mostrarIncluye || documento.mostrarNoIncluye;
  const soloUnoIncluye = documento.mostrarIncluye !== documento.mostrarNoIncluye;

  const mostrarColIva = documento.mostrarColumnaIva;
  const mostrarIvaEnTotales = documento.aplicarIva;

  const contacto =
    contactosConfig.contactos.find((c) => c.id === documento.contactoId) ??
    contactosConfig.contactos[0];

  const estimarLineas = (items: string[], charsPorLinea: number): number =>
    items.reduce((acc, item) => acc + Math.max(1, Math.ceil(item.length / charsPorLinea)), 0);

  const MAX_LINEAS_PAGINA_SOLO_TEXTO = 42;
  const filasEnPrimeraPagina = Math.min(documento.lineas.length, FILAS_POR_PAGINA_PROFORMA);
  const lineasReservadasTabla = 5.5 + filasEnPrimeraPagina * 1.35;
  const MAX_LINEAS_CON_TABLA = Math.max(20, Math.floor(42 - lineasReservadasTabla));

  type BloqueSuperior = { id: string; lineas: number; node: React.ReactNode };
  const bloquesSuperiores: BloqueSuperior[] = [];

  if (documento.mostrarPresentacion) {
    bloquesSuperiores.push({
      id: 'presentacion',
      lineas: 4,
      node: (
        <section className="pf-presentacion">
          {documento.saludo.trim() && <p>{documento.saludo}</p>}
          <p>
            Nuestra empresa tiene el agrado de presentar al cliente{' '}
            <span className="pf-blank pf-blank-wide">{documento.clienteNombre}</span> la siguiente
            propuesta formal para la ejecución del proyecto de construcción{' '}
            <span className="pf-blank pf-blank-wide">{documento.proyectoNombre}</span>, ubicado en{' '}
            <span className="pf-blank">{documento.proyectoUbicacion}</span>, con su respectivo
            alcance, condiciones comerciales y desglose económico:
          </p>
        </section>
      ),
    });
  }

  if (documento.mostrarCondiciones) {
    for (let i = 0; i < condicionesItems.length; i += MAX_LINEAS_PAGINA_SOLO_TEXTO - 4) {
      const chunk = condicionesItems.slice(i, i + MAX_LINEAS_PAGINA_SOLO_TEXTO - 4);
      bloquesSuperiores.push({
        id: `condiciones-${i}`,
        lineas: 2 + estimarLineas(chunk, 95),
        node: (
          <section className="pf-section">
            <h2 className="pf-section-title">
              {i === 0 ? 'CONDICIONES' : 'CONDICIONES (CONT.)'}
            </h2>
            <ul className="pf-list">
              {chunk.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        ),
      });
    }
  }

  if (documento.mostrarAclaraciones) {
    for (let i = 0; i < aclaracionesItems.length; i += MAX_LINEAS_PAGINA_SOLO_TEXTO - 4) {
      const chunk = aclaracionesItems.slice(i, i + MAX_LINEAS_PAGINA_SOLO_TEXTO - 4);
      bloquesSuperiores.push({
        id: `aclaraciones-${i}`,
        lineas: 2 + estimarLineas(chunk, 95),
        node: (
          <section className="pf-section">
            <h2 className="pf-section-title">
              {i === 0 ? 'ACLARACIONES' : 'ACLARACIONES (CONT.)'}
            </h2>
            <ul className="pf-list">
              {chunk.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        ),
      });
    }
  }

  if (mostrarGridIncluye) {
    const maxLen = Math.max(incluyeItems.length, noIncluyeItems.length);
    const paso = MAX_LINEAS_PAGINA_SOLO_TEXTO - 4;
    for (let i = 0; i < Math.max(1, maxLen); i += paso) {
      const incChunk = incluyeItems.slice(i, i + paso);
      const noIncChunk = noIncluyeItems.slice(i, i + paso);
      bloquesSuperiores.push({
        id: `incluye-${i}`,
        lineas:
          2 +
          Math.max(
            documento.mostrarIncluye ? estimarLineas(incChunk, soloUnoIncluye ? 95 : 46) : 0,
            documento.mostrarNoIncluye ? estimarLineas(noIncChunk, soloUnoIncluye ? 95 : 46) : 0
          ),
        node: (
          <div className={`pf-two-col ${soloUnoIncluye ? 'single' : ''}`}>
            {documento.mostrarIncluye && (
              <section className="pf-section">
                <h2 className="pf-section-title">
                  {i === 0 ? 'OFERTA INCLUYE' : 'OFERTA INCLUYE (CONT.)'}
                </h2>
                <ul className="pf-list">
                  {incChunk.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
            {documento.mostrarNoIncluye && (
              <section className="pf-section">
                <h2 className="pf-section-title">
                  {i === 0 ? 'OFERTA NO INCLUYE' : 'OFERTA NO INCLUYE (CONT.)'}
                </h2>
                <ul className="pf-list">
                  {noIncChunk.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ),
      });
    }
  }

  for (const sec of documento.seccionesExtra ?? []) {
    const items = splitBullets(sec.contenido);
    const paso = MAX_LINEAS_PAGINA_SOLO_TEXTO - 4;
    for (let i = 0; i < Math.max(1, items.length); i += paso) {
      const chunk = items.slice(i, i + paso);
      bloquesSuperiores.push({
        id: `${sec.id}-${i}`,
        lineas: 2 + estimarLineas(chunk, 95),
        node: (
          <section className="pf-section">
            <h2 className="pf-section-title">
              {i === 0 ? sec.titulo || 'SECCIÓN' : `${sec.titulo || 'SECCIÓN'} (CONT.)`}
            </h2>
            {chunk.length > 0 && (
              <ul className="pf-list">
                {chunk.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ),
      });
    }
  }

  // Agrupar bloques superiores en páginas sin desbordar la hoja Carta
  const paginasTexto: BloqueSuperior[][] = [];
  let paginaActual: BloqueSuperior[] = [];
  let lineasActuales = 0;

  for (const bloque of bloquesSuperiores) {
    if (paginaActual.length > 0 && lineasActuales + bloque.lineas > MAX_LINEAS_PAGINA_SOLO_TEXTO) {
      paginasTexto.push(paginaActual);
      paginaActual = [bloque];
      lineasActuales = bloque.lineas;
    } else {
      paginaActual.push(bloque);
      lineasActuales += bloque.lineas;
    }
  }
  if (paginaActual.length > 0) paginasTexto.push(paginaActual);

  const paginasTabla = chunkLineas(documento.lineas, FILAS_POR_PAGINA_PROFORMA);
  const ultimaPaginaTextoCabeConTabla =
    paginasTexto.length === 1 && lineasActuales <= MAX_LINEAS_CON_TABLA;
  const paginasSoloTexto = ultimaPaginaTextoCabeConTabla ? [] : paginasTexto;
  const totalPaginas = paginasSoloTexto.length + paginasTabla.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
      {paginasSoloTexto.map((bloques, idx) => (
        <article
          key={`texto-${idx}`}
          className="pf-paper"
          aria-label={`Vista previa Propuesta / Oferta página ${idx + 1}`}
        >
          <header className="pf-header">
            <img
              src={empresaConfig.logoPath || './LOGO.png'}
              alt="CRR Constructora"
              className="pf-logo"
            />
            <div className="pf-header-right">
              <h1 className="pf-title">PROPUESTA / OFERTA</h1>
              <div className="pf-company">{empresaConfig.nombre.toUpperCase()}</div>
              <div className="pf-cedula">
                Cédula Jurídica:{' '}
                {(empresaConfig as { cedulaJuridica?: string }).cedulaJuridica ?? '3-102-73444011'}
              </div>
              <div className="pf-meta">
                <div className="pf-meta-row">
                  <span className="pf-meta-label">Oferta N°:</span>
                  <span className="pf-meta-line">{documento.consecutivo || 'PF-'}</span>
                </div>
                <div className="pf-meta-row">
                  <span className="pf-meta-label">Fecha:</span>
                  <span className="pf-meta-line">{documento.fecha}</span>
                </div>
              </div>
            </div>
          </header>
          <div className="pf-body">
            {bloques.map((b) => (
              <div key={b.id}>{b.node}</div>
            ))}
          </div>
          <footer className="pf-footer">
            Alajuela, San Antonio, Ciruelas • Calle Marginal Sur • {empresaConfig.correo} • Página{' '}
            {idx + 1} de {totalPaginas}
          </footer>
        </article>
      ))}
      {paginasTabla.map((lineasPagina, pageIdx) => {
        const numPagina = paginasSoloTexto.length + pageIdx + 1;
        const esPrimera = ultimaPaginaTextoCabeConTabla && pageIdx === 0;
        const esUltima = pageIdx === paginasTabla.length - 1;
        return (
          <article
            key={`tabla-${pageIdx}`}
            className="pf-paper"
            aria-label={`Vista previa Propuesta / Oferta página ${numPagina}`}
          >
            <header className="pf-header">
              <img
                src={empresaConfig.logoPath || './LOGO.png'}
                alt="CRR Constructora"
                className="pf-logo"
              />
              <div className="pf-header-right">
                <h1 className="pf-title">PROPUESTA / OFERTA</h1>
                <div className="pf-company">{empresaConfig.nombre.toUpperCase()}</div>
                <div className="pf-cedula">
                  Cédula Jurídica:{' '}
                  {(empresaConfig as { cedulaJuridica?: string }).cedulaJuridica ??
                    '3-102-73444011'}
                </div>
                <div className="pf-meta">
                  <div className="pf-meta-row">
                    <span className="pf-meta-label">Oferta N°:</span>
                    <span className="pf-meta-line">{documento.consecutivo || 'PF-'}</span>
                  </div>
                  <div className="pf-meta-row">
                    <span className="pf-meta-label">Fecha:</span>
                    <span className="pf-meta-line">{documento.fecha}</span>
                  </div>
                </div>
              </div>
            </header>

            <div className="pf-body">
              {esPrimera && (
                <>
                  {documento.mostrarPresentacion && (
                    <section className="pf-presentacion">
                      {documento.saludo.trim() && <p>{documento.saludo}</p>}
                      <p>
                        Nuestra empresa tiene el agrado de presentar al cliente{' '}
                        <span className="pf-blank pf-blank-wide">{documento.clienteNombre}</span> la
                        siguiente propuesta formal para la ejecución del proyecto de construcción{' '}
                        <span className="pf-blank pf-blank-wide">{documento.proyectoNombre}</span>,
                        ubicado en <span className="pf-blank">{documento.proyectoUbicacion}</span>,
                        con su respectivo alcance, condiciones comerciales y desglose económico:
                      </p>
                    </section>
                  )}

                  {documento.mostrarCondiciones && (
                    <section className="pf-section">
                      <h2 className="pf-section-title">CONDICIONES</h2>
                      <ul className="pf-list">
                        {condicionesItems.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {documento.mostrarAclaraciones && (
                    <section className="pf-section">
                      <h2 className="pf-section-title">ACLARACIONES</h2>
                      <ul className="pf-list">
                        {aclaracionesItems.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {mostrarGridIncluye && (
                    <div className={`pf-two-col ${soloUnoIncluye ? 'single' : ''}`}>
                      {documento.mostrarIncluye && (
                        <section className="pf-section">
                          <h2 className="pf-section-title">OFERTA INCLUYE</h2>
                          <ul className="pf-list">
                            {incluyeItems.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </section>
                      )}

                      {documento.mostrarNoIncluye && (
                        <section className="pf-section">
                          <h2 className="pf-section-title">OFERTA NO INCLUYE</h2>
                          <ul className="pf-list">
                            {noIncluyeItems.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </section>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="pf-table-wrap">
                <img
                  src={empresaConfig.logoPath || './LOGO.png'}
                  alt=""
                  aria-hidden="true"
                  className="pf-watermark"
                />
                <table className="pf-table">
                  <thead>
                    <tr>
                      {cols.descripcion.visible && <th>{cols.descripcion.titulo || 'DESCRIPCIÓN'}</th>}
                      {cols.unidad.visible && (
                        <th className="center">{cols.unidad.titulo || 'UNIDAD'}</th>
                      )}
                      {cols.cantidad.visible && (
                        <th className="center">{cols.cantidad.titulo || 'CANT.'}</th>
                      )}
                      {documento.columnasExtra.map((col) => (
                        <th key={col.id} className="center">
                          {col.titulo || 'EXTRA'}
                        </th>
                      ))}
                      {cols.precioUnitario.visible && (
                        <th className="num">
                          {cols.precioUnitario.titulo || 'P. UNITARIO'} ({simbolo})
                        </th>
                      )}
                      {mostrarColIva && (
                        <th className="num">IVA ({simbolo})</th>
                      )}
                      {cols.costoTotal.visible && (
                        <th className="num">
                          {cols.costoTotal.titulo || 'COSTO TOTAL'} ({simbolo})
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {lineasPagina.map((linea) => {
                      const subtotalLinea = calcularTotalLinea(linea.cantidad, linea.precioUnitario);
                      const ivaLinea = mostrarColIva
                        ? subtotalLinea * (documento.ivaPorcentaje / 100)
                        : 0;
                      const totalLinea = subtotalLinea + ivaLinea;
                      return (
                        <tr key={linea.id}>
                          {cols.descripcion.visible && <td>{linea.descripcion}</td>}
                          {cols.unidad.visible && <td className="center">{linea.unidad}</td>}
                          {cols.cantidad.visible && (
                            <td className="center">{linea.cantidad > 0 ? linea.cantidad : ''}</td>
                          )}
                          {documento.columnasExtra.map((col) => (
                            <td key={col.id} className="center">
                              {linea.valoresExtra?.[col.id] ?? ''}
                            </td>
                          ))}
                          {cols.precioUnitario.visible && (
                            <td className="num">
                              {linea.precioUnitario > 0 ? formatMonto(linea.precioUnitario) : ''}
                            </td>
                          )}
                          {mostrarColIva && (
                            <td className="num">{ivaLinea > 0 ? formatMonto(ivaLinea) : ''}</td>
                          )}
                          {cols.costoTotal.visible && (
                            <td className="num">{totalLinea > 0 ? formatMonto(totalLinea) : ''}</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {esUltima && (
                <div className="pf-bottom">
                  <div className="pf-contact">
                    {documento.mostrarContacto && contacto && (
                      <>
                        <strong>Para consultas y coordinación:</strong>
                        <span>
                          {contacto.nombre}
                          {contacto.telefono ? ` • Tel: ${contacto.telefono}` : ''}
                          {contacto.correo ? ` • ${contacto.correo}` : ''}
                        </span>
                      </>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 0, alignItems: 'stretch' }}>
                    {documento.mostrarAmbasMonedas && (
                      <div
                        className="pf-totals"
                        style={{
                          minWidth: 215,
                          borderRight: '1px solid rgba(255,255,255,0.25)',
                        }}
                      >
                        <div className="pf-total-row">
                          <span>SUBTOTAL:</span>
                          <span className="pf-total-val">
                            <span>{simboloAlt}</span>
                            <span>{formatMonto(convertirMonto(totales.subtotal))}</span>
                          </span>
                        </div>
                        {mostrarIvaEnTotales && (
                          <div className="pf-total-row">
                            <span>IVA ({documento.ivaPorcentaje}%):</span>
                            <span className="pf-total-val">
                              <span>{simboloAlt}</span>
                              <span>{formatMonto(convertirMonto(totales.ivaMonto))}</span>
                            </span>
                          </div>
                        )}
                        <div className="pf-total-row pf-total-final">
                          <span>TOTAL FINAL:</span>
                          <span className="pf-total-val">
                            <span>{simboloAlt}</span>
                            <span>{formatMonto(convertirMonto(totales.total))}</span>
                          </span>
                        </div>
                      </div>
                    )}

                    <div
                      className="pf-totals"
                      style={
                        documento.mostrarAmbasMonedas ? { borderLeft: 'none', minWidth: 215 } : undefined
                      }
                    >
                      <div className="pf-total-row">
                        <span>SUBTOTAL:</span>
                        <span className="pf-total-val">
                          <span>{simbolo}</span>
                          <span>{formatMonto(totales.subtotal)}</span>
                        </span>
                      </div>
                      {mostrarIvaEnTotales && (
                        <div className="pf-total-row">
                          <span>IVA ({documento.ivaPorcentaje}%):</span>
                          <span className="pf-total-val">
                            <span>{simbolo}</span>
                            <span>{formatMonto(totales.ivaMonto)}</span>
                          </span>
                        </div>
                      )}
                      <div className="pf-total-row pf-total-final">
                        <span>TOTAL FINAL:</span>
                        <span className="pf-total-val">
                          <span>{simbolo}</span>
                          <span>{formatMonto(totales.total)}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <footer className="pf-footer">
              Alajuela, San Antonio, Ciruelas • Calle Marginal Sur • {empresaConfig.correo} • Página{' '}
              {numPagina} de {totalPaginas}
            </footer>
          </article>
        );
      })}
    </div>
  );
}

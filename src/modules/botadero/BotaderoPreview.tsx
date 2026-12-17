import React from 'react';
import empresaConfig from '../../../config/empresa.json';
import { calcularTotalLinea } from '../../core/domain/calculos';
import type { ResultadoTotales } from '../../core/types/documento';
import { descomponerFechaISO, formatearMoneda } from '../../core/utils/formatters';
import {
  FILAS_POR_PAGINA_BOTADERO,
  type BotaderoDocumento,
  type BotaderoLinea,
} from './botadero.schema';
import './botadero.print.css';

interface BotaderoPreviewProps {
  documento: BotaderoDocumento;
  totales: ResultadoTotales;
}

function dividirEnPaginas(lineas: BotaderoLinea[]): BotaderoLinea[][] {
  if (lineas.length === 0) return [[]];
  const paginas: BotaderoLinea[][] = [];
  for (let i = 0; i < lineas.length; i += FILAS_POR_PAGINA_BOTADERO) {
    paginas.push(lineas.slice(i, i + FILAS_POR_PAGINA_BOTADERO));
  }
  return paginas;
}

export const BotaderoPreview: React.FC<BotaderoPreviewProps> = React.memo(({ documento, totales }) => {
  const { dia, mes, anioCorto } = descomponerFechaISO(documento.fechaReporte);
  const paginas = dividirEnPaginas(documento.lineas);
  const totalPaginas = paginas.length;

  return (
    <>
      {paginas.map((lineasPagina, pageIdx) => {
        const esUltimaPagina = pageIdx === totalPaginas - 1;

        return (
          <div className="sheet-letter" key={`page-${pageIdx}`}>
            <div>
              <header className="sheet-header">
                <img src="./LOGO.png" alt="CRR Constructora" className="sheet-logo" />

                <div className="sheet-title-block">
                  <h1 className="sheet-main-title">REPORTE RECIBIDOR DE TIERRA</h1>
                  <p className="sheet-company-subtitle">{empresaConfig.nombre.toUpperCase()}</p>

                  <div className="report-number-box">
                    REPORTE N°: {documento.consecutivo || '00001'}
                  </div>

                  <div className="report-date-row">
                    <span>
                      FECHA REPORTE: {dia || '--'} / {mes || '--'} /{' '}
                      {anioCorto ? `20${anioCorto}` : '----'}
                    </span>
                    {totalPaginas > 1 && (
                      <span style={{ marginLeft: 8, fontSize: '8pt', color: '#4b5563' }}>
                        (Pág. {pageIdx + 1}/{totalPaginas})
                      </span>
                    )}
                  </div>
                </div>
              </header>

              <div className="client-band">
                <span>CLIENTE / A NOMBRE DE:</span>
                <span className="client-value">{documento.clienteNombre}</span>
              </div>
            </div>

            <div className="table-wrapper">
              <div className="watermark-overlay" aria-hidden="true">
                <img src="./LOGO.png" alt="" />
              </div>

              <table className="botadero-table">
                <thead>
                  <tr>
                    <th className="col-fechas">FECHAS</th>
                    <th className="col-descripcion">DESCRIPCIÓN</th>
                    <th className="col-cantidad">CANTIDAD</th>
                    <th className="col-boleta">N° BOLETA</th>
                    <th className="col-precio">PRECIO UNITARIO (₡)</th>
                    <th className="col-total">TOTAL (₡)</th>
                  </tr>
                </thead>
                <tbody>
                  {lineasPagina.map((linea) => {
                    const tieneDatos =
                      linea.fechas ||
                      linea.descripcion ||
                      linea.cantidad > 0 ||
                      linea.numeroBoleta ||
                      linea.precioUnitario > 0;
                    const totalLinea = calcularTotalLinea(linea.cantidad, linea.precioUnitario);

                    return (
                      <tr key={linea.id}>
                        <td className="col-fechas">{linea.fechas}</td>
                        <td className="col-descripcion">{linea.descripcion}</td>
                        <td className="col-cantidad">
                          {tieneDatos && linea.cantidad > 0 ? linea.cantidad : ''}
                        </td>
                        <td className="col-boleta">{linea.numeroBoleta}</td>
                        <td className="col-precio">
                          {tieneDatos && linea.precioUnitario > 0
                            ? formatearMoneda(linea.precioUnitario, totales.moneda)
                            : ''}
                        </td>
                        <td className="col-total">
                          {tieneDatos && totalLinea > 0
                            ? formatearMoneda(totalLinea, totales.moneda)
                            : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div>
              {esUltimaPagina && (
                <div className="bottom-section">
                  <div className="observaciones-box">
                    <div className="observaciones-title">OBSERVACIONES:</div>
                    <div className="observaciones-lines">{documento.observaciones}</div>
                  </div>

                  <div className="totales-box">
                    {documento.convertirDolares && documento.tipoCambio > 0 && (
                      <div
                        className="total-row"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr auto auto',
                          gap: 10,
                          background: '#1f2022',
                          color: '#ffffff',
                          fontSize: '7.8pt',
                          padding: '3px 10px',
                        }}
                      >
                        <span />
                        <span style={{ textAlign: 'right', minWidth: 74 }}>COLONES</span>
                        <span
                          style={{
                            borderLeft: '1px solid #3f4246',
                            paddingLeft: 10,
                            minWidth: 74,
                            textAlign: 'right',
                          }}
                        >
                          DÓLARES
                        </span>
                      </div>
                    )}
                    <div
                      className="total-row subtotal"
                      style={
                        documento.convertirDolares && documento.tipoCambio > 0
                          ? { display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10 }
                          : undefined
                      }
                    >
                      <span>SUBTOTAL:</span>
                      <span>{formatearMoneda(totales.subtotal, totales.moneda)}</span>
                      {documento.convertirDolares && documento.tipoCambio > 0 && (
                        <span
                          style={{
                            borderLeft: '1px solid #b5bac0',
                            paddingLeft: 10,
                            minWidth: 74,
                            textAlign: 'right',
                            color: '#374151',
                          }}
                        >
                          {formatearMoneda(totales.subtotal / documento.tipoCambio, 'USD')}
                        </span>
                      )}
                    </div>
                    <div
                      className="total-row iva"
                      style={
                        documento.convertirDolares && documento.tipoCambio > 0
                          ? { display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10 }
                          : undefined
                      }
                    >
                      <span>IVA ({totales.ivaPorcentaje}%):</span>
                      <span>{formatearMoneda(totales.ivaMonto, totales.moneda)}</span>
                      {documento.convertirDolares && documento.tipoCambio > 0 && (
                        <span
                          style={{
                            borderLeft: '1px solid #b5bac0',
                            paddingLeft: 10,
                            minWidth: 74,
                            textAlign: 'right',
                            color: '#374151',
                          }}
                        >
                          {formatearMoneda(totales.ivaMonto / documento.tipoCambio, 'USD')}
                        </span>
                      )}
                    </div>
                    <div
                      className="total-row final"
                      style={
                        documento.convertirDolares && documento.tipoCambio > 0
                          ? { display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10 }
                          : undefined
                      }
                    >
                      <span>TOTAL FINAL:</span>
                      <span>{formatearMoneda(totales.total, totales.moneda)}</span>
                      {documento.convertirDolares && documento.tipoCambio > 0 && (
                        <span
                          style={{
                            borderLeft: '1px solid #b45309',
                            paddingLeft: 10,
                            minWidth: 74,
                            textAlign: 'right',
                          }}
                        >
                          {formatearMoneda(totales.total / documento.tipoCambio, 'USD')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <footer className="sheet-footer">
                <div className="footer-orange-bar">GRACIAS POR SU CONFIANZA</div>
                <div className="footer-contact">
                  {empresaConfig.direccion} &bull; {empresaConfig.correo}
                </div>
              </footer>
            </div>
          </div>
        );
      })}
    </>
  );
});

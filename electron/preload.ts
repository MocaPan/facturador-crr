import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  getProximoConsecutivo: (tipo: string) => Promise<string>;
  getConfig: (clave: string) => Promise<string | null>;
  setConfig: (clave: string, valor: string) => Promise<void>;
  seleccionarCarpeta: () => Promise<string | null>;
  emitirYExportarPdf: (payload: {
    tipo: 'BOTADERO' | 'PROFORMA' | 'PROPUESTA';
    consecutivoManual: string | null;
    fechaReporte: string;
    clienteNombre: string;
    subtotal: number;
    ivaPorcentaje: number;
    ivaMonto: number;
    total: number;
    datosJson: string;
    nombreArchivoSugerido: string;
    elegirUbicacionPuntual?: boolean;
  }) => Promise<{ ok: boolean; consecutivo?: string; rutaPdf?: string; error?: string }>;
  listarDocumentos: (tipo?: string) => Promise<unknown[]>;
  anularDocumento: (id: number) => Promise<void>;
  cambiarEstadoPago: (id: number, estado: 'PAGO' | 'NO PAGO') => Promise<void>;
  eliminarDocumento: (id: number) => Promise<void>;
  reiniciarHistorial: (tipo: string) => Promise<void>;
}

const api: ElectronAPI = {
  getProximoConsecutivo: (tipo) => ipcRenderer.invoke('db:get-proximo-consecutivo', tipo),
  getConfig: (clave) => ipcRenderer.invoke('db:get-config', clave),
  setConfig: (clave, valor) => ipcRenderer.invoke('db:set-config', clave, valor),
  seleccionarCarpeta: () => ipcRenderer.invoke('dialog:seleccionar-carpeta'),
  emitirYExportarPdf: (payload) => ipcRenderer.invoke('pdf:emitir-y-exportar', payload),
  listarDocumentos: (tipo) => ipcRenderer.invoke('db:listar-documentos', tipo),
  anularDocumento: (id) => ipcRenderer.invoke('db:anular-documento', id),
  cambiarEstadoPago: (id, estado) => ipcRenderer.invoke('db:cambiar-estado-pago', id, estado),
  eliminarDocumento: (id) => ipcRenderer.invoke('db:eliminar-documento', id),
  reiniciarHistorial: (tipo) => ipcRenderer.invoke('db:reiniciar-historial', tipo),
};

contextBridge.exposeInMainWorld('electronAPI', api);

import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import fs from 'node:fs';
import path from 'node:path';
import { FacturadorDB } from './db';

let mainWindow: BrowserWindow | null = null;
let db: FacturadorDB | null = null;

async function getDbInstance(): Promise<FacturadorDB> {
  if (db) return db;
  const userDataDir = app.getPath('userData');
  const dbPath = path.join(userDataDir, 'facturador.db');
  const schemaPath = app.isPackaged
    ? path.join(process.resourcesPath, 'database', 'schema.sql')
    : path.join(app.getAppPath(), 'database', 'schema.sql');
  db = await FacturadorDB.create(dbPath, schemaPath);
  return db;
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 920,
    minWidth: 1100,
    minHeight: 750,
    title: 'CRR Facturador — Constructora Rojas y Rojas',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'));
  }
}

app.whenReady().then(async () => {
  const database = await getDbInstance();
  createWindow();

  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('update-downloaded', () => {
      autoUpdater.quitAndInstall(false, true);
    });
    autoUpdater.checkForUpdatesAndNotify();
  }

  ipcMain.handle('db:get-proximo-consecutivo', (_evt, tipo: string) => {
    return database.getProximoConsecutivo(tipo);
  });

  ipcMain.handle('db:get-config', (_evt, clave: string) => {
    return database.getConfig(clave);
  });

  ipcMain.handle('db:set-config', (_evt, clave: string, valor: string) => {
    database.setConfig(clave, valor);
  });

  ipcMain.handle('dialog:seleccionar-carpeta', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Seleccionar carpeta para guardar PDFs',
      properties: ['openDirectory', 'createDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const carpeta = res.filePaths[0];
    database.setConfig('ruta_salida_pdf', carpeta);
    return carpeta;
  });

  ipcMain.handle('db:listar-documentos', (_evt, tipo?: string) => {
    return database.listarDocumentos(tipo);
  });

  ipcMain.handle('db:anular-documento', (_evt, id: number) => {
    database.anularDocumento(id);
  });

  ipcMain.handle('pdf:emitir-y-exportar', async (_evt, payload) => {
    if (!mainWindow) return { ok: false, error: 'Ventana no disponible' };

    try {
      let rutaDestino = '';

      if (payload.elegirUbicacionPuntual) {
        const saveRes = await dialog.showSaveDialog(mainWindow, {
          title: 'Guardar Reporte PDF como…',
          defaultPath: payload.nombreArchivoSugerido,
          filters: [{ name: 'Documentos PDF', extensions: ['pdf'] }],
        });
        if (saveRes.canceled || !saveRes.filePath) {
          return { ok: false, error: 'Exportación cancelada por el usuario' };
        }
        rutaDestino = saveRes.filePath;
      } else {
        let carpetaBase = database.getConfig('ruta_salida_pdf');
        if (!carpetaBase || !fs.existsSync(carpetaBase)) {
          const openRes = await dialog.showOpenDialog(mainWindow, {
            title: 'Elegir carpeta de salida para sus PDFs',
            properties: ['openDirectory', 'createDirectory'],
          });
          if (openRes.canceled || openRes.filePaths.length === 0) {
            return { ok: false, error: 'No se seleccionó carpeta de salida' };
          }
          carpetaBase = openRes.filePaths[0];
          database.setConfig('ruta_salida_pdf', carpetaBase);
        }

        const organizarSubcarpetas = database.getConfig('organizar_subcarpetas') === 'true';
        if (organizarSubcarpetas) {
          const [anio, mes] = payload.fechaReporte.split('-');
          const subDir = path.join(carpetaBase, payload.tipo, anio || '2026', mes || '01');
          fs.mkdirSync(subDir, { recursive: true });
          rutaDestino = path.join(subDir, payload.nombreArchivoSugerido);
        } else {
          rutaDestino = path.join(carpetaBase, payload.nombreArchivoSugerido);
        }
      }

      const pdfBuffer = await mainWindow.webContents.printToPDF({
        pageSize: 'Letter',
        printBackground: true,
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
      });

      fs.writeFileSync(rutaDestino, pdfBuffer);

      const emitido = database.emitirDocumento({
        tipo: payload.tipo,
        consecutivoManual: payload.consecutivoManual,
        fechaReporte: payload.fechaReporte,
        clienteNombre: payload.clienteNombre,
        subtotal: payload.subtotal,
        ivaPorcentaje: payload.ivaPorcentaje,
        ivaMonto: payload.ivaMonto,
        total: payload.total,
        datosJson: payload.datosJson,
        rutaPdf: rutaDestino,
      });

      return {
        ok: true,
        consecutivo: emitido.consecutivo,
        rutaPdf: rutaDestino,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Error desconocido al exportar PDF',
      };
    }
  });
});

app.on('window-all-closed', () => {
  if (db) {
    const backupDir = db.getConfig('ruta_respaldo_db');
    if (backupDir) {
      try {
        db.backupTo(backupDir);
      } catch {
        // Ignorar fallo de respaldo al cerrar si la carpeta fue movida
      }
    }
    db.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

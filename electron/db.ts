import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';

export interface EmitirDocumentoInput {
  tipo: 'BOTADERO' | 'PROFORMA' | 'PROPUESTA';
  variante?: string;
  consecutivoManual?: string | null;
  fechaReporte: string;
  clienteNombre: string;
  subtotal: number;
  ivaPorcentaje: number;
  ivaMonto: number;
  total: number;
  datosJson: string;
  rutaPdf: string;
}

export class FacturadorDB {
  private db: SqlJsDatabase;
  private dbPath: string;

  private constructor(db: SqlJsDatabase, dbPath: string) {
    this.db = db;
    this.dbPath = dbPath;
  }

  public static async create(dbPath: string, schemaPath: string): Promise<FacturadorDB> {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const SQL = await initSqlJs();
    const fileBuffer = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : undefined;
    const db = fileBuffer ? new SQL.Database(fileBuffer) : new SQL.Database();

    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    db.run(schemaSql);

    const instance = new FacturadorDB(db, dbPath);
    instance.persist();
    return instance;
  }

  private persist(): void {
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
  }

  public getConfig(clave: string): string | null {
    const stmt = this.db.prepare('SELECT valor FROM configuracion WHERE clave = ?');
    stmt.bind([clave]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as { valor: string };
      stmt.free();
      return row.valor;
    }
    stmt.free();
    return null;
  }

  public setConfig(clave: string, valor: string): void {
    this.db.run(
      `INSERT INTO configuracion (clave, valor, actualizado_en)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, actualizado_en = CURRENT_TIMESTAMP`,
      [clave, valor]
    );
    this.persist();
  }

  public getProximoConsecutivo(tipo: string): string {
    const stmt = this.db.prepare('SELECT prefijo, ultimo_numero, digitos FROM secuencias WHERE tipo = ?');
    stmt.bind([tipo]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as { prefijo: string; ultimo_numero: number; digitos: number };
      stmt.free();
      const siguiente = Number(row.ultimo_numero) + 1;
      return `${row.prefijo}${String(siguiente).padStart(Number(row.digitos), '0')}`;
    }
    stmt.free();
    return '00001';
  }

  public emitirDocumento(input: EmitirDocumentoInput): { id: number; consecutivo: string } {
    this.db.run('BEGIN TRANSACTION');
    try {
      let consecutivoFinal = input.consecutivoManual?.trim() || '';

      if (!consecutivoFinal) {
        const stmt = this.db.prepare('SELECT prefijo, ultimo_numero, digitos FROM secuencias WHERE tipo = ?');
        stmt.bind([input.tipo]);
        let ultimo = 0;
        let digitos = 5;
        let prefijo = '';
        if (stmt.step()) {
          const seq = stmt.getAsObject() as { prefijo: string; ultimo_numero: number; digitos: number };
          ultimo = Number(seq.ultimo_numero);
          digitos = Number(seq.digitos);
          prefijo = seq.prefijo ?? '';
        }
        stmt.free();

        const nuevoNumero = ultimo + 1;
        consecutivoFinal = `${prefijo}${String(nuevoNumero).padStart(digitos, '0')}`;
        this.db.run('UPDATE secuencias SET ultimo_numero = ? WHERE tipo = ?', [nuevoNumero, input.tipo]);
      } else {
        const numeroParsed = parseInt(consecutivoFinal.replace(/\D/g, ''), 10);
        if (Number.isFinite(numeroParsed)) {
          this.db.run(
            'UPDATE secuencias SET ultimo_numero = MAX(ultimo_numero, ?) WHERE tipo = ?',
            [numeroParsed, input.tipo]
          );
        }
      }

      this.db.run(
        `INSERT INTO documentos (
          tipo, variante, consecutivo, fecha_reporte, cliente_nombre,
          subtotal, iva_porcentaje, iva_monto, total, estado,
          version_plantilla, datos_json, ruta_pdf
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'NO PAGO', 1, ?, ?)`,
        [
          input.tipo,
          input.variante ?? 'ESTANDAR',
          consecutivoFinal,
          input.fechaReporte,
          input.clienteNombre,
          input.subtotal,
          input.ivaPorcentaje,
          input.ivaMonto,
          input.total,
          input.datosJson,
          input.rutaPdf,
        ]
      );

      const idRes = this.db.exec('SELECT last_insert_rowid() AS id');
      const id = Number(idRes[0]?.values[0]?.[0] ?? 0);

      this.db.run('COMMIT');
      this.persist();
      return { id, consecutivo: consecutivoFinal };
    } catch (err) {
      this.db.run('ROLLBACK');
      throw err;
    }
  }

  public listarDocumentos(tipo?: string, limite = 1000): unknown[] {
    const sql = tipo
      ? 'SELECT * FROM documentos WHERE tipo = ? ORDER BY id DESC LIMIT ?'
      : 'SELECT * FROM documentos ORDER BY id DESC LIMIT ?';
    const stmt = this.db.prepare(sql);
    stmt.bind(tipo ? [tipo, limite] : [limite]);
    const rows: unknown[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  public anularDocumento(id: number): void {
    this.db.run("UPDATE documentos SET estado = 'ANULADO' WHERE id = ?", [id]);
    this.persist();
  }

  public cambiarEstadoPago(id: number, estado: 'PAGO' | 'NO PAGO'): void {
    this.db.run('UPDATE documentos SET estado = ? WHERE id = ?', [estado, id]);
    this.persist();
  }

  public eliminarDocumento(id: number): void {
    this.db.run('DELETE FROM documentos WHERE id = ?', [id]);
    this.persist();
  }

  public reiniciarHistorial(tipo: string): void {
    this.db.run('BEGIN TRANSACTION');
    try {
      this.db.run('DELETE FROM documentos WHERE tipo = ?', [tipo]);
      this.db.run('UPDATE secuencias SET ultimo_numero = 0 WHERE tipo = ?', [tipo]);
      this.db.run('COMMIT');
      this.persist();
    } catch (err) {
      this.db.run('ROLLBACK');
      throw err;
    }
  }

  public backupTo(destDir: string): string | null {
    if (!destDir || !fs.existsSync(destDir)) return null;
    this.persist();
    const destFile = path.join(destDir, 'facturador_backup.db');
    fs.copyFileSync(this.dbPath, destFile);
    return destFile;
  }

  public close(): void {
    this.persist();
    this.db.close();
  }
}

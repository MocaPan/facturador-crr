-- Esquema base de SQLite para CRR Facturador (Fase 1 + previstas Fase 2/3)
CREATE TABLE IF NOT EXISTS configuracion (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    actualizado_en TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS secuencias (
    tipo TEXT PRIMARY KEY,
    prefijo TEXT DEFAULT '',
    ultimo_numero INTEGER NOT NULL DEFAULT 0,
    digitos INTEGER NOT NULL DEFAULT 5
);

-- Inicializar secuencia BOTADERO en 0 para que el primer consecutivo emitido sea 00001
INSERT OR IGNORE INTO secuencias (tipo, prefijo, ultimo_numero, digitos)
VALUES ('BOTADERO', '', 0, 5);

-- Inicializar secuencia PROFORMA en 0 para que el primer consecutivo emitido sea PF-00001
INSERT OR IGNORE INTO secuencias (tipo, prefijo, ultimo_numero, digitos)
VALUES ('PROFORMA', 'PF-', 0, 5);

-- Inicializar secuencia PROFORMA en 0 para que el primer consecutivo emitido sea PF-00001
INSERT OR IGNORE INTO secuencias (tipo, prefijo, ultimo_numero, digitos)
VALUES ('PROFORMA', 'PF-', 0, 5);

CREATE TABLE IF NOT EXISTS documentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT NOT NULL,
    variante TEXT DEFAULT 'ESTANDAR',
    consecutivo TEXT UNIQUE,
    fecha_reporte TEXT NOT NULL,
    cliente_nombre TEXT NOT NULL,
    subtotal REAL NOT NULL,
    iva_porcentaje REAL NOT NULL,
    iva_monto REAL NOT NULL,
    total REAL NOT NULL,
    estado TEXT NOT NULL DEFAULT 'BORRADOR',
    version_plantilla INTEGER NOT NULL DEFAULT 1,
    datos_json TEXT NOT NULL,
    ruta_pdf TEXT,
    creado_en TEXT DEFAULT CURRENT_TIMESTAMP
);

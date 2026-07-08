// ========================
// ADAPTADOR better-sqlite3 -> node-sqlite3-wasm
// ========================
// Expone la misma API que usa el proyecto de better-sqlite3, pero por debajo
// usa node-sqlite3-wasm (SQLite compilado a WebAssembly). Ventaja: NO requiere
// compilar módulos nativos ni descargar binarios (el motor viene incluido en
// el paquete npm), así que `npm install` funciona en cualquier equipo sin
// Python ni herramientas de C++.
//
// Cubre lo que el proyecto utiliza: new Database(), prepare().run/get/all con
// argumentos posicionales "sueltos" (estilo better-sqlite3), exec(), pragma()
// y transaction(). El modo WAL se omite porque el VFS de la versión WASM no lo
// soporta (no es necesario en una app local de un solo usuario).

const { Database: WasmDatabase } = require('node-sqlite3-wasm');

function isPlainObject(v) {
  return (
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    !(typeof Uint8Array !== 'undefined' && v instanceof Uint8Array) &&
    !(typeof Buffer !== 'undefined' && Buffer.isBuffer(v))
  );
}

// SQLite no puede enlazar `undefined`. Lo convertimos a NULL para ser más
// tolerantes que better-sqlite3 (que lanzaría un error): si una pregunta
// generada no trae algún campo opcional, se guarda como NULL en vez de fallar.
function sanitize(v) {
  return v === undefined ? null : v;
}

// better-sqlite3 acepta argumentos sueltos: stmt.run(a, b, c).
// node-sqlite3-wasm espera un único argumento: un array [a,b,c] o un objeto de
// parámetros con nombre. Esta función traduce entre ambos.
function normalizeArgs(args) {
  if (args.length === 0) return undefined;
  if (args.length === 1) {
    const a = args[0];
    if (isPlainObject(a)) {
      const obj = {};
      for (const k of Object.keys(a)) obj[k] = sanitize(a[k]);
      return obj; // parámetros con nombre
    }
    return [sanitize(a)]; // un solo parámetro posicional
  }
  return Array.prototype.slice.call(args).map(sanitize); // varios posicionales -> array
}

class Statement {
  constructor(db, sql) {
    this._db = db;
    this._sql = sql;
  }
  run(...args) {
    const p = normalizeArgs(args);
    return p === undefined ? this._db.run(this._sql) : this._db.run(this._sql, p);
  }
  get(...args) {
    const p = normalizeArgs(args);
    const row = p === undefined ? this._db.get(this._sql) : this._db.get(this._sql, p);
    return row === null ? undefined : row; // better-sqlite3 devuelve undefined si no hay fila
  }
  all(...args) {
    const p = normalizeArgs(args);
    return p === undefined ? this._db.all(this._sql) : this._db.all(this._sql, p);
  }
}

class Database {
  constructor(filename, options) {
    this._db = new WasmDatabase(filename, options || {});
  }

  prepare(sql) {
    return new Statement(this._db, sql);
  }

  exec(sql) {
    this._db.exec(sql);
    return this;
  }

  // db.pragma('clave = valor'). Se omiten los pragmas de WAL (no soportados por
  // el VFS WASM) y se ignoran errores: los pragmas son optimizaciones, no
  // afectan a la corrección de los datos.
  pragma(str) {
    const s = String(str).toLowerCase();
    if (s.includes('wal')) return undefined;
    try {
      this._db.exec('PRAGMA ' + str);
    } catch (e) {
      // ignorar (p. ej. mmap_size puede no estar disponible)
    }
    return undefined;
  }

  // db.transaction(fn) -> función que ejecuta fn dentro de una transacción.
  transaction(fn) {
    const self = this;
    return function (...args) {
      if (self._db.inTransaction) {
        return fn.apply(this, args); // ya dentro de una transacción: no anidar
      }
      self._db.exec('BEGIN');
      try {
        const result = fn.apply(this, args);
        self._db.exec('COMMIT');
        return result;
      } catch (err) {
        try { self._db.exec('ROLLBACK'); } catch (e) {}
        throw err;
      }
    };
  }

  get inTransaction() {
    return this._db.inTransaction;
  }

  close() {
    this._db.close();
  }
}

module.exports = Database;

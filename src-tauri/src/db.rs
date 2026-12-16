use rusqlite::{Connection, Result};
use std::path::PathBuf;

pub fn init_database(db_path: PathBuf) -> Result<()> {
    let conn = Connection::open(db_path)?;

    // Crear tabla de territorios
    conn.execute(
        "CREATE TABLE IF NOT EXISTS territorios (
            codigo INTEGER PRIMARY KEY,
            nombre TEXT NOT NULL,
            lider TEXT NOT NULL
        )",
        [],
    )?;

    // Crear tabla de usuarios
    conn.execute(
        "CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            apellidos TEXT,
            sexo TEXT,
            tipo TEXT NOT NULL,
            fecha_nacimiento TEXT,
            territorio INTEGER,
            direccion TEXT,
            estado_civil TEXT,
            carnet_identidad TEXT,
            telefono_fijo TEXT,
            telefono_celular TEXT,
            notas TEXT,
            FOREIGN KEY (territorio) REFERENCES territorios(codigo) ON UPDATE CASCADE
        )",
        [],
    )?;

    // Crear tabla de diezmos
    conn.execute(
        "CREATE TABLE IF NOT EXISTS diezmos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            monto INTEGER NOT NULL,
            moneda TEXT NOT NULL,
            fecha TEXT NOT NULL,
            usuario INTEGER NOT NULL,
            codigo_transaccion TEXT,
            numero_telefono TEXT,
            FOREIGN KEY (usuario) REFERENCES usuarios(id) ON UPDATE CASCADE
        )",
        [],
    )?;

    // Migrar bases de datos existentes que no tienen la columna numero_telefono
    let tiene_numero_telefono: bool = conn
        .prepare("PRAGMA table_info(diezmos)")?
        .query_map([], |row| row.get::<_, String>(1))?
        .filter_map(Result::ok)
        .any(|columna| columna == "numero_telefono");

    if !tiene_numero_telefono {
        conn.execute("ALTER TABLE diezmos ADD COLUMN numero_telefono TEXT", [])?;
    }

    // Crear tabla de denominaciones de la calculadora
    let denominaciones_existe: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'denominaciones')",
        [],
        |row| row.get(0),
    )?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS denominaciones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            valor REAL NOT NULL UNIQUE
        )",
        [],
    )?;

    // Solo insertar las denominaciones por defecto la primera vez que se crea la tabla.
    // Así, si el usuario las elimina todas, no vuelven a aparecer al reiniciar la app.
    if !denominaciones_existe {
        let denominaciones_por_defecto = [1.0, 3.0, 5.0, 10.0, 20.0, 50.0, 100.0, 200.0, 500.0, 1000.0];
        for valor in denominaciones_por_defecto {
            conn.execute(
                "INSERT OR IGNORE INTO denominaciones (valor) VALUES (?1)",
                [valor],
            )?;
        }
    }

    Ok(())
}

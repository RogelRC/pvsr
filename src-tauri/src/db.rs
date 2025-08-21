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
            FOREIGN KEY (usuario) REFERENCES usuarios(id) ON UPDATE CASCADE
        )",
        [],
    )?;

    Ok(())
}

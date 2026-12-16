use rusqlite::{params, Connection, Result};
use serde::Serialize;
use tauri::{AppHandle, Manager};

#[derive(Serialize)]
pub struct Denominacion {
    pub id: i64,
    pub valor: f64,
}

fn get_connection(app: &AppHandle) -> Result<Connection> {
    let app_dir = app
        .path()
        .app_data_dir()
        .expect("No se pudo obtener app_data_dir");
    let db_path = app_dir.join("pvsr.db");
    Connection::open(db_path)
}

fn listar_denominaciones(conn: &Connection) -> Result<Vec<Denominacion>, String> {
    let mut stmt = conn
        .prepare("SELECT id, valor FROM denominaciones ORDER BY valor ASC")
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            Ok(Denominacion {
                id: row.get(0)?,
                valor: row.get(1)?,
            })
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

#[tauri::command]
pub fn obtener_denominaciones(app: AppHandle) -> Result<Vec<Denominacion>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    listar_denominaciones(&conn)
}

#[tauri::command]
pub fn agregar_denominacion(app: AppHandle, valor: f64) -> Result<Vec<Denominacion>, String> {
    if !valor.is_finite() || valor <= 0.0 {
        return Err("La denominación debe ser un número mayor que 0".to_string());
    }

    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT OR IGNORE INTO denominaciones (valor) VALUES (?1)",
        params![valor],
    )
    .map_err(|e| e.to_string())?;

    listar_denominaciones(&conn)
}

#[tauri::command]
pub fn eliminar_denominacion(app: AppHandle, id: i64) -> Result<Vec<Denominacion>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM denominaciones WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;

    listar_denominaciones(&conn)
}

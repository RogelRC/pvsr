use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager}; // ← AÑADIDO: `Manager` para que funcione `.path()`

#[derive(Serialize, Deserialize)]
pub struct Territorio {
    pub codigo: i32,
    pub nombre: String,
    pub lider: String,
}


fn get_connection(app: &AppHandle) -> Result<Connection> {
    let app_dir = app.path().app_data_dir().expect("No se pudo obtener app_data_dir");
    let db_path = app_dir.join("pvsr.db");
    Connection::open(db_path)
}

#[tauri::command]
pub fn obtener_territorios(app: AppHandle) -> Result<Vec<Territorio>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT codigo, nombre, lider FROM territorios")
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            Ok(Territorio {
                codigo: row.get(0)?,
                nombre: row.get(1)?,
                lider: row.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?;

    let territorios = rows.filter_map(Result::ok).collect();
    Ok(territorios)
}

#[tauri::command]
pub fn crear_territorio(app: AppHandle, territorio: Territorio) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO territorios (codigo, nombre, lider) VALUES (?1, ?2, ?3)",
        params![territorio.codigo, territorio.nombre, territorio.lider],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn eliminar_territorio(app: AppHandle, codigo: i32) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM territorios WHERE codigo = ?1", [codigo])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn modificar_territorio(
    app: AppHandle,
    codigo_anterior: i32,
    territorio: Territorio,
) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE territorios SET codigo = ?1, nombre = ?2, lider = ?3 WHERE codigo = ?4",
        params![territorio.codigo, territorio.nombre, territorio.lider, codigo_anterior],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

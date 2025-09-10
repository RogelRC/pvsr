use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Serialize, Deserialize)]
pub struct Diezmo {
    pub id: Option<i32>,
    pub monto: f64, // Cambia a f64
    pub moneda: String,
    pub fecha: String, // formato YYYY-MM-DD
    pub usuario: i32,
    pub codigo_transaccion: Option<String>,
    pub numero_telefono: Option<String>
}

fn get_connection(app: &AppHandle) -> Result<Connection> {
    let app_dir = app
        .path()
        .app_data_dir()
        .expect("No se pudo obtener app_data_dir");
    let db_path = app_dir.join("pvsr.db");
    Connection::open(db_path)
}

#[tauri::command]
pub fn crear_diezmo(app: AppHandle, diezmo: Diezmo) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO diezmos (monto, moneda, fecha, usuario, codigo_transaccion, numero_telefono) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![diezmo.monto, diezmo.moneda, diezmo.fecha, diezmo.usuario, diezmo.codigo_transaccion, diezmo.numero_telefono],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn obtener_diezmos(app: AppHandle) -> Result<Vec<serde_json::Value>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT
                d.id,
                d.monto,
                d.moneda,
                d.fecha,
                d.codigo_transaccion,
                d.numero_telefono,
                u.id AS usuario,
                u.nombre || ' ' || IFNULL(u.apellidos, '') AS nombre_usuario
             FROM diezmos d
             JOIN usuarios u ON d.usuario = u.id",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            let id: i32 = row.get(0)?;
            let monto: f64 = row.get(1)?; // Cambia a f64
            let moneda: String = row.get(2)?;
            let fecha: String = row.get(3)?;
            let codigo_transaccion: Option<String> = row.get(4)?;
            let numero_telefono: Option<String> = row.get(5)?;
            let usuario: i32 = row.get(6)?;
            let nombre_usuario: String = row.get(7)?;

            Ok(serde_json::json!({
                "id": id,
                "monto": monto,
                "moneda": moneda,
                "fecha": fecha,
                "codigo_transaccion": codigo_transaccion,
                "numero_telefono": numero_telefono,
                "usuario": usuario,
                "nombre_usuario": nombre_usuario.trim()
            }))
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

#[tauri::command]
pub fn modificar_diezmo(app: AppHandle, diezmo: Diezmo) -> Result<(), String> {
    if let Some(id) = diezmo.id {
        let conn = get_connection(&app).map_err(|e| e.to_string())?;
        conn.execute(
            "UPDATE diezmos SET monto = ?1, moneda = ?2, fecha = ?3, usuario = ?4, codigo_transaccion = ?5, numero_telefono = ?6 WHERE id = ?7",
            params![
                diezmo.monto, // f64
                diezmo.moneda,
                diezmo.fecha,
                diezmo.usuario,
                diezmo.codigo_transaccion,
                diezmo.numero_telefono,
                id
            ],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    } else {
        Err("ID del diezmo requerido para modificar".to_string())
    }
}

#[tauri::command]
pub fn eliminar_diezmo(app: AppHandle, id: i32) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM diezmos WHERE id = ?1", [id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn total_diezmo_por_territorio(
    app: AppHandle,
    fecha_inicio: String,
    fecha_fin: String,
) -> Result<Vec<(String, String, i32)>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT t.nombre, d.moneda, SUM(d.monto) as total
             FROM diezmos d
             JOIN usuarios u ON d.usuario = u.id
             JOIN territorios t ON u.territorio = t.codigo
             WHERE d.fecha BETWEEN ?1 AND ?2
             GROUP BY t.nombre, d.moneda",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![fecha_inicio, fecha_fin], |row| {
            Ok((row.get(0)?, row.get(1)?, row.get(2)?))
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

#[tauri::command]
pub fn total_diezmo_por_usuario(
    app: AppHandle,
    usuario_id: i32,
    fecha_inicio: String,
    fecha_fin: String,
) -> Result<Vec<(String, i32)>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT moneda, SUM(monto) as total
             FROM diezmos
             WHERE usuario = ?1 AND fecha BETWEEN ?2 AND ?3
             GROUP BY moneda",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![usuario_id, fecha_inicio, fecha_fin], |row| {
            Ok((row.get(0)?, row.get(1)?))
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

#[tauri::command]
pub fn total_diezmo_general_por_moneda(
    app: AppHandle,
    fecha_inicio: String,
    fecha_fin: String,
) -> Result<Vec<(String, i32)>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT moneda, SUM(monto) as total
             FROM diezmos
             WHERE fecha BETWEEN ?1 AND ?2
             GROUP BY moneda",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![fecha_inicio, fecha_fin], |row| {
            Ok((row.get(0)?, row.get(1)?))
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

#[tauri::command]
pub fn diezmos_por_usuario_en_intervalo(
    app: AppHandle,
    usuario_id: i32,
    fecha_inicio: String,
    fecha_fin: String,
) -> Result<Vec<serde_json::Value>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT
                d.id,
                d.monto,
                d.moneda,
                d.fecha,
                d.usuario,
                u.nombre || ' ' || IFNULL(u.apellidos, '') AS nombre_usuario
             FROM diezmos d
             JOIN usuarios u ON d.usuario = u.id
             WHERE d.usuario = ?1 AND d.fecha BETWEEN ?2 AND ?3
             ORDER BY d.fecha ASC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![usuario_id, fecha_inicio, fecha_fin], |row| {
            let id: i32 = row.get(0)?;
            let monto: f64 = row.get(1)?; // Cambia a f64
            let moneda: String = row.get(2)?;
            let fecha: String = row.get(3)?;
            let usuario: i32 = row.get(4)?;
            let nombre_usuario: String = row.get(5)?;

            Ok(serde_json::json!({
                "id": id,
                "monto": monto,
                "moneda": moneda,
                "fecha": fecha,
                "usuario": usuario,
                "nombre_usuario": nombre_usuario.trim()
            }))
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

#[tauri::command]
pub fn diezmos_por_usuario_y_fecha(
    app: AppHandle,
    usuario_id: i32,
    fecha_inicio: String,
    fecha_fin: String,
) -> Result<Vec<Diezmo>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT id, monto, moneda, fecha, codigo_transaccion, numero_telefono
             FROM diezmos
             WHERE usuario = ?1 AND fecha BETWEEN ?2 AND ?3
             ORDER BY fecha DESC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![usuario_id, fecha_inicio, fecha_fin], |row| {
            Ok(Diezmo {
                id: Some(row.get(0)?),
                monto: row.get(1)?, // f64
                moneda: row.get(2)?,
                fecha: row.get(3)?,
                usuario: usuario_id,
                codigo_transaccion: row.get(4)?,
                numero_telefono: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.filter_map(Result::ok).collect())
}

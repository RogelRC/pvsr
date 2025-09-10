use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Debug, Serialize, Deserialize)] // Added Debug
pub struct TotalPorMes {
    pub mes: String, // Format: YYYY-MM
    pub moneda: String,
    pub total: f64, // <-- Cambia a f64
}

#[derive(Debug, Serialize, Deserialize)] // Added Debug
pub struct TotalPorTerritorio {
    pub territorio: String, // territorios.nombre
    pub moneda: String,
    pub total: f64, // <-- Cambia a f64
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
pub fn diezmo_total_por_mes(
    app: AppHandle,
    fecha_inicio: String,
    fecha_fin: String,
    filtro_transferencia: Option<bool>,
) -> Result<Vec<TotalPorMes>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    if fecha_inicio > fecha_fin {
        return Err("fecha_inicio debe ser menor o igual a fecha_fin".to_string());
    }

    let mut query = String::from(
        "SELECT
            SUBSTR(d.fecha, 1, 7) AS mes,
            d.moneda,
            SUM(d.monto) AS total
         FROM diezmos d
         WHERE d.fecha BETWEEN ?1 AND ?2",
    );

    if let Some(es_transferencia) = filtro_transferencia {
        if es_transferencia {
            query.push_str(" AND d.codigo_transaccion IS NOT NULL");
        } else {
            query.push_str(" AND d.codigo_transaccion IS NULL");
        }
    }

    query.push_str(" GROUP BY mes, d.moneda ORDER BY mes");

    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![fecha_inicio, fecha_fin], |row| {
            Ok(TotalPorMes {
                mes: row.get(0)?,
                moneda: row.get(1)?,
                total: row.get(2)?, // <-- f64
            })
        })
        .map_err(|e| e.to_string())?;

    let results: Vec<TotalPorMes> = rows.filter_map(Result::ok).collect();
    eprintln!("Results for diezmo_total_por_mes: {:?}", results); // Debug logging
    Ok(results)
}

#[tauri::command]
pub fn diezmo_total_por_territorio(
    app: AppHandle,
    fecha_inicio: String,
    fecha_fin: String,
    filtro_transferencia: Option<bool>,
) -> Result<Vec<TotalPorTerritorio>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    if fecha_inicio > fecha_fin {
        return Err("fecha_inicio debe ser menor o igual a fecha_fin".to_string());
    }

    let mut query = String::from(
        "SELECT
            t.nombre AS territorio,
            d.moneda,
            SUM(d.monto) AS total
         FROM diezmos d
         JOIN usuarios u ON d.usuario = u.id
         JOIN territorios t ON u.territorio = t.codigo
         WHERE d.fecha BETWEEN ?1 AND ?2",
    );

    if let Some(es_transferencia) = filtro_transferencia {
        if es_transferencia {
            query.push_str(" AND d.codigo_transaccion IS NOT NULL");
        } else {
            query.push_str(" AND d.codigo_transaccion IS NULL");
        }
    }

    query.push_str(" GROUP BY t.nombre, d.moneda ORDER BY t.nombre");

    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;

    eprintln!(
        "Executing query with fecha_inicio: {}, fecha_fin: {}",
        fecha_inicio,
        fecha_fin
    );

    let rows = stmt
        .query_map(params![fecha_inicio, fecha_fin], |row| {
            Ok(TotalPorTerritorio {
                territorio: row.get(0)?,
                moneda: row.get(1)?,
                total: row.get(2)?, // <-- f64
            })
        })
        .map_err(|e| e.to_string())?;

    let results: Vec<TotalPorTerritorio> = rows.filter_map(Result::ok).collect();
    eprintln!("Results for diezmo_total_por_territorio: {:?}", results); // Debug logging
    Ok(results)
}
use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Serialize, Deserialize)]
pub struct Usuario {
    pub id: Option<i32>,
    pub nombre: String,
    pub apellidos: Option<String>,
    pub sexo: Option<String>, // "masculino" o "femenino"
    pub tipo: String, // "miembro" o "visitante"
    pub fecha_nacimiento: Option<String>,
    pub territorio: Option<i32>, // código del territorio (puede ser nulo)
    pub direccion: Option<String>,
    pub estado_civil: Option<String>, // "soltero", "casado", "viudo"
    pub carnet_identidad: Option<String>,
    pub telefono_fijo: Option<String>,
    pub telefono_celular: Option<String>,
    pub notas: Option<String>,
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
pub fn crear_usuario(app: AppHandle, usuario: Usuario) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT INTO usuarios (
            nombre, apellidos, sexo, tipo, fecha_nacimiento,
            territorio, direccion, estado_civil,
            carnet_identidad, telefono_fijo, telefono_celular, notas
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
        params![
            usuario.nombre,
            usuario.apellidos, // SQLite maneja automáticamente None como NULL
            usuario.sexo, // SQLite maneja automáticamente None como NULL
            usuario.tipo,
            usuario.fecha_nacimiento, // SQLite maneja automáticamente None como NULL
            usuario.territorio, // SQLite maneja automáticamente None como NULL
            usuario.direccion, // SQLite maneja automáticamente None como NULL
            usuario.estado_civil, // SQLite maneja automáticamente None como NULL
            usuario.carnet_identidad, // SQLite maneja automáticamente None como NULL
            usuario.telefono_fijo, // SQLite maneja automáticamente None como NULL
            usuario.telefono_celular, // SQLite maneja automáticamente None como NULL
            usuario.notas // SQLite maneja automáticamente None como NULL
        ],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn obtener_usuarios(app: AppHandle) -> Result<Vec<Usuario>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Primero, verificar cuántos usuarios hay en la base de datos
    let count: i32 = conn
        .query_row("SELECT COUNT(*) FROM usuarios", [], |row| row.get(0))
        .map_err(|e| format!("Error al contar usuarios: {}", e))?;
    
    println!("Total de usuarios en la base de datos: {}", count);
    
    let mut stmt = conn
        .prepare("SELECT id, nombre, apellidos, sexo, tipo, fecha_nacimiento, territorio, direccion, estado_civil, carnet_identidad, telefono_fijo, telefono_celular, notas FROM usuarios")
        .map_err(|e| e.to_string())?;

    let usuarios_iter = stmt
        .query_map([], |row| {
            let usuario = Usuario {
                id: row.get(0)?,
                nombre: row.get(1)?,
                apellidos: row.get(2)?,
                sexo: row.get(3)?,
                tipo: row.get(4)?,
                fecha_nacimiento: row.get(5)?,
                territorio: row.get(6)?, // SQLite maneja automáticamente NULL como None
                direccion: row.get(7)?,
                estado_civil: row.get(8)?,
                carnet_identidad: row.get(9)?,
                telefono_fijo: row.get(10)?,
                telefono_celular: row.get(11)?,
                notas: row.get(12)?,
            };
            
            println!("Usuario cargado: ID={:?}, Nombre={}", usuario.id, usuario.nombre);
            Ok(usuario)
        })
        .map_err(|e| e.to_string())?;

    let usuarios: Vec<Usuario> = usuarios_iter.filter_map(Result::ok).collect();
    println!("Usuarios cargados exitosamente: {}", usuarios.len());
    Ok(usuarios)
}

#[tauri::command]
pub fn modificar_usuario(app: AppHandle, usuario: Usuario) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    conn.execute(
        "UPDATE usuarios SET
            nombre = ?1,
            apellidos = ?2,
            sexo = ?3,
            tipo = ?4,
            fecha_nacimiento = ?5,
            territorio = ?6,
            direccion = ?7,
            estado_civil = ?8,
            carnet_identidad = ?9,
            telefono_fijo = ?10,
            telefono_celular = ?11,
            notas = ?12
        WHERE id = ?13",
        params![
            usuario.nombre,
            usuario.apellidos,
            usuario.sexo,
            usuario.tipo,
            usuario.fecha_nacimiento,
            usuario.territorio,
            usuario.direccion,
            usuario.estado_civil,
            usuario.carnet_identidad,
            usuario.telefono_fijo,
            usuario.telefono_celular,
            usuario.notas,
            usuario.id
        ],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn eliminar_usuario(app: AppHandle, id: i32) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    conn.execute("DELETE FROM usuarios WHERE id = ?1", [id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn debug_usuarios(app: AppHandle) -> Result<String, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Verificar la estructura de la tabla
    let mut stmt = conn
        .prepare("PRAGMA table_info(usuarios)")
        .map_err(|e| e.to_string())?;
    
    let columns = stmt
        .query_map([], |row| {
            let name: String = row.get(1)?;
            let typ: String = row.get(2)?;
            let not_null: i32 = row.get(3)?;
            Ok(format!("{} {} (NOT NULL: {})", name, typ, not_null))
        })
        .map_err(|e| e.to_string())?
        .filter_map(Result::ok)
        .collect::<Vec<String>>()
        .join(", ");
    
    // Contar usuarios
    let count: i32 = conn
        .query_row("SELECT COUNT(*) FROM usuarios", [], |row| row.get(0))
        .map_err(|e| e.to_string())?;
    
    // Obtener algunos ejemplos
    let mut stmt = conn
        .prepare("SELECT id, nombre, tipo FROM usuarios LIMIT 3")
        .map_err(|e| e.to_string())?;
    
    let examples = stmt
        .query_map([], |row| {
            let id: i32 = row.get(0)?;
            let nombre: String = row.get(1)?;
            let tipo: String = row.get(2)?;
            Ok(format!("ID: {}, Nombre: {}, Tipo: {}", id, nombre, tipo))
        })
        .map_err(|e| e.to_string())?
        .filter_map(Result::ok)
        .collect::<Vec<String>>()
        .join("\n");
    
    Ok(format!(
        "Estructura de la tabla usuarios:\n{}\n\nTotal de usuarios: {}\n\nEjemplos:\n{}",
        columns, count, examples
    ))
}

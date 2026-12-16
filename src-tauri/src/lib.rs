mod db;
mod diezmos;
mod denominaciones;
mod territorios;
mod usuarios;
mod estadisticas; // Add the estadisticas module
mod reportes; // Add the reportes module

use std::fs;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // Logging en modo debug
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // Directorio de datos de la app (Tauri v2)
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("No se pudo obtener app_data_dir");

            fs::create_dir_all(&app_dir).expect("No se pudo crear el directorio de datos");

            println!("Base de datos creada en: {}", app_dir.display());

            // Ruta de la base de datos
            let db_path = app_dir.join("pvsr.db");

            // Inicializar base de datos
            if let Err(err) = db::init_database(db_path) {
                eprintln!("Error al inicializar la base de datos: {}", err);
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Territorios
            territorios::obtener_territorios,
            territorios::crear_territorio,
            territorios::modificar_territorio,
            territorios::eliminar_territorio,
            // Usuarios
            usuarios::crear_usuario,
            usuarios::obtener_usuarios,
            usuarios::modificar_usuario,
            usuarios::eliminar_usuario,
            usuarios::debug_usuarios,
            // Diezmos
            diezmos::crear_diezmo,
            diezmos::obtener_diezmos,
            diezmos::modificar_diezmo,
            diezmos::eliminar_diezmo,
            diezmos::total_diezmo_por_territorio,
            diezmos::total_diezmo_por_usuario,
            diezmos::total_diezmo_general_por_moneda,
            diezmos::diezmos_por_usuario_en_intervalo,
            diezmos::diezmos_por_usuario_y_fecha,
            // Denominaciones de la calculadora
            denominaciones::obtener_denominaciones,
            denominaciones::agregar_denominacion,
            denominaciones::eliminar_denominacion,
            // Estadisticas
            estadisticas::diezmo_total_por_mes,
            estadisticas::diezmo_total_por_territorio,
            // Reportes
            reportes::generar_reporte_territorios,
            reportes::generar_reporte_personas,
            reportes::abrir_archivo_reporte
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
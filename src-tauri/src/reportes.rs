use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};
use std::fs;
use chrono::Utc;
use rust_xlsxwriter::{Workbook, Format};
use std::path::PathBuf;


#[derive(Serialize, Deserialize)]
pub struct ReporteRequest {
    pub moneda: String,
    pub fecha_inicio: String,
    pub fecha_fin: String,
    pub formato: String, // "excel" o "pdf"
    pub mostrar_codigo_transaccion: bool,
}

#[derive(Serialize, Deserialize)]
pub struct TerritorioReporte {
    pub codigo: i32,
    pub nombre: String,
    pub lider: String,
    pub total: f64, // <-- Cambia a f64
}

#[derive(Serialize, Deserialize)]
pub struct PersonaReporte {
    pub id: i32,
    pub nombre: String,
    pub apellidos: String,
    pub territorio_codigo: i32,
    pub territorio_nombre: String,
    pub lider_territorio: String,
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

fn formatear_monto(valor: f64, decimales: usize) -> String {
    let texto = format!("{:.*}", decimales, valor);
    let (entero, decimal) = match texto.split_once('.') {
        Some((e, d)) => (e, Some(d)),
        None => (texto.as_str(), None),
    };

    let (signo, digitos) = match entero.strip_prefix('-') {
        Some(resto) => ("-", resto),
        None => ("", entero),
    };

    let mut agrupado = String::new();
    let total = digitos.len();
    for (i, ch) in digitos.chars().enumerate() {
        if i > 0 && (total - i) % 3 == 0 {
            agrupado.push('\'');
        }
        agrupado.push(ch);
    }

    match decimal {
        Some(d) if !d.is_empty() => format!("{}{},{}", signo, agrupado, d),
        _ => format!("{}{}", signo, agrupado),
    }
}

fn get_reportes_dir() -> PathBuf {
    let desktop = dirs::desktop_dir().expect("No se pudo obtener el escritorio");
    let reportes_dir = desktop.join("pvsr_reportes");
    if !reportes_dir.exists() {
        std::fs::create_dir_all(&reportes_dir).expect("No se pudo crear la carpeta de reportes en el escritorio");
    }
    reportes_dir
}

#[tauri::command]
pub fn generar_reporte_territorios(
    app: AppHandle,
    request: ReporteRequest,
) -> Result<String, String> {
    // Obtener datos de territorios con totales
    let datos = obtener_datos_territorios(&app, &request.moneda, &request.fecha_inicio, &request.fecha_fin, &request)?;
    
    match request.formato.as_str() {
        "excel" => generar_excel_territorios(&app, &datos, &request),
        "pdf" => generar_pdf_territorios(&app, &datos, &request),
        _ => Err("Formato no soportado. Use 'excel' o 'pdf'".to_string()),
    }
}

#[tauri::command]
pub fn generar_reporte_personas(
    app: AppHandle,
    request: ReporteRequest,
) -> Result<String, String> {
    // Obtener datos de personas con totales
    let datos = obtener_datos_personas(&app, &request.moneda, &request.fecha_inicio, &request.fecha_fin, &request)?;
    
    match request.formato.as_str() {
        "excel" => generar_excel_personas(&app, &datos, &request),
        "pdf" => generar_pdf_personas(&app, &datos, &request),
        _ => Err("Formato no soportado. Use 'excel' o 'pdf'".to_string()),
    }
}

fn obtener_datos_territorios(
    app: &AppHandle,
    moneda: &str,
    fecha_inicio: &str,
    fecha_fin: &str,
    request: &ReporteRequest,
) -> Result<Vec<TerritorioReporte>, String> {
    let conn = get_connection(app).map_err(|e| e.to_string())?;
    
    let query = "
        SELECT 
            t.codigo,
            t.nombre,
            t.lider,
            COALESCE(SUM(d.monto), 0) as total
        FROM territorios t
        LEFT JOIN usuarios u ON u.territorio = t.codigo
        LEFT JOIN diezmos d ON d.usuario = u.id 
            AND d.moneda = ?1 
            AND d.fecha BETWEEN ?2 AND ?3
            AND ((?4 = 1 AND (d.codigo_transaccion IS NOT NULL OR d.numero_telefono IS NOT NULL)) 
                OR (?4 = 0 AND d.codigo_transaccion IS NULL AND d.numero_telefono IS NULL))
        GROUP BY t.codigo, t.nombre, t.lider
        ORDER BY t.codigo
    ";
    
    let mut stmt = conn.prepare(query).map_err(|e| e.to_string())?;
    
    let mostrar_codigo = if request.mostrar_codigo_transaccion { 1 } else { 0 };
    
    let mut territorios: Vec<TerritorioReporte> = stmt
        .query_map(params![moneda, fecha_inicio, fecha_fin, mostrar_codigo], |row| {
            Ok(TerritorioReporte {
                codigo: row.get(0)?,
                nombre: row.get(1)?,
                lider: row.get(2)?,
                total: row.get(3)?, // <-- f64
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(Result::ok)
        .collect();
    
    // Agregar sección para usuarios sin territorio
    let query_sin_territorio = "
        SELECT 
            COALESCE(SUM(d.monto), 0) as total
        FROM usuarios u
        LEFT JOIN diezmos d ON d.usuario = u.id 
            AND d.moneda = ?1 
            AND d.fecha BETWEEN ?2 AND ?3
            AND ((?4 = 1 AND (d.codigo_transaccion IS NOT NULL OR d.numero_telefono IS NOT NULL)) 
                OR (?4 = 0 AND d.codigo_transaccion IS NULL AND d.numero_telefono IS NULL))
        WHERE u.territorio IS NULL
    ";
    
    let mut stmt_sin_territorio = conn.prepare(query_sin_territorio).map_err(|e| e.to_string())?;
    let total_sin_territorio: f64 = stmt_sin_territorio
        .query_row(params![moneda, fecha_inicio, fecha_fin, mostrar_codigo], |row| row.get(0))
        .unwrap_or(0.0);
    
    // Solo agregar la sección si hay usuarios sin territorio con diezmos
    if total_sin_territorio > 0.0 {
        territorios.push(TerritorioReporte {
            codigo: 0,
            nombre: "Usuarios sin Territorio".to_string(),
            lider: "No asignado".to_string(),
            total: total_sin_territorio,
        });
    }
    
    Ok(territorios)
}

fn obtener_datos_personas(
    app: &AppHandle,
    moneda: &str,
    fecha_inicio: &str,
    fecha_fin: &str,
    request: &ReporteRequest,
) -> Result<Vec<PersonaReporte>, String> {
    let conn = get_connection(app).map_err(|e| e.to_string())?;
    
    let query = "
        SELECT 
            u.id,
            u.nombre,
            u.apellidos,
            COALESCE(t.codigo, 0) as territorio_codigo,
            COALESCE(t.nombre, 'Sin Territorio') as territorio_nombre,
            COALESCE(t.lider, 'No asignado') as lider_territorio,
            COALESCE(SUM(d.monto), 0) as total
        FROM usuarios u
        LEFT JOIN territorios t ON u.territorio = t.codigo
        LEFT JOIN diezmos d ON d.usuario = u.id 
            AND d.moneda = ?1 
            AND d.fecha BETWEEN ?2 AND ?3
            AND ((?4 = 1 AND (d.codigo_transaccion IS NOT NULL OR d.numero_telefono IS NOT NULL)) 
                OR (?4 = 0 AND d.codigo_transaccion IS NULL AND d.numero_telefono IS NULL))
        GROUP BY u.id, u.nombre, u.apellidos, t.codigo, t.nombre, t.lider
        HAVING total > 0
        ORDER BY t.codigo, u.nombre, u.apellidos
    ";
    
    let mut stmt = conn.prepare(query).map_err(|e| e.to_string())?;
    
    let mostrar_codigo = if request.mostrar_codigo_transaccion { 1 } else { 0 };
    
    let personas: Vec<PersonaReporte> = stmt
        .query_map(params![moneda, fecha_inicio, fecha_fin, mostrar_codigo], |row| {
            Ok(PersonaReporte {
                id: row.get(0)?,
                nombre: row.get(1)?,
                apellidos: row.get(2)?,
                territorio_codigo: row.get(3)?,
                territorio_nombre: row.get(4)?,
                lider_territorio: row.get(5)?,
                total: row.get(6)?, // <-- f64
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(Result::ok)
        .collect();
    
    Ok(personas)
}

fn generar_excel_territorios(
    _app: &AppHandle,
    datos: &[TerritorioReporte],
    request: &ReporteRequest,
) -> Result<String, String> {
    let app_dir = get_reportes_dir();
    
    let tipo_transaccion = if request.mostrar_codigo_transaccion { "transferencia" } else { "efectivo" };
    let timestamp = Utc::now().format("%Y%m%d_%H%M%S");
    let filename = format!("reporte_territorios_{}_{}_{}.xlsx", request.moneda, tipo_transaccion, timestamp);
    let filepath = app_dir.join(&filename);
    
    // Crear un nuevo workbook
    let mut workbook = Workbook::new();
    let worksheet = workbook.add_worksheet();
    
    // Crear formatos
    let header_format = Format::new()
        .set_bold()
        .set_background_color(rust_xlsxwriter::Color::Gray)
        .set_align(rust_xlsxwriter::FormatAlign::Center);
    
    let fecha_generacion = Utc::now().format("%d/%m/%Y %H:%M:%S").to_string();
    
    // Escribir encabezados
    worksheet.write_string_with_format(0, 0, "Fecha", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 1, "Código", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 2, "Territorio", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 3, "Líder", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(
        0,
        4,
        &format!("Total ({}) [{}]", request.moneda, tipo_transaccion),
        &header_format,
    )
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    
    // Escribir datos
    for (i, territorio) in datos.iter().enumerate() {
        let row = (i + 1) as u32;
        worksheet.write_string(row, 0, &fecha_generacion)
            .map_err(|e| format!("Error al escribir fecha: {}", e))?;
        worksheet.write_number(row, 1, territorio.codigo as f64)
            .map_err(|e| format!("Error al escribir código: {}", e))?;
        worksheet.write_string(row, 2, &territorio.nombre)
            .map_err(|e| format!("Error al escribir nombre: {}", e))?;
        worksheet.write_string(row, 3, &territorio.lider)
            .map_err(|e| format!("Error al escribir líder: {}", e))?;
        worksheet.write_string(row, 4, &formatear_monto(territorio.total, 0))
            .map_err(|e| format!("Error al escribir total: {}", e))?;
    }
    
    // Ajustar ancho de columnas
    worksheet.set_column_width(0, 20.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(1, 10.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(2, 25.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(3, 20.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(4, 15.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    
    // Guardar el archivo
    workbook.save(&filepath)
        .map_err(|e| format!("Error al guardar archivo Excel: {}", e))?;
    
    Ok(filename)
}

fn generar_pdf_territorios(
    _app: &AppHandle,
    datos: &[TerritorioReporte],
    request: &ReporteRequest,
) -> Result<String, String> {
    let app_dir = get_reportes_dir();
    
    let tipo_transaccion = if request.mostrar_codigo_transaccion { "transferencia" } else { "efectivo" };
    let timestamp = Utc::now().format("%Y%m%d_%H%M%S");
    let filename = format!("reporte_territorios_{}_{}_{}.html", request.moneda, tipo_transaccion, timestamp);
    let filepath = app_dir.join(&filename);
    
    // Generar HTML que se puede convertir a PDF
    let html_content = generar_html_reporte_territorios(datos, request, tipo_transaccion);
    
    fs::write(&filepath, html_content)
        .map_err(|e| format!("Error al escribir archivo HTML: {}", e))?;
    
    Ok(filename)
}

fn generar_html_reporte_territorios(datos: &[TerritorioReporte], request: &ReporteRequest, tipo_transaccion: &str) -> String {
    let total_general: f64 = datos.iter().map(|t| t.total).sum(); // <-- f64
    let fecha_generacion = Utc::now().format("%d/%m/%Y %H:%M:%S").to_string();
    
    let mut html = String::new();
    html.push_str("<!DOCTYPE html>\n");
    html.push_str("<html>\n<head>\n");
    html.push_str("<meta charset='UTF-8'>\n");
    html.push_str("<title>Reporte de Territorios</title>\n");
    html.push_str("<style>\n");
    html.push_str("body { font-family: Arial, sans-serif; margin: 20px; }\n");
    html.push_str("h1 { color: #333; text-align: center; }\n");
    html.push_str("table { width: 100%; border-collapse: collapse; margin-top: 20px; }\n");
    html.push_str("th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }\n");
    html.push_str("th { background-color: #f2f2f2; font-weight: bold; }\n");
    html.push_str(".total { font-weight: bold; background-color: #e6f3ff; }\n");
    html.push_str(".header { margin-bottom: 20px; }\n");
    html.push_str("</style>\n");
    html.push_str("</head>\n<body>\n");
    
    html.push_str("<div class='header'>\n");
    html.push_str(&format!("<h1>Reporte de Diezmos por Territorio [{}]</h1>\n", tipo_transaccion));
    html.push_str(&format!("<p><strong>Moneda:</strong> {}</p>\n", request.moneda));
    html.push_str(&format!("<p><strong>Período:</strong> {} - {}</p>\n", request.fecha_inicio, request.fecha_fin));
    html.push_str(&format!("<p><strong>Tipo de diezmo:</strong> {}</p>\n", tipo_transaccion));
    html.push_str("</div>\n");
    
    html.push_str("<table>\n");
    html.push_str("<thead>\n<tr>\n");
    html.push_str("<th>Fecha</th>\n");
    html.push_str("<th>Código</th>\n");
    html.push_str("<th>Territorio</th>\n");
    html.push_str("<th>Líder</th>\n");
    html.push_str(&format!("<th>Total ({}) [{}]</th>\n", request.moneda, tipo_transaccion));
    html.push_str("</tr>\n</thead>\n<tbody>\n");
    
    for territorio in datos {
        html.push_str("<tr>\n");
        html.push_str(&format!("<td>{}</td>\n", fecha_generacion));
        html.push_str(&format!("<td>{}</td>\n", territorio.codigo));
        html.push_str(&format!("<td>{}</td>\n", territorio.nombre));
        html.push_str(&format!("<td>{}</td>\n", territorio.lider));
        html.push_str(&format!("<td>{}</td>\n", formatear_monto(territorio.total, 2)));
        html.push_str("</tr>\n");
    }
    
    html.push_str("<tr class='total'>\n");
    html.push_str(&format!("<td>{}</td>\n", fecha_generacion));
    html.push_str("<td colspan='3'><strong>TOTAL GENERAL</strong></td>\n");
    html.push_str(&format!("<td><strong>{}</strong></td>\n", formatear_monto(total_general, 2)));
    html.push_str("</tr>\n");
    
    html.push_str("</tbody>\n</table>\n");
    html.push_str("</body>\n</html>");
    
    html
}

fn generar_excel_personas(
    _app: &AppHandle,
    datos: &[PersonaReporte],
    request: &ReporteRequest,
) -> Result<String, String> {
    let app_dir = get_reportes_dir();
    
    let tipo_transaccion = if request.mostrar_codigo_transaccion { "transferencia" } else { "efectivo" };
    let timestamp = Utc::now().format("%Y%m%d_%H%M%S");
    let filename = format!("reporte_personas_{}_{}_{}.xlsx", request.moneda, tipo_transaccion, timestamp);
    let filepath = app_dir.join(&filename);

    println!("Tipo de transferencia: {}", tipo_transaccion);
    
    // Crear un nuevo workbook
    let mut workbook = Workbook::new();
    let worksheet = workbook.add_worksheet();
    
    // Crear formatos
    let header_format = Format::new()
        .set_bold()
        .set_background_color(rust_xlsxwriter::Color::Gray)
        .set_align(rust_xlsxwriter::FormatAlign::Center);
    
    let fecha_generacion = Utc::now().format("%d/%m/%Y %H:%M:%S").to_string();
    
    // Escribir encabezados
    worksheet.write_string_with_format(0, 0, "Fecha", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 1, "ID", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 2, "Nombre", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 3, "Apellidos", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 4, "Territorio", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(0, 5, "Líder", &header_format)
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    worksheet.write_string_with_format(
        0,
        6,
        &format!("Total ({}) [{}]", request.moneda, tipo_transaccion),
        &header_format,
    )
        .map_err(|e| format!("Error al escribir encabezado: {}", e))?;
    
    // Escribir datos
    for (i, persona) in datos.iter().enumerate() {
        let row = (i + 1) as u32;
        worksheet.write_string(row, 0, &fecha_generacion)
            .map_err(|e| format!("Error al escribir fecha: {}", e))?;
        worksheet.write_number(row, 1, persona.id as f64)
            .map_err(|e| format!("Error al escribir ID: {}", e))?;
        worksheet.write_string(row, 2, &persona.nombre)
            .map_err(|e| format!("Error al escribir nombre: {}", e))?;
        worksheet.write_string(row, 3, &persona.apellidos)
            .map_err(|e| format!("Error al escribir apellidos: {}", e))?;
        worksheet.write_string(row, 4, &persona.territorio_nombre)
            .map_err(|e| format!("Error al escribir territorio: {}", e))?;
        worksheet.write_string(row, 5, &persona.lider_territorio)
            .map_err(|e| format!("Error al escribir líder: {}", e))?;
        worksheet.write_string(row, 6, &formatear_monto(persona.total, 0))
            .map_err(|e| format!("Error al escribir total: {}", e))?;
    }
    
    // Ajustar ancho de columnas
    worksheet.set_column_width(0, 20.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(1, 8.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(2, 20.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(3, 20.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(4, 25.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(5, 20.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    worksheet.set_column_width(6, 15.0)
        .map_err(|e| format!("Error al ajustar columna: {}", e))?;
    
    // Guardar el archivo
    workbook.save(&filepath)
        .map_err(|e| format!("Error al guardar archivo Excel: {}", e))?;
    
    Ok(filename)
}

fn generar_pdf_personas(
    _app: &AppHandle,
    datos: &[PersonaReporte],
    request: &ReporteRequest,
) -> Result<String, String> {
    let app_dir = get_reportes_dir();
    let timestamp = Utc::now().format("%Y%m%d_%H%M%S");
    let tipo_transaccion = if request.mostrar_codigo_transaccion { "transferencia" } else { "efectivo" };
    let filename = format!("reporte_personas_{}_{}_{}.html", request.moneda, tipo_transaccion, timestamp);
    let filepath = app_dir.join(&filename);

    // Generar HTML que se puede convertir a PDF
    let html_content = generar_html_reporte_personas(datos, request, tipo_transaccion);
    
    fs::write(&filepath, html_content)
        .map_err(|e| format!("Error al escribir archivo HTML: {}", e))?;
    
    Ok(filename)
}

fn generar_html_reporte_personas(datos: &[PersonaReporte], request: &ReporteRequest, tipo_transaccion: &str) -> String {
    let total_general: f64 = datos.iter().map(|p| p.total).sum(); // <-- f64
    let fecha_generacion = Utc::now().format("%d/%m/%Y %H:%M:%S").to_string();
    
    // Agrupar por territorio para mostrar totales por territorio
    let mut totales_por_territorio: std::collections::HashMap<String, f64> = std::collections::HashMap::new(); // <-- f64
    for persona in datos {
        let territorio_key = format!("{} ({})", persona.territorio_nombre, persona.lider_territorio);
        *totales_por_territorio.entry(territorio_key).or_insert(0.0) += persona.total;
    }
    
    let mut html = String::new();
    html.push_str("<!DOCTYPE html>\n");
    html.push_str("<html>\n<head>\n");
    html.push_str("<meta charset='UTF-8'>\n");
    html.push_str("<title>Reporte de Personas</title>\n");
    html.push_str("<style>\n");
    html.push_str("body { font-family: Arial, sans-serif; margin: 20px; }\n");
    html.push_str("h1 { color: #333; text-align: center; }\n");
    html.push_str("table { width: 100%; border-collapse: collapse; margin-top: 20px; }\n");
    html.push_str("th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }\n");
    html.push_str("th { background-color: #f2f2f2; font-weight: bold; }\n");
    html.push_str(".total { font-weight: bold; background-color: #e6f3ff; }\n");
    html.push_str(".territorio-total { font-weight: bold; background-color: #f0f0f0; }\n");
    html.push_str(".header { margin-bottom: 20px; }\n");
    html.push_str("</style>\n");
    html.push_str("</head>\n<body>\n");
    
    html.push_str("<div class='header'>\n");
    html.push_str(&format!("<h1>Reporte de Diezmos por Persona [{}]</h1>\n", tipo_transaccion));
    html.push_str(&format!("<p><strong>Moneda:</strong> {}</p>\n", request.moneda));
    html.push_str(&format!("<p><strong>Período:</strong> {} - {}</p>\n", request.fecha_inicio, request.fecha_fin));
    html.push_str(&format!("<p><strong>Tipo de diezmo:</strong> {}</p>\n", tipo_transaccion));
    html.push_str("</div>\n");
    
    html.push_str("<table>\n");
    html.push_str("<thead>\n<tr>\n");
    html.push_str("<th>Fecha</th>\n");
    html.push_str("<th>ID</th>\n");
    html.push_str("<th>Nombre</th>\n");
    html.push_str("<th>Apellidos</th>\n");
    html.push_str("<th>Territorio</th>\n");
    html.push_str("<th>Líder</th>\n");
    html.push_str(&format!("<th>Total ({}) [{}]</th>\n", request.moneda, tipo_transaccion));
    html.push_str("</tr>\n</thead>\n<tbody>\n");
    
    let mut territorio_actual = String::new();
    for persona in datos {
        let territorio_key = format!("{} ({})", persona.territorio_nombre, persona.lider_territorio);
        
        // Si cambia el territorio, agregar total del territorio anterior
        if !territorio_actual.is_empty() && territorio_actual != territorio_key {
            if let Some(total_territorio) = totales_por_territorio.get(&territorio_actual) {
                html.push_str("<tr class='territorio-total'>\n");
                html.push_str(&format!("<td>{}</td>\n", fecha_generacion));
                html.push_str(&format!("<td colspan='5'><strong>TOTAL TERRITORIO: {}</strong></td>\n", territorio_actual));
                html.push_str(&format!("<td><strong>{}</strong></td>\n", formatear_monto(*total_territorio, 2)));
                html.push_str("</tr>\n");
            }
        }
        
        html.push_str("<tr>\n");
        html.push_str(&format!("<td>{}</td>\n", fecha_generacion));
        html.push_str(&format!("<td>{}</td>\n", persona.id));
        html.push_str(&format!("<td>{}</td>\n", persona.nombre));
        html.push_str(&format!("<td>{}</td>\n", persona.apellidos));
        html.push_str(&format!("<td>{}</td>\n", persona.territorio_nombre));
        html.push_str(&format!("<td>{}</td>\n", persona.lider_territorio));
        html.push_str(&format!("<td>{}</td>\n", formatear_monto(persona.total, 2)));
        html.push_str("</tr>\n");
        
        territorio_actual = territorio_key;
    }
    
    // Agregar total del último territorio
    if !territorio_actual.is_empty() {
        if let Some(total_territorio) = totales_por_territorio.get(&territorio_actual) {
            html.push_str("<tr class='territorio-total'>\n");
            html.push_str(&format!("<td>{}</td>\n", fecha_generacion));
            html.push_str(&format!("<td colspan='5'><strong>TOTAL TERRITORIO: {}</strong></td>\n", territorio_actual));
            html.push_str(&format!("<td><strong>{}</strong></td>\n", formatear_monto(*total_territorio, 2)));
            html.push_str("</tr>\n");
        }
    }
    
    html.push_str("<tr class='total'>\n");
    html.push_str(&format!("<td>{}</td>\n", fecha_generacion));
    html.push_str("<td colspan='5'><strong>TOTAL GENERAL</strong></td>\n");
    html.push_str(&format!("<td><strong>{}</strong></td>\n", formatear_monto(total_general, 2)));
    html.push_str("</tr>\n");
    
    html.push_str("</tbody>\n</table>\n");
    html.push_str("</body>\n</html>");
    
    html
}

#[tauri::command]
pub fn abrir_archivo_reporte(_app: AppHandle, filename: String) -> Result<(), String> {
    let app_dir = get_reportes_dir();
    let filepath = app_dir.join(&filename);
    
    if !filepath.exists() {
        return Err("Archivo no encontrado".to_string());
    }
    
    // En Windows, usar el comando start para abrir el archivo
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        Command::new("cmd")
            .args(&["/C", "start", "", &filepath.to_string_lossy()])
            .spawn()
            .map_err(|e| format!("Error al abrir archivo: {}", e))?;
    }
    
    // En otros sistemas operativos
    #[cfg(not(target_os = "windows"))]
    {
        use std::process::Command;
        Command::new("xdg-open")
            .arg(&filepath)
            .spawn()
            .map_err(|e| format!("Error al abrir archivo: {}", e))?;
    }
    
    Ok(())
}

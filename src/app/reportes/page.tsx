"use client";

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, FileSpreadsheet, FileText, Download } from "lucide-react";

interface Territorio {
  codigo: number;
  nombre: string;
  lider: string;
}

export default function Reportes() {
  const [territorios, setTerritorios] = useState<Territorio[]>([]);
  const [monedas, setMonedas] = useState<string[]>([]);
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [monedaSeleccionada, setMonedaSeleccionada] = useState("");
  const [formatoSeleccionado, setFormatoSeleccionado] = useState("");
  const [tipoReporte, setTipoReporte] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [mostrarCodigoTransaccion, setMostrarCodigoTransaccion] = useState(false);

  useEffect(() => {
    fetchTerritorios();
    fetchMonedas();
    // Establecer fechas por defecto (mes actual)
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    setFechaInicio(firstDay.toISOString().split('T')[0]);
    setFechaFin(lastDay.toISOString().split('T')[0]);
  }, []);

  const fetchTerritorios = async () => {
    try {
      const data = await invoke<Territorio[]>("obtener_territorios");
      setTerritorios(data);
    } catch (error) {
      console.error("Error al obtener territorios:", error);
      toast.error("Error al cargar territorios");
    }
  };

  const fetchMonedas = async () => {
    try {
      // Obtener todas las monedas únicas de la base de datos
      const diezmos = await invoke<any[]>("obtener_diezmos");
      const monedasUnicas = [...new Set(diezmos.map(d => d.moneda))];
      setMonedas(monedasUnicas);
      if (monedasUnicas.length > 0) {
        setMonedaSeleccionada(monedasUnicas[0]);
      }
    } catch (error) {
      console.error("Error al obtener monedas:", error);
      toast.error("Error al cargar monedas");
    }
  };

  const validateForm = () => {
    if (!fechaInicio || !fechaFin) {
      toast.error("Por favor, selecciona ambas fechas");
      return false;
    }
    if (fechaInicio > fechaFin) {
      toast.error("La fecha de inicio debe ser anterior o igual a la fecha de fin");
      return false;
    }
    if (!monedaSeleccionada) {
      toast.error("Por favor, selecciona una moneda");
      return false;
    }
    if (!formatoSeleccionado) {
      toast.error("Por favor, selecciona un formato de reporte");
      return false;
    }
    if (!tipoReporte) {
      toast.error("Por favor, selecciona un tipo de reporte");
      return false;
    }
    return true;
  };

  const generarReporte = async () => {
    if (!validateForm()) return;

    setIsGenerating(true);
    try {
      let filename: string;
      
      if (tipoReporte === "territorios") {
        filename = await invoke<string>("generar_reporte_territorios", {
          request: {
            moneda: monedaSeleccionada,
            fecha_inicio: fechaInicio,
            fecha_fin: fechaFin,
            formato: formatoSeleccionado,
            mostrar_codigo_transaccion: mostrarCodigoTransaccion
          },
        });
      } else if (tipoReporte === "personas") {
        filename = await invoke<string>("generar_reporte_personas", {
          request: {
            moneda: monedaSeleccionada,
            fecha_inicio: fechaInicio,
            fecha_fin: fechaFin,
            formato: formatoSeleccionado,
            mostrar_codigo_transaccion: mostrarCodigoTransaccion
          },
        });
      } else {
        throw new Error("Tipo de reporte no válido");
      }

      toast.success(`Reporte generado exitosamente: ${filename}`);
      
      // Abrir el archivo generado
      await invoke("abrir_archivo_reporte", { filename });
      
    } catch (error) {
      console.error("Error al generar reporte:", error);
      toast.error("Error al generar el reporte");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full h-full p-4 px-40 space-y-6 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Generar Reportes</h1>
          <p className="text-muted-foreground">
            Genera reportes de diezmos por territorio en Excel o PDF
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Configuración del Reporte
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fecha-inicio">Fecha de Inicio</Label>
                <Input
                  id="fecha-inicio"
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fecha-fin">Fecha de Fin</Label>
                <Input
                  id="fecha-fin"
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-between md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tipo-reporte">Tipo de Reporte</Label>
                <Select value={tipoReporte} onValueChange={setTipoReporte}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="territorios">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Por Territorios
                      </div>
                    </SelectItem>
                    <SelectItem value="personas">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Por Personas
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="moneda">Moneda</Label>
                <Select value={monedaSeleccionada} onValueChange={setMonedaSeleccionada}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una moneda" />
                  </SelectTrigger>
                  <SelectContent>
                    {monedas.map((moneda) => (
                      <SelectItem key={moneda} value={moneda}>
                        {moneda}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="mostrarCodigoTransaccion"
                    checked={mostrarCodigoTransaccion}
                    onChange={(e) => setMostrarCodigoTransaccion(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="mostrarCodigoTransaccion">Transferencia</Label>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="formato">Formato del Reporte</Label>
                <Select value={formatoSeleccionado} onValueChange={setFormatoSeleccionado}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un formato" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="excel">
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4" />
                        Excel (.xlsx)
                      </div>
                    </SelectItem>
                    <SelectItem value="pdf">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        PDF (.html)
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button 
              onClick={generarReporte} 
              disabled={isGenerating}
              className="w-full sm:w-auto"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generando reporte...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Generar Reporte
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Información del Reporte</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">¿Qué incluye el reporte?</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  {tipoReporte === "territorios" ? (
                    <>
                      <li>Código y nombre de cada territorio</li>
                      <li>Líder del territorio</li>
                      <li>Total de diezmos recaudados en la moneda seleccionada</li>
                      <li>Total general de todos los territorios</li>
                      <li>Período de fechas especificado</li>
                    </>
                  ) : tipoReporte === "personas" ? (
                    <>
                      <li>Nombre completo de cada persona</li>
                      <li>Territorio al que pertenece</li>
                      <li>Líder del territorio</li>
                      <li>Total de diezmos aportados por cada persona</li>
                      <li>Total por territorio</li>
                      <li>Total general de todas las personas</li>
                      <li>Período de fechas especificado</li>
                    </>
                  ) : (
                    <>
                      <li>Selecciona un tipo de reporte para ver la información</li>
                    </>
                  )}
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Territorios disponibles:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {territorios.map((territorio) => (
                    <div key={territorio.codigo} className="text-sm p-2 bg-muted rounded">
                      <span className="font-medium">{territorio.codigo}</span> - {territorio.nombre}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 
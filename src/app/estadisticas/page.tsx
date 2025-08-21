"use client";

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface TotalPorMes {
  mes: string; // YYYY-MM
  moneda: string;
  total: number;
}

interface TotalPorTerritorio {
  territorio: string;
  moneda: string;
  total: number;
}

export default function Estadisticas() {
  const [totalPorMes, setTotalPorMes] = useState<TotalPorMes[]>([]);
  const [totalPorTerritorio, setTotalPorTerritorio] = useState<TotalPorTerritorio[]>([]);
  const [fechaInicio, setFechaInicio] = useState("2025-01-01");
  const [fechaFin, setFechaFin] = useState("2025-12-31");

  useEffect(() => {
    if (!validateDates()) return;
    fetchTotalPorMes();
    fetchTotalPorTerritorio();
  }, [fechaInicio, fechaFin]);

  const validateDates = () => {
    if (!fechaInicio || !fechaFin) {
      toast.error("Por favor, selecciona ambas fechas");
      return false;
    }
    if (fechaInicio > fechaFin) {
      toast.error("La fecha de inicio debe ser anterior o igual a la fecha de fin");
      return false;
    }
    return true;
  };

  const fetchTotalPorMes = async () => {
    try {
      const data = await invoke<TotalPorMes[]>("diezmo_total_por_mes", {
        fechaInicio,
        fechaFin,
      });
      setTotalPorMes(data);
    } catch (error) {
      console.error("Error al obtener total por mes:", error);
      toast.error("Error al cargar estadísticas por mes");
    }
  };

  const fetchTotalPorTerritorio = async () => {
    try {
      const data = await invoke<TotalPorTerritorio[]>("diezmo_total_por_territorio", {
        fechaInicio,
        fechaFin,
      });
      setTotalPorTerritorio(data);
      console.log(data);
    } catch (error) {
      console.error("Error al obtener total por territorio:", error);
      toast.error("Error al cargar estadísticas por territorio");
    }
  };

  // Generador de colores contrastantes para cualquier cantidad de monedas
  function generateColor(index: number, total: number, alpha: number = 1) {
    // Hue espaciado uniformemente, saturación y luminosidad fijas para buen contraste
    const hue = Math.round((360 * index) / total);
    return `hsl(${hue}, 65%, 55%, ${alpha})`;
  }

  // Chart data for total por mes
  const meses = [...new Set(totalPorMes.map((item) => item.mes))].sort();
  const monedas = [...new Set(totalPorMes.map((item) => item.moneda))];
  const mesChartData = {
    labels: meses,
    datasets: monedas.map((moneda, i) => ({
      label: moneda,
      data: meses.map((mes) => {
        const item = totalPorMes.find((m) => m.mes === mes && m.moneda === moneda);
        return item ? item.total : 0;
      }),
      backgroundColor: generateColor(i, monedas.length, 0.5),
      borderColor: generateColor(i, monedas.length, 1),
      borderWidth: 1,
    })),
  };

  // Chart data for total por territorio
  const territorios = [...new Set(totalPorTerritorio.map((item) => item.territorio))].sort();
  const territorioChartData = {
    labels: territorios,
    datasets: monedas.map((moneda, i) => ({
      label: moneda,
      data: territorios.map((territorio) => {
        const item = totalPorTerritorio.find((t) => t.territorio === territorio && t.moneda === moneda);
        return item ? item.total : 0;
      }),
      backgroundColor: generateColor(i, monedas.length, 0.5),
      borderColor: generateColor(i, monedas.length, 1),
      borderWidth: 1,
    })),
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "", // Set dynamically in TabsContent
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Total (Monto)",
        },
      },
      x: {
        title: {
          display: true,
          text: "", // Set dynamically in TabsContent
        },
      },
    },
  };

  return (
    <div className="h-full w-full flex-col px-40 py-2 gap-2 overflow-hidden">
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            placeholder="Fecha de inicio"
          />
          <Input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            placeholder="Fecha de fin"
          />
        </div>
        <Tabs defaultValue="por-mes" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="por-mes">Por Mes</TabsTrigger>
            <TabsTrigger value="por-territorio">Por Territorio</TabsTrigger>
          </TabsList>
          <TabsContent value="por-mes">
            <Card>
              <CardHeader>
                <CardTitle>Diezmos Totales por Mes</CardTitle>
              </CardHeader>
              <CardContent>
                {totalPorMes.length > 0 ? (
                  <Bar
                    data={mesChartData}
                    options={{
                      ...chartOptions,
                      plugins: {
                        ...chartOptions.plugins,
                        title: { ...chartOptions.plugins.title, text: "Diezmos por Mes" },
                      },
                      scales: {
                        ...chartOptions.scales,
                        x: { ...chartOptions.scales.x, title: { ...chartOptions.scales.x.title, text: "Mes" } },
                      },
                    }}
                  />
                ) : (
                  <div className="text-center text-gray-500">
                    No hay datos disponibles para el rango de fechas seleccionado
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="por-territorio">
            <Card>
              <CardHeader>
                <CardTitle>Diezmos Totales por Territorio</CardTitle>
              </CardHeader>
              <CardContent>
                {totalPorTerritorio.length > 0 ? (
                  <Bar
                    data={territorioChartData}
                    options={{
                      ...chartOptions,
                      plugins: {
                        ...chartOptions.plugins,
                        title: { ...chartOptions.plugins.title, text: "Diezmos por Territorio" },
                      },
                      scales: {
                        ...chartOptions.scales,
                        x: { ...chartOptions.scales.x, title: { ...chartOptions.scales.x.title, text: "Territorio" } },
                      },
                    }}
                  />
                ) : (
                  <div className="text-center text-gray-500">
                    No hay datos disponibles para el rango de fechas seleccionado
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bar } from "react-chartjs-2";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatearDinero } from "@/lib/format";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  TooltipItem,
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

const formatearFechaISO = (fecha: Date) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

// Últimos 12 meses naturales, incluyendo el mes actual
const obtenerRangoUltimos12Meses = () => {
  const hoy = new Date();
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth() - 11, 1);
  const fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
  return {
    fechaInicio: formatearFechaISO(inicio),
    fechaFin: formatearFechaISO(fin),
  };
};

export default function Estadisticas() {
  const [totalPorMes, setTotalPorMes] = useState<TotalPorMes[]>([]);
  const [totalPorTerritorio, setTotalPorTerritorio] = useState<TotalPorTerritorio[]>([]);
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [rangoInicializado, setRangoInicializado] = useState(false);
  const [filtroTransferencia, setFiltroTransferencia] = useState("todos"); // "todos", "transferencias", "noTransferencias"

  // Inicializar en el cliente para evitar diferencias de fecha entre el build y la ejecución
  useEffect(() => {
    const rango = obtenerRangoUltimos12Meses();
    setFechaInicio(rango.fechaInicio);
    setFechaFin(rango.fechaFin);
    setRangoInicializado(true);
  }, []);

  useEffect(() => {
    if (!rangoInicializado) return;
    if (!validateDates()) return;
    fetchEstadisticas();
  }, [fechaInicio, fechaFin, filtroTransferencia, rangoInicializado]);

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

  const fetchEstadisticas = async () => {
    let filtro: boolean | null = null;
    if (filtroTransferencia === "transferencias") {
      filtro = true;
    } else if (filtroTransferencia === "noTransferencias") {
      filtro = false;
    }

    try {
      const [dataMes, dataTerritorio] = await Promise.all([
        invoke<TotalPorMes[]>("diezmo_total_por_mes", {
          fechaInicio,
          fechaFin,
          filtroTransferencia: filtro,
        }),
        invoke<TotalPorTerritorio[]>("diezmo_total_por_territorio", {
          fechaInicio,
          fechaFin,
          filtroTransferencia: filtro,
        }),
      ]);
      setTotalPorMes(dataMes);
      setTotalPorTerritorio(dataTerritorio);
    } catch (error) {
      console.error("Error al obtener estadísticas:", error);
      toast.error("Error al cargar las estadísticas");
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
      tooltip: {
        callbacks: {
          label: (context: TooltipItem<"bar">) =>
            `${context.dataset.label ?? ""}: ${formatearDinero(context.parsed.y ?? 0)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value: string | number) => formatearDinero(Number(value)),
        },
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
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fecha-inicio">Fecha de Inicio</Label>
            <Input
              id="fecha-inicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              placeholder="Fecha de inicio"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fecha-fin">Fecha de Fin</Label>
            <Input
              id="fecha-fin"
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              placeholder="Fecha de fin"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Tipo de Diezmo</Label>
            <ToggleGroup
              className={"w-120"}
              type="single"
              value={filtroTransferencia}
              onValueChange={(value) => {
                if (value) setFiltroTransferencia(value);
              }}
              aria-label="Filtrar por tipo de diezmo"
            >
              <ToggleGroupItem value="todos" aria-label="Ver todos">Todos</ToggleGroupItem>
              <ToggleGroupItem value="transferencias" aria-label="Solo transferencias">Transferencias</ToggleGroupItem>
              <ToggleGroupItem value="noTransferencias" aria-label="Solo no transferencias">No Transferencias</ToggleGroupItem>
            </ToggleGroup>
          </div>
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
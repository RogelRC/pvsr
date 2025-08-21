"use client";

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Debug() {
  const [debugInfo, setDebugInfo] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const runDebug = async () => {
    setIsLoading(true);
    try {
      const info = await invoke<string>("debug_usuarios");
      setDebugInfo(info);
      toast.success("Debug completado");
    } catch (error) {
      console.error("Error en debug:", error);
      toast.error("Error al ejecutar debug");
      setDebugInfo(`Error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Debug - Base de Datos</h1>
          <p className="text-muted-foreground">
            Información de depuración de la base de datos
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información de Debug</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={runDebug} disabled={isLoading}>
            {isLoading ? "Ejecutando..." : "Ejecutar Debug"}
          </Button>
          
          {debugInfo && (
            <div className="mt-4">
              <h3 className="font-semibold mb-2">Resultado:</h3>
              <pre className="bg-muted p-4 rounded-md text-sm overflow-auto max-h-96">
                {debugInfo}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 
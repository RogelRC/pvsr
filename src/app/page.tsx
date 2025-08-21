import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet, BarChart3, Users, MapPin } from "lucide-react";

export default function Home() {
  return (
    <div 
      className="flex-1 w-full relative"
      style={{
        backgroundImage: 'url(/background.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        minHeight: 'calc(100vh - 80px)', // Restar altura del header
      }}
    >
      {/* Overlay con opacidad del 50% */}
      <div 
        className="absolute inset-0 bg-black opacity-50"
        style={{ zIndex: 0 }}
      />
      
      {/* Contenido con z-index mayor para estar por encima del overlay */}
      <div className="relative z-10 container mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Sistema de Diezmos PVSR</h1>
        <p className="text-xl text-muted-foreground">
          Gestión integral de diezmos por territorios
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuarios</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">Gestión</p>
            <p className="text-xs text-muted-foreground">
              Administrar miembros
            </p>
            <Link href="/usuarios">
              <Button variant="outline" size="sm" className="mt-2">
                Ver Usuarios
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Diezmos</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">Registro</p>
            <p className="text-xs text-muted-foreground">
              Gestionar diezmos
            </p>
            <Link href="/diezmos">
              <Button variant="outline" size="sm" className="mt-2">
                Ver Diezmos
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Territorios</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">Organización</p>
            <p className="text-xs text-muted-foreground">
              Administrar territorios
            </p>
            <Link href="/territorios">
              <Button variant="outline" size="sm" className="mt-2">
                Ver Territorios
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reportes</CardTitle>
            <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">Generar</p>
                         <p className="text-xs text-muted-foreground">
               Excel y PDF
             </p>
            <Link href="/reportes">
              <Button variant="outline" size="sm" className="mt-2">
                Crear Reporte
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Acceso Rápido a Reportes</CardTitle>
        </CardHeader>
        <CardContent>
                     <p className="text-muted-foreground mb-4">
             Genera reportes detallados de diezmos por territorio en formato Excel o PDF. 
             Selecciona el período, la moneda y el formato deseado.
           </p>
          <Link href="/reportes">
            <Button className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Ir a Reportes
            </Button>
          </Link>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

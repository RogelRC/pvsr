"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Ellipsis, ListFilter, Plus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { invoke } from "@tauri-apps/api/core";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Territorios() {
  const [codigo, setCodigo] = useState("");
  const [territorio, setTerritorio] = useState("");
  const [lider, setLider] = useState("");
  const [zonas, setZonas] = useState<any[]>([]);
  const [editZona, setEditZona] = useState<any | null>(null); // State for editing a territory
  const [searchTable, setSearchTable] = useState("");

  useEffect(() => {
    invoke<any[]>("obtener_territorios")
      .then((data) => {
        setZonas(data);
      })
      .catch((error) => {
        console.error("Error al obtener territorios:", error);
        toast.error("Error al cargar los territorios");
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await invoke("crear_territorio", {
        territorio: {
          codigo: parseInt(codigo),
          nombre: territorio,
          lider: lider,
        },
      });
      setZonas([...zonas, { codigo: parseInt(codigo), nombre: territorio, lider }]);
      setCodigo("");
      setTerritorio("");
      setLider("");
      toast.success("Territorio creado correctamente");
    } catch (error) {
      console.error("Error al crear territorio:", error);
      toast.error(String(error));
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editZona) return;
    try {
      await invoke("modificar_territorio", {
        codigoAnterior: editZona.codigo, // Changed from codigo_anterior to codigoAnterior
        territorio: {
          codigo: parseInt(codigo),
          nombre: territorio,
          lider: lider,
        },
      });
      setZonas(
        zonas.map((zona) =>
          zona.codigo === editZona.codigo
            ? { codigo: parseInt(codigo), nombre: territorio, lider }
            : zona
        )
      );
      setEditZona(null);
      setCodigo("");
      setTerritorio("");
      setLider("");
      toast.success("Territorio modificado correctamente");
    } catch (error) {
      console.error("Error al modificar territorio:", error);
      toast.error(String(error));
    }
  };

  const handleDelete = async (codigo: number) => {
    try {
      await invoke("eliminar_territorio", { codigo });
      setZonas(zonas.filter((zona) => zona.codigo !== codigo));
      toast.success("Territorio eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar territorio:", error);
      toast.error(String(error));
    }
  };

  const openEditDialog = (zona: any) => {
    setEditZona(zona);
    setCodigo(zona.codigo.toString());
    setTerritorio(zona.nombre);
    setLider(zona.lider);
  };

  // Filtrado de territorios basado en la búsqueda
  const filteredZonas = zonas.filter((zona) => {
    if (!searchTable) return true;
    const searchTerm = searchTable.toLowerCase();
    return (
      zona.codigo.toString().includes(searchTerm) ||
      zona.nombre.toLowerCase().includes(searchTerm) ||
      zona.lider.toLowerCase().includes(searchTerm)
    );
  });

  return (
    <div className="h-full w-full flex-col px-40 py-2 gap-2 overflow-hidden">
      <div className="flex flex-col h-full w-full gap-2">
        <div className="flex w-full h-fit gap-2">
          <div className="flex gap-2 flex-1">
            <Input 
              type="text" 
              placeholder="Buscar territorio..." 
              value={searchTable}
              onChange={(e) => setSearchTable(e.target.value)}
              className="flex-1"
            />
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Nuevo territorio</DialogTitle>
                </DialogHeader>
                <Input
                  type="number"
                  placeholder="Código"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                />
                <Input
                  type="text"
                  placeholder="Nombre del territorio"
                  value={territorio}
                  onChange={(e) => setTerritorio(e.target.value)}
                />
                <Input
                  type="text"
                  placeholder="Nombre del líder"
                  value={lider}
                  onChange={(e) => setLider(e.target.value)}
                />
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancelar</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button type="submit">Guardar</Button>
                  </DialogClose>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <Table>
          <TableCaption>Lista de territorios.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Código</TableHead>
              <TableHead>Territorio</TableHead>
              <TableHead>Líder</TableHead>
              <TableHead className="w-20 justify-end"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredZonas.map((zona: any) => (
              <TableRow key={zona.codigo}>
                <TableCell className="font-medium">{zona.codigo}</TableCell>
                <TableCell>{zona.nombre}</TableCell>
                <TableCell>{zona.lider}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost">
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="start">
                      <DropdownMenuGroup>
                        <Dialog>
                          <DialogTrigger asChild>
                            <DropdownMenuItem
                              onSelect={(e) => e.preventDefault()}
                              onClick={() => openEditDialog(zona)}
                            >
                              Editar
                            </DropdownMenuItem>
                          </DialogTrigger>
                          <DialogContent>
                            <form className="flex flex-col gap-2" onSubmit={handleEdit}>
                              <DialogHeader>
                                <DialogTitle>Editar territorio</DialogTitle>
                              </DialogHeader>
                              <Input
                                type="number"
                                placeholder="Código"
                                value={codigo}
                                onChange={(e) => setCodigo(e.target.value)}
                              />
                              <Input
                                type="text"
                                placeholder="Nombre del territorio"
                                value={territorio}
                                onChange={(e) => setTerritorio(e.target.value)}
                              />
                              <Input
                                type="text"
                                placeholder="Nombre del líder"
                                value={lider}
                                onChange={(e) => setLider(e.target.value)}
                              />
                              <DialogFooter>
                                <DialogClose asChild>
                                  <Button variant="outline">Cancelar</Button>
                                </DialogClose>
                                <DialogClose asChild>
                                  <Button type="submit">Guardar</Button>
                                </DialogClose>
                              </DialogFooter>
                            </form>
                          </DialogContent>
                        </Dialog>
                        <DropdownMenuItem onClick={() => handleDelete(zona.codigo)}>
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Ellipsis, Plus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { invoke } from "@tauri-apps/api/core";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useEffect, useState, useRef } from "react";
import { Check, ChevronsUpDown, ListFilter } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"


interface Diezmo {
  id: number;
  monto: number;
  moneda: string;
  fecha: string;
  usuario: number;
  nombre_usuario: string;
  codigo_transaccion?: string;
  numero_telefono?: string;
}

interface Usuario {
  id: number;
  nombre: string;
  apellidos: string;
  carnet_identidad: string;
  territorio: number;
  nombre_usuario: string; // Concatenated nombre + apellidos
  nombre_territorio: string; // From territorios.nombre
  lider_territorio: string; // From territorios.lider
}

interface Territorio {
  codigo: number;
  nombre: string;
  lider: string;
}

export default function Diezmos() {
  const [monto, setMonto] = useState("");
  const [moneda, setMoneda] = useState("");
  const [fecha, setFecha] = useState("");
  const [usuario, setUsuario] = useState("");
  const [searchUsuario, setSearchUsuario] = useState("");
  const [mostrarCodigoTransaccion, setMostrarCodigoTransaccion] = useState(false);
  const [codigoTransaccion, setCodigoTransaccion] = useState("");
  const [numeroTelefono, setNumeroTelefono] = useState("");
  const [searchTable, setSearchTable] = useState("");
  const [filterId, setFilterId] = useState("");
  const [filterNombre, setFilterNombre] = useState("");
  const [filterApellidos, setFilterApellidos] = useState("");
  const [filterTerritorio, setFilterTerritorio] = useState("");
  const [filterDiezmoId, setFilterDiezmoId] = useState("");
  const [filterDiezmoMonto, setFilterDiezmoMonto] = useState("");
  const [filterDiezmoMoneda, setFilterDiezmoMoneda] = useState("");
  const [filterDiezmoFecha, setFilterDiezmoFecha] = useState("");
  const [filterDiezmoUsuario, setFilterDiezmoUsuario] = useState("");
  const [filterDiezmoCodigoTransaccion, setFilterDiezmoCodigoTransaccion] = useState("");
  const [filterDiezmoTelefono, setFilterDiezmoTelefono] = useState("");
  const [diezmos, setDiezmos] = useState<Diezmo[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [territorios, setTerritorios] = useState<Territorio[]>([]);
  const [editDiezmo, setEditDiezmo] = useState<Diezmo | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [paginaUsuarios, setPaginaUsuarios] = useState(1);
  const [openMoneda, setOpenMoneda] = useState(false);
  const [openMonedaEdit, setOpenMonedaEdit] = useState(false);
  const [searchMoneda, setSearchMoneda] = useState("");
  const [searchMonedaEdit, setSearchMonedaEdit] = useState("");
  const DIEZMOS_POR_PAGINA = 50;
  const USUARIOS_POR_PAGINA = 20;

  useEffect(() => {
    fetchDiezmos();
    fetchUsuarios();
    fetchTerritorios();
  }, []);

  // Recargar usuarios cuando se carguen los territorios para incluir información del líder
  useEffect(() => {
    if (territorios.length > 0) {
      fetchUsuarios();
    }
  }, [territorios]);

  // Resetear página de usuarios cuando cambien los filtros
  useEffect(() => {
    setPaginaUsuarios(1);
  }, [filterId, filterNombre, filterApellidos, filterTerritorio]);

  // Resetear página de diezmos cuando cambien los filtros
  useEffect(() => {
    setPaginaActual(1);
  }, [filterDiezmoId, filterDiezmoMonto, filterDiezmoMoneda, filterDiezmoFecha, filterDiezmoUsuario, filterDiezmoCodigoTransaccion, filterDiezmoTelefono, searchTable]);

  const fetchDiezmos = async () => {
    try {
      const data = await invoke<Diezmo[]>("obtener_diezmos");
      setDiezmos(data);
    } catch (error) {
      console.error("Error al obtener diezmos:", error);
      toast.error("Error al cargar los diezmos");
    }
  };

  const fetchUsuarios = async () => {
    try {
      const data = await invoke<Usuario[]>("obtener_usuarios");
      const mappedUsuarios = data.map((u) => {
        const territorio = territorios.find((t) => t.codigo === u.territorio);
        return {
          id: u.id!,
          nombre: u.nombre,
          apellidos: u.apellidos,
          carnet_identidad: u.carnet_identidad,
          territorio: u.territorio,
          nombre_usuario: `${u.nombre} ${u.apellidos || ""}`.trim(),
          nombre_territorio: territorio?.nombre || u.territorio.toString(),
          lider_territorio: territorio?.lider || "",
        };
      });

      console.log(mappedUsuarios);

      setUsuarios(mappedUsuarios);
    } catch (error) {
      console.error("Error al obtener usuarios:", error);
      toast.error("Error al cargar los usuarios");
    }
  };

  const fetchTerritorios = async () => {
    try {
      const data = await invoke<Territorio[]>("obtener_territorios");
      setTerritorios(data);
    } catch (error) {
      console.error("Error al obtener territorios:", error);
      toast.error("Error al cargar los territorios");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usuarios.length === 0) {
      toast.error("No hay usuarios disponibles. Crea un usuario primero.");
      return;
    }
    if (!validateForm()) return;
    try {
      await invoke("crear_diezmo", {
        diezmo: {
          monto: parseInt(monto),
          moneda,
          fecha,
          usuario: parseInt(usuario),
          codigo_transaccion: mostrarCodigoTransaccion ? codigoTransaccion || "missing" : null,
          numero_telefono: mostrarCodigoTransaccion ? numeroTelefono || "missing": null
        },
      });
      await fetchDiezmos();
      resetForm();
      toast.success("Diezmo creado correctamente");
    } catch (error) {
      console.error("Error al crear diezmo:", error);
      toast.error(String(error));
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDiezmo || usuarios.length === 0) {
      toast.error("No hay usuarios disponibles o no se seleccionó un diezmo.");
      return;
    }
    if (!validateForm()) return;
    try {
      await invoke("modificar_diezmo", {
        diezmo: {
          id: editDiezmo.id,
          monto: parseInt(monto),
          moneda,
          fecha,
          usuario: parseInt(usuario),
          codigo_transaccion: mostrarCodigoTransaccion ? codigoTransaccion : null,
        },
      });
      await fetchDiezmos();
      setEditDiezmo(null);
      resetForm();
      toast.success("Diezmo modificado correctamente");
    } catch (error) {
      console.error("Error al modificar diezmo:", error);
      toast.error(String(error));
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este diezmo?")) return;
    try {
      await invoke("eliminar_diezmo", { id });
      await fetchDiezmos();
      toast.success("Diezmo eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar diezmo:", error);
      toast.error(String(error));
    }
  };

  const openEditDialog = (diezmo: Diezmo) => {
    setEditDiezmo(diezmo);
    setMonto(diezmo.monto.toString());
    setMoneda(diezmo.moneda);
    setFecha(diezmo.fecha);
    setUsuario(diezmo.usuario.toString());
    setMostrarCodigoTransaccion(!!diezmo.codigo_transaccion);
    setCodigoTransaccion(diezmo.codigo_transaccion || "");
    setOpenMonedaEdit(false);
    setSearchMonedaEdit("");
    // No resetear los filtros ni las páginas al editar para mantener el estado actual
  };

  const validateForm = () => {
    if (!monto || isNaN(parseInt(monto)) || parseInt(monto) <= 0) {
      toast.error("El monto debe ser un número válido mayor que 0");
      return false;
    }
    if (!moneda) {
      toast.error("La moneda es obligatoria");
      return false;
    }
    if (!fecha) {
      toast.error("La fecha es obligatoria");
      return false;
    }
    if (!usuario || isNaN(parseInt(usuario))) {
      toast.error("El usuario es obligatorio");
      return false;
    }
    return true;
  };

  const resetForm = () => {
    setMonto("");
    setMoneda("");
    setFecha("");
    setUsuario("");
    setMostrarCodigoTransaccion(false);
    setCodigoTransaccion("");
    setPaginaUsuarios(1);
    setFilterId("");
    setFilterNombre("");
    setFilterApellidos("");
    setFilterTerritorio("");
    setOpenMoneda(false);
    setSearchMoneda("");
    resetDiezmoFilters();
  };

  const resetDiezmoFilters = () => {
    setFilterDiezmoId("");
    setFilterDiezmoMonto("");
    setFilterDiezmoMoneda("");
    setFilterDiezmoFecha("");
    setFilterDiezmoUsuario("");
    setFilterDiezmoCodigoTransaccion("");
    setFilterDiezmoTelefono("");
    setSearchTable("");
    setPaginaActual(1);
  };

  // Funciones para hold to scroll
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startHoldScroll = (direction: 'next' | 'prev') => {
    // Limpiar cualquier intervalo existente
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
    }
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
    }

    // Después de 500ms, comenzar a cambiar páginas automáticamente
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        setPaginaActual((currentPage) => {
          if (direction === 'next') {
            return Math.min(totalPaginas, currentPage + 1);
          } else {
            return Math.max(1, currentPage - 1);
          }
        });
      }, 100); // Cambiar página cada 100ms
    }, 500);
  };

  const stopHoldScroll = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
  };

  // Limpiar intervalos cuando el componente se desmonte
  useEffect(() => {
    return () => {
      stopHoldScroll();
    };
  }, []);

  // Obtener monedas únicas de los diezmos existentes
  const monedasUnicas = Array.from(new Set(diezmos.map(d => d.moneda))).sort();

  // Filtrado avanzado de usuarios para el Select
  const filteredUsuarios = usuarios.filter((u) => {
    const matchId = filterId ? u.id.toString().includes(filterId) : true;
    const matchNombre = filterNombre ? u.nombre.toLowerCase().includes(filterNombre.toLowerCase()) : true;
    const matchApellidos = filterApellidos ? u.apellidos.toLowerCase().includes(filterApellidos.toLowerCase()) : true;
    const matchTerritorio = filterTerritorio ?
      u.territorio.toString().includes(filterTerritorio) ||
      u.nombre_territorio.toLowerCase().includes(filterTerritorio.toLowerCase()) ||
      u.lider_territorio.toLowerCase().includes(filterTerritorio.toLowerCase()) : true;
    return matchId && matchNombre && matchApellidos && matchTerritorio;
  });

  // Paginación de usuarios para el Select
  const totalPaginasUsuarios = Math.ceil(filteredUsuarios.length / USUARIOS_POR_PAGINA);
  const usuariosPagina = filteredUsuarios.slice(
    (paginaUsuarios - 1) * USUARIOS_POR_PAGINA,
    paginaUsuarios * USUARIOS_POR_PAGINA
  );

  // Filtrado avanzado de diezmos
  const filteredDiezmos = diezmos.filter((d) => {
    const matchId = filterDiezmoId ? d.id.toString().includes(filterDiezmoId) : true;
    const matchMonto = filterDiezmoMonto ? d.monto.toString().includes(filterDiezmoMonto) : true;
    const matchMoneda = filterDiezmoMoneda ? d.moneda.toLowerCase().includes(filterDiezmoMoneda.toLowerCase()) : true;
    const matchFecha = filterDiezmoFecha ? d.fecha.toLowerCase().includes(filterDiezmoFecha.toLowerCase()) : true;
    const matchUsuario = filterDiezmoUsuario ? d.nombre_usuario.toLowerCase().includes(filterDiezmoUsuario.toLowerCase()) : true;
    const matchCodigoTransaccion = filterDiezmoCodigoTransaccion ?
      (d.codigo_transaccion ? d.codigo_transaccion.toLowerCase().includes(filterDiezmoCodigoTransaccion.toLowerCase()) : false) :
      true;
    const matchTelefono = filterDiezmoTelefono ?
      (d.numero_telefono ? d.numero_telefono.toLowerCase().includes(filterDiezmoTelefono.toLowerCase()) : false) :
      true;
    const matchSearch = searchTable ? [
      d.id.toString(),
      d.monto.toString(),
      d.moneda,
      d.fecha,
      d.nombre_usuario,
      d.numero_telefono || ''
    ].some((field) => field.toLowerCase().includes(searchTable.toLowerCase())) : true;
    return matchId && matchMonto && matchMoneda && matchFecha && matchUsuario && matchCodigoTransaccion && matchTelefono && matchSearch;
  });

  const totalPaginas = Math.ceil(filteredDiezmos.length / DIEZMOS_POR_PAGINA);
  const diezmosPagina = filteredDiezmos.slice(
    (paginaActual - 1) * DIEZMOS_POR_PAGINA,
    paginaActual * DIEZMOS_POR_PAGINA
  );

  return (
    <div className="h-full w-full flex-col px-40 py-2 gap-2 overflow-hidden">
      <div className="flex flex-col h-full w-full gap-2">
        <div className="flex w-full h-fit gap-2">
          <div className="flex gap-2 flex-1">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline"><ListFilter /></Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <h4 className="leading-none font-medium">Filtros de Diezmos</h4>
                    <p className="text-muted-foreground text-sm">
                      Filtra para buscar un diezmo de manera más específica.
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoId">ID</Label>
                      <Input
                        id="filterDiezmoId"
                        value={filterDiezmoId}
                        onChange={e => setFilterDiezmoId(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoMonto">Monto</Label>
                      <Input
                        id="filterDiezmoMonto"
                        value={filterDiezmoMonto}
                        onChange={e => setFilterDiezmoMonto(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoMoneda">Moneda</Label>
                      <Input
                        id="filterDiezmoMoneda"
                        value={filterDiezmoMoneda}
                        onChange={e => setFilterDiezmoMoneda(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoFecha">Fecha</Label>
                      <Input
                        id="filterDiezmoFecha"
                        type="date"
                        value={filterDiezmoFecha}
                        onChange={e => setFilterDiezmoFecha(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoUsuario">Usuario</Label>
                      <Input
                        id="filterDiezmoUsuario"
                        value={filterDiezmoUsuario}
                        onChange={e => setFilterDiezmoUsuario(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoCodigoTransaccion">Código Trans.</Label>
                      <Input
                        id="filterDiezmoCodigoTransaccion"
                        value={filterDiezmoCodigoTransaccion}
                        onChange={e => setFilterDiezmoCodigoTransaccion(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterDiezmoTelefono">Teléfono</Label>
                      <Input
                        id="filterDiezmoTelefono"
                        value={filterDiezmoTelefono}
                        onChange={e => setFilterDiezmoTelefono(e.target.value)}
                        className="col-span-2 h-8"
                        placeholder="Filtrar por teléfono"
                      />
                    </div>
                  </div>

                </div>
              </PopoverContent>
            </Popover>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[80vh] overflow-y-auto">
              <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Nuevo diezmo</DialogTitle>
                </DialogHeader>
                <Input
                  type="number"
                  placeholder="Monto *"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                />
                <Popover open={openMoneda} onOpenChange={setOpenMoneda}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={openMoneda}
                      className="w-full justify-between"
                    >
                      {moneda || "Seleccionar moneda..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0">
                    <Command>
                      <CommandInput
                        placeholder="Buscar moneda..."
                        value={searchMoneda}
                        onValueChange={setSearchMoneda}
                      />
                      <CommandList>
                        <CommandEmpty>
                          <div className="flex flex-col gap-2 p-2">
                            <p className="text-sm text-muted-foreground">No se encontró moneda.</p>
                            {searchMoneda && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setMoneda(searchMoneda);
                                  setSearchMoneda("");
                                  setOpenMoneda(false);
                                }}
                              >
                                Usar "{searchMoneda}" como nueva moneda
                              </Button>
                            )}
                          </div>
                        </CommandEmpty>
                        <CommandGroup>
                          {monedasUnicas
                            .filter(monedaItem =>
                              monedaItem.toLowerCase().includes(searchMoneda.toLowerCase())
                            )
                            .map((monedaItem) => (
                              <CommandItem
                                key={monedaItem}
                                value={monedaItem}
                                onSelect={(currentValue) => {
                                  setMoneda(currentValue);
                                  setSearchMoneda("");
                                  setOpenMoneda(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    moneda === monedaItem ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {monedaItem}
                              </CommandItem>
                            ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <Input
                  type="date"
                  placeholder="Fecha *"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                />
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="mostrarCodigoTransaccion"
                    checked={mostrarCodigoTransaccion}
                    onChange={(e) => setMostrarCodigoTransaccion(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="mostrarCodigoTransaccion">Incluir código de transacción</Label>
                </div>
                {mostrarCodigoTransaccion && (
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      placeholder="Código de transacción"
                      value={codigoTransaccion}
                      onChange={(e) => setCodigoTransaccion(e.target.value)}
                    />
                    <Input
                      type="text"
                      placeholder="Número de teléfono"
                      value={numeroTelefono}
                      onChange={(e) => setNumeroTelefono(e.target.value)}
                    />
                  </div>

                )}
                <div className="flex gap-2">
                  <Select value={usuario} onValueChange={setUsuario}>
                    <SelectTrigger>
                      <SelectValue placeholder="Usuario *" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 overflow-y-auto">
                      {usuariosPagina.length > 0 ? (
                        <>
                          {usuariosPagina.map((u) => (
                            <SelectItem key={u.id} value={u.id.toString()} className="whitespace-normal">
                              <div className="flex flex-col">
                                <span className="font-medium">{u.nombre_usuario}</span>
                                <span className="text-xs text-muted-foreground">ID: {u.id} • {u.nombre_territorio}</span>
                              </div>
                            </SelectItem>
                          ))}
                          {totalPaginasUsuarios > 1 && (
                            <div className="flex justify-center items-center gap-2 p-2 border-t">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setPaginaUsuarios((p) => Math.max(1, p - 1));
                                }}
                                disabled={paginaUsuarios === 1}
                                className="h-6 px-2 text-xs"
                              >
                                ←
                              </Button>
                              <span className="text-xs">
                                {paginaUsuarios} de {totalPaginasUsuarios}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setPaginaUsuarios((p) => Math.min(totalPaginasUsuarios, p + 1));
                                }}
                                disabled={paginaUsuarios === totalPaginasUsuarios}
                                className="h-6 px-2 text-xs"
                              >
                                →
                              </Button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="px-4 py-2 text-sm text-gray-500">
                          No se encontraron usuarios
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline"><ListFilter /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80">
                      <div className="grid gap-4">
                        <div className="space-y-2">
                          <h4 className="leading-none font-medium">Filtros</h4>
                          <p className="text-muted-foreground text-sm">
                            Filtra para buscar un usuario de manera mas especifica.
                          </p>
                        </div>
                        <div className="grid gap-2">
                          <div className="grid grid-cols-3 items-center gap-4">
                            <Label htmlFor="filterId">ID</Label>
                            <Input
                              id="filterId"
                              value={filterId}
                              onChange={e => setFilterId(e.target.value)}
                              className="col-span-2 h-8"
                            />
                          </div>
                          <div className="grid grid-cols-3 items-center gap-4">
                            <Label htmlFor="filterNombre">Nombre</Label>
                            <Input
                              id="filterNombre"
                              value={filterNombre}
                              onChange={e => setFilterNombre(e.target.value)}
                              className="col-span-2 h-8"
                            />
                          </div>
                          <div className="grid grid-cols-3 items-center gap-4">
                            <Label htmlFor="filterApellidos">Apellidos</Label>
                            <Input
                              id="filterApellidos"
                              value={filterApellidos}
                              onChange={e => setFilterApellidos(e.target.value)}
                              className="col-span-2 h-8"
                            />
                          </div>
                          <div className="grid grid-cols-3 items-center gap-4">
                            <Label htmlFor="filterTerritorio">Territorio</Label>
                            <Input
                              id="filterTerritorio"
                              placeholder="ID, nombre o líder del territorio"
                              value={filterTerritorio}
                              onChange={e => setFilterTerritorio(e.target.value)}
                              className="col-span-2 h-8"
                            />
                          </div>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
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
        <div className="w-full overflow-x-auto">
          <Table className="table-auto w-full">
            <TableCaption>Lista de diezmos.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Moneda</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Código Trans.</TableHead>
                <TableHead>Número Teléfono</TableHead>
                <TableHead className="w-20 text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {diezmosPagina.map((diezmo) => (
                <TableRow key={diezmo.id}>
                  <TableCell className="font-medium">{diezmo.id}</TableCell>
                  <TableCell>{diezmo.monto}</TableCell>
                  <TableCell>{diezmo.moneda}</TableCell>
                  <TableCell>{diezmo.fecha}</TableCell>
                  <TableCell className="whitespace-normal break-words">{diezmo.nombre_usuario}</TableCell>
                  <TableCell>{diezmo.codigo_transaccion || "-"}</TableCell>
                  <TableCell>{diezmo.numero_telefono || "-"}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost">
                          <Ellipsis />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56" align="end">
                        <DropdownMenuGroup>
                          <Dialog>
                            <DialogTrigger asChild>
                              <DropdownMenuItem
                                onSelect={(e) => e.preventDefault()}
                                onClick={() => openEditDialog(diezmo)}
                              >
                                Editar
                              </DropdownMenuItem>
                            </DialogTrigger>
                            <DialogContent className="max-h-[80vh] overflow-y-auto">
                              <form className="flex flex-col gap-2" onSubmit={handleEdit}>
                                <DialogHeader>
                                  <DialogTitle>Editar diezmo</DialogTitle>
                                </DialogHeader>
                                <Input
                                  type="number"
                                  placeholder="Monto *"
                                  value={monto}
                                  onChange={(e) => setMonto(e.target.value)}
                                />
                                <Popover open={openMonedaEdit} onOpenChange={setOpenMonedaEdit}>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      role="combobox"
                                      aria-expanded={openMonedaEdit}
                                      className="w-full justify-between"
                                    >
                                      {moneda || "Seleccionar moneda..."}
                                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-full p-0">
                                    <Command>
                                      <CommandInput
                                        placeholder="Buscar moneda..."
                                        value={searchMonedaEdit}
                                        onValueChange={setSearchMonedaEdit}
                                      />
                                      <CommandList>
                                        <CommandEmpty>
                                          <div className="flex flex-col gap-2 p-2">
                                            <p className="text-sm text-muted-foreground">No se encontró moneda.</p>
                                            {searchMonedaEdit && (
                                              <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                  setMoneda(searchMonedaEdit);
                                                  setSearchMonedaEdit("");
                                                  setOpenMonedaEdit(false);
                                                }}
                                              >
                                                Usar "{searchMonedaEdit}" como nueva moneda
                                              </Button>
                                            )}
                                          </div>
                                        </CommandEmpty>
                                        <CommandGroup>
                                          {monedasUnicas
                                            .filter(monedaItem =>
                                              monedaItem.toLowerCase().includes(searchMonedaEdit.toLowerCase())
                                            )
                                            .map((monedaItem) => (
                                              <CommandItem
                                                key={monedaItem}
                                                value={monedaItem}
                                                onSelect={(currentValue) => {
                                                  setMoneda(currentValue);
                                                  setSearchMonedaEdit("");
                                                  setOpenMonedaEdit(false);
                                                }}
                                              >
                                                <Check
                                                  className={cn(
                                                    "mr-2 h-4 w-4",
                                                    moneda === monedaItem ? "opacity-100" : "opacity-0"
                                                  )}
                                                />
                                                {monedaItem}
                                              </CommandItem>
                                            ))}
                                        </CommandGroup>
                                      </CommandList>
                                    </Command>
                                  </PopoverContent>
                                </Popover>
                                <Input
                                  type="date"
                                  placeholder="Fecha *"
                                  value={fecha}
                                  onChange={(e) => setFecha(e.target.value)}
                                />
                                <div className="flex gap-2">
                                  <Select value={usuario} onValueChange={setUsuario}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Usuario *" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-60 overflow-y-auto">
                                      {usuariosPagina.length > 0 ? (
                                        <>
                                          {usuariosPagina.map((u) => (
                                            <SelectItem key={u.id} value={u.id.toString()}>
                                              {u.nombre_usuario} (ID: {u.id}, Territorio: {u.nombre_territorio})
                                            </SelectItem>
                                          ))}
                                          {totalPaginasUsuarios > 1 && (
                                            <div className="flex justify-center items-center gap-2 p-2 border-t">
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => {
                                                  e.preventDefault();
                                                  setPaginaUsuarios((p) => Math.max(1, p - 1));
                                                }}
                                                disabled={paginaUsuarios === 1}
                                                className="h-6 px-2 text-xs"
                                              >
                                                ←
                                              </Button>
                                              <span className="text-xs">
                                                {paginaUsuarios} de {totalPaginasUsuarios}
                                              </span>
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => {
                                                  e.preventDefault();
                                                  setPaginaUsuarios((p) => Math.min(totalPaginasUsuarios, p + 1));
                                                }}
                                                disabled={paginaUsuarios === totalPaginasUsuarios}
                                                className="h-6 px-2 text-xs"
                                              >
                                                →
                                              </Button>
                                            </div>
                                          )}
                                        </>
                                      ) : (
                                        <div className="px-4 py-2 text-sm text-gray-500">
                                          No se encontraron usuarios
                                        </div>
                                      )}
                                    </SelectContent>
                                  </Select>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button variant="outline"><ListFilter /></Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-80">
                                      <div className="grid gap-4">
                                        <div className="space-y-2">
                                          <h4 className="leading-none font-medium">Filtros</h4>
                                          <p className="text-muted-foreground text-sm">
                                            Filtra para buscar un usuario de manera mas especifica.
                                          </p>
                                        </div>
                                        <div className="grid gap-2">
                                          <div className="grid grid-cols-3 items-center gap-4">
                                            <Label htmlFor="filterId">ID</Label>
                                            <Input
                                              id="filterId"
                                              value={filterId}
                                              onChange={e => setFilterId(e.target.value)}
                                              className="col-span-2 h-8"
                                            />
                                          </div>
                                          <div className="grid grid-cols-3 items-center gap-4">
                                            <Label htmlFor="filterNombre">Nombre</Label>
                                            <Input
                                              id="filterNombre"
                                              value={filterNombre}
                                              onChange={e => setFilterNombre(e.target.value)}
                                              className="col-span-2 h-8"
                                            />
                                          </div>
                                          <div className="grid grid-cols-3 items-center gap-4">
                                            <Label htmlFor="filterApellidos">Apellidos</Label>
                                            <Input
                                              id="filterApellidos"
                                              value={filterApellidos}
                                              onChange={e => setFilterApellidos(e.target.value)}
                                              className="col-span-2 h-8"
                                            />
                                          </div>
                                          <div className="grid grid-cols-3 items-center gap-4">
                                            <Label htmlFor="filterTerritorio">Territorio</Label>
                                            <Input
                                              id="filterTerritorio"
                                              placeholder="ID, nombre o líder del territorio"
                                              value={filterTerritorio}
                                              onChange={e => setFilterTerritorio(e.target.value)}
                                              className="col-span-2 h-8"
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </PopoverContent>
                                  </Popover>
                                </div>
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
                          <DropdownMenuItem onClick={() => handleDelete(diezmo.id)}>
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
        <div className="flex justify-center items-center gap-2 mt-2">
          <Button
            variant="outline"
            onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
            onMouseDown={() => startHoldScroll('prev')}
            onMouseUp={stopHoldScroll}
            onMouseLeave={stopHoldScroll}
            onTouchStart={() => startHoldScroll('prev')}
            onTouchEnd={stopHoldScroll}
            disabled={paginaActual === 1}
          >
            Anterior
          </Button>
          <span>Página {paginaActual} de {totalPaginas}</span>
          <Button
            variant="outline"
            onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
            onMouseDown={() => startHoldScroll('next')}
            onMouseUp={stopHoldScroll}
            onMouseLeave={stopHoldScroll}
            onTouchStart={() => startHoldScroll('next')}
            onTouchEnd={stopHoldScroll}
            disabled={paginaActual === totalPaginas || totalPaginas === 0}
          >
            Siguiente
          </Button>
        </div>
      </div>
    </div>
  );
}
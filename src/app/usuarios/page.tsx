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
import { useEffect, useState, Dispatch, SetStateAction, useRef } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ListFilter } from "lucide-react";

interface Usuario {
  id: number;
  nombre: string;
  apellidos: string | null;
  sexo: string | null;
  tipo: string;
  fecha_nacimiento: string | null;
  territorio: number | null;
  direccion: string | null;
  estado_civil: string | null;
  carnet_identidad: string | null;
  telefono_fijo: string | null;
  telefono_celular: string | null;
  notas: string | null;
}

interface Territorio {
  codigo: number;
  nombre: string;
  lider: string;
}

interface UsuarioFormProps {
  nombre: string;
  setNombre: Dispatch<SetStateAction<string>>;
  apellidos: string;
  setApellidos: Dispatch<SetStateAction<string>>;
  sexo: string;
  setSexo: Dispatch<SetStateAction<string>>;
  tipo: string;
  setTipo: Dispatch<SetStateAction<string>>;
  fechaNacimiento: string;
  setFechaNacimiento: Dispatch<SetStateAction<string>>;
  territorio: string;
  setTerritorio: Dispatch<SetStateAction<string>>;
  territorios: Territorio[];
  direccion: string;
  setDireccion: Dispatch<SetStateAction<string>>;
  estadoCivil: string;
  setEstadoCivil: Dispatch<SetStateAction<string>>;
  carnetIdentidad: string;
  setCarnetIdentidad: Dispatch<SetStateAction<string>>;
  telefonoFijo: string;
  setTelefonoFijo: Dispatch<SetStateAction<string>>;
  telefonoCelular: string;
  setTelefonoCelular: Dispatch<SetStateAction<string>>;
  notas: string;
  setNotas: Dispatch<SetStateAction<string>>;
  onSubmit: (e: React.FormEvent) => void;
  submitText: string;
}

function UsuarioForm({
  nombre,
  setNombre,
  apellidos,
  setApellidos,
  sexo,
  setSexo,
  tipo,
  setTipo,
  fechaNacimiento,
  setFechaNacimiento,
  territorio,
  setTerritorio,
  territorios,
  direccion,
  setDireccion,
  estadoCivil,
  setEstadoCivil,
  carnetIdentidad,
  setCarnetIdentidad,
  telefonoFijo,
  setTelefonoFijo,
  telefonoCelular,
  setTelefonoCelular,
  notas,
  setNotas,
  onSubmit,
  submitText,
}: UsuarioFormProps) {
  return (
    <form className="flex flex-col gap-2" onSubmit={onSubmit}>
      <div className="flex gap-2">
        <Input
          placeholder="Nombre *"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <Input
          placeholder="Apellidos"
          value={apellidos}
          onChange={(e) => setApellidos(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <Select value={sexo} onValueChange={setSexo}>
          <SelectTrigger>
            <SelectValue placeholder="Sexo *" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="masculino">Masculino</SelectItem>
            <SelectItem value="femenino">Femenino</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tipo} onValueChange={setTipo}>
          <SelectTrigger>
            <SelectValue placeholder="Tipo *" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="miembro">Miembro</SelectItem>
            <SelectItem value="visitante">Visitante</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          placeholder="Fecha de nacimiento"
          value={fechaNacimiento}
          onChange={(e) => setFechaNacimiento(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <Select value={territorio} onValueChange={setTerritorio}>
          <SelectTrigger>
            <SelectValue placeholder="Territorio *" />
          </SelectTrigger>
          <SelectContent>
            {territorios.map((t) => (
              <SelectItem key={t.codigo} value={t.codigo.toString()}>
                {t.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          placeholder="Dirección"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <Select value={estadoCivil} onValueChange={setEstadoCivil}>
          <SelectTrigger>
            <SelectValue placeholder="Estado civil" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="soltero">Soltero</SelectItem>
            <SelectItem value="casado">Casado</SelectItem>
            <SelectItem value="viudo">Viudo</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder="Carnet de identidad"
          value={carnetIdentidad}
          onChange={(e) => setCarnetIdentidad(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <Input
          placeholder="Teléfono fijo"
          value={telefonoFijo}
          onChange={(e) => setTelefonoFijo(e.target.value)}
        />
        <Input
          placeholder="Teléfono celular"
          value={telefonoCelular}
          onChange={(e) => setTelefonoCelular(e.target.value)}
        />
      </div>
      <Input
        placeholder="Notas"
        value={notas}
        onChange={(e) => setNotas(e.target.value)}
      />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancelar</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button type="submit">{submitText}</Button>
        </DialogClose>
      </DialogFooter>
    </form>
  );
}

export default function Usuarios() {
  const [nombre, setNombre] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [sexo, setSexo] = useState("");
  const [tipo, setTipo] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [territorio, setTerritorio] = useState("");
  const [direccion, setDireccion] = useState("");
  const [estadoCivil, setEstadoCivil] = useState("");
  const [carnetIdentidad, setCarnetIdentidad] = useState("");
  const [telefonoFijo, setTelefonoFijo] = useState("");
  const [telefonoCelular, setTelefonoCelular] = useState("");
  const [notas, setNotas] = useState("");
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [territorios, setTerritorios] = useState<Territorio[]>([]);
  const [editUsuario, setEditUsuario] = useState<Usuario | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [searchTable, setSearchTable] = useState("");
  const [filterUsuarioId, setFilterUsuarioId] = useState("");
  const [filterUsuarioNombre, setFilterUsuarioNombre] = useState("");
  const [filterUsuarioApellidos, setFilterUsuarioApellidos] = useState("");
  const [filterUsuarioSexo, setFilterUsuarioSexo] = useState("");
  const [filterUsuarioTipo, setFilterUsuarioTipo] = useState("");
  const [filterUsuarioTerritorio, setFilterUsuarioTerritorio] = useState("");
  const [filterUsuarioCarnet, setFilterUsuarioCarnet] = useState("");
  const [filterUsuarioTelefono, setFilterUsuarioTelefono] = useState("");
  const USUARIOS_POR_PAGINA = 50;

  // Fix: Define handleOpenNuevoUsuario to reset form and clear editUsuario
  const handleOpenNuevoUsuario = () => {
    setEditUsuario(null);
    setNombre("");
    setApellidos("");
    setSexo("");
    setTipo("");
    setFechaNacimiento("");
    setTerritorio("");
    setDireccion("");
    setEstadoCivil("");
    setCarnetIdentidad("");
    setTelefonoFijo("");
    setTelefonoCelular("");
    setNotas("");
  };

  useEffect(() => {
    fetchUsuarios();
    fetchTerritorios();
  }, []);

  // Resetear página de usuarios cuando cambien los filtros
  useEffect(() => {
    setPaginaActual(1);
  }, [filterUsuarioId, filterUsuarioNombre, filterUsuarioApellidos, filterUsuarioSexo, filterUsuarioTipo, filterUsuarioTerritorio, filterUsuarioCarnet, filterUsuarioTelefono, searchTable]);

  const fetchUsuarios = async () => {
    try {
      const data = await invoke<Usuario[]>("obtener_usuarios");
      console.log(data);
      setUsuarios(data.reverse());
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
    if (!validateForm()) return;
    try {
      await invoke("crear_usuario", {
        usuario: {
          nombre,
          apellidos,
          sexo,
          tipo,
          fecha_nacimiento: fechaNacimiento,
          territorio: parseInt(territorio),
          direccion,
          estado_civil: estadoCivil,
          carnet_identidad: carnetIdentidad,
          telefono_fijo: telefonoFijo,
          telefono_celular: telefonoCelular,
          notas,
        },
      });
      await fetchUsuarios();
      resetForm();
      toast.success("Usuario creado correctamente");
    } catch (error) {
      console.error("Error al crear usuario:", error);
      toast.error(String(error));
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUsuario || !validateForm()) return;
    try {
      await invoke("modificar_usuario", {
        usuario: {
          id: editUsuario.id,
          nombre,
          apellidos,
          sexo,
          tipo,
          fecha_nacimiento: fechaNacimiento,
          territorio: parseInt(territorio),
          direccion,
          estado_civil: estadoCivil,
          carnet_identidad: carnetIdentidad,
          telefono_fijo: telefonoFijo,
          telefono_celular: telefonoCelular,
          notas,
        },
      });
      await fetchUsuarios();
      setEditUsuario(null);
      resetForm();
      toast.success("Usuario modificado correctamente");
    } catch (error) {
      console.error("Error al modificar usuario:", error);
      toast.error(String(error));
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este usuario?")) return;
    try {
      await invoke("eliminar_usuario", { id });
      await fetchUsuarios();
      toast.success("Usuario eliminado correctamente");
    } catch (error) {
      console.error("Error al eliminar usuario:", error);
      toast.error(String(error));
    }
  };

  const openEditDialog = (usuario: Usuario) => {
    setEditUsuario(usuario);
    setNombre(usuario.nombre);
    setApellidos(usuario.apellidos ?? "");
    setSexo(usuario.sexo ?? "");
    setTipo(usuario.tipo);
    setFechaNacimiento(usuario.fecha_nacimiento ?? "");
    setTerritorio(usuario.territorio != null ? usuario.territorio.toString() : "");
    setDireccion(usuario.direccion ?? "");
    setEstadoCivil(usuario.estado_civil ?? "");
    setCarnetIdentidad(usuario.carnet_identidad ?? "");
    setTelefonoFijo(usuario.telefono_fijo ?? "");
    setTelefonoCelular(usuario.telefono_celular ?? "");
    setNotas(usuario.notas ?? "");
    // No resetear los filtros al editar para mantener la página actual
  };

  const validateForm = () => {
    if (!nombre) {
      toast.error("El nombre es obligatorio");
      return false;
    }
    if (!sexo) {
      toast.error("El sexo es obligatorio");
      return false;
    }
    if (!tipo) {
      toast.error("El tipo es obligatorio");
      return false;
    }
    if (!territorio || isNaN(parseInt(territorio))) {
      toast.error("El territorio es obligatorio");
      return false;
    }
    return true;
  };

  const resetForm = () => {
    setNombre("");
    setApellidos("");
    setSexo("");
    setTipo("");
    setFechaNacimiento("");
    setTerritorio("");
    setDireccion("");
    setEstadoCivil("");
    setCarnetIdentidad("");
    setTelefonoFijo("");
    setTelefonoCelular("");
    setNotas("");
    // No llamar a resetUsuarioFilters aquí
  };

  const resetUsuarioFilters = () => {
    setFilterUsuarioId("");
    setFilterUsuarioNombre("");
    setFilterUsuarioApellidos("");
    setFilterUsuarioSexo("");
    setFilterUsuarioTipo("");
    setFilterUsuarioTerritorio("");
    setFilterUsuarioCarnet("");
    setFilterUsuarioTelefono("");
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

  // Filtrado avanzado de usuarios
  const filteredUsuarios = usuarios.filter((u) => {
    const matchId = filterUsuarioId ? u.id.toString().includes(filterUsuarioId) : true;
    const matchNombre = filterUsuarioNombre ? u.nombre.toLowerCase().includes(filterUsuarioNombre.toLowerCase()) : true;
    const matchApellidos = filterUsuarioApellidos ? (u.apellidos ?? "").toLowerCase().includes(filterUsuarioApellidos.toLowerCase()) : true;
    const matchSexo = filterUsuarioSexo ? (u.sexo ?? "").toLowerCase().includes(filterUsuarioSexo.toLowerCase()) : true;
    const matchTipo = filterUsuarioTipo ? u.tipo.toLowerCase().includes(filterUsuarioTipo.toLowerCase()) : true;
    const matchTerritorio = filterUsuarioTerritorio ? 
      (u.territorio?.toString() ?? "").includes(filterUsuarioTerritorio) || 
      (territorios.find((t) => t.codigo === u.territorio)?.nombre.toLowerCase().includes(filterUsuarioTerritorio.toLowerCase()) ?? false) ||
      (territorios.find((t) => t.codigo === u.territorio)?.lider.toLowerCase().includes(filterUsuarioTerritorio.toLowerCase()) ?? false) : true;
    const matchCarnet = filterUsuarioCarnet ? (u.carnet_identidad ?? "").toLowerCase().includes(filterUsuarioCarnet.toLowerCase()) : true;
    const matchTelefono = filterUsuarioTelefono ? 
      (u.telefono_fijo ?? "").toLowerCase().includes(filterUsuarioTelefono.toLowerCase()) ||
      (u.telefono_celular ?? "").toLowerCase().includes(filterUsuarioTelefono.toLowerCase()) : true;
    const matchSearch = searchTable ? [
      u.id.toString(),
      u.nombre,
      u.apellidos ?? "",
      u.sexo ?? "",
      u.tipo,
      u.carnet_identidad ?? "",
      u.telefono_fijo ?? "",
      u.telefono_celular ?? "",
      territorios.find((t) => t.codigo === u.territorio)?.nombre || (u.territorio != null ? u.territorio.toString() : "Sin territorio"),
    ].some((field) => field.toLowerCase().includes(searchTable.toLowerCase())) : true;
    return matchId && matchNombre && matchApellidos && matchSexo && matchTipo && matchTerritorio && matchCarnet && matchTelefono && matchSearch;
  });

  const totalPaginas = Math.ceil(filteredUsuarios.length / USUARIOS_POR_PAGINA);
  const usuariosPagina = filteredUsuarios.slice(
    (paginaActual - 1) * USUARIOS_POR_PAGINA,
    paginaActual * USUARIOS_POR_PAGINA
  );

  return (
    <div className="h-full w-full flex flex-col px-40 py-2 gap-2 overflow-hidden">
      <div className="flex flex-col h-full w-full gap-2 flex-1">
        <div className="flex w-full h-fit gap-2">
          <div className="flex gap-2 flex-1">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline"><ListFilter /></Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <h4 className="leading-none font-medium">Filtros de Usuarios</h4>
                    <p className="text-muted-foreground text-sm">
                      Filtra para buscar un usuario de manera más específica.
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioId">ID</Label>
                      <Input
                        id="filterUsuarioId"
                        value={filterUsuarioId}
                        onChange={e => setFilterUsuarioId(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioNombre">Nombre</Label>
                      <Input
                        id="filterUsuarioNombre"
                        value={filterUsuarioNombre}
                        onChange={e => setFilterUsuarioNombre(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioApellidos">Apellidos</Label>
                      <Input
                        id="filterUsuarioApellidos"
                        value={filterUsuarioApellidos}
                        onChange={e => setFilterUsuarioApellidos(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioSexo">Sexo</Label>
                      <Select value={filterUsuarioSexo} onValueChange={setFilterUsuarioSexo}>
                        <SelectTrigger className="col-span-2 h-8">
                          <SelectValue placeholder="Seleccionar sexo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="masculino">Masculino</SelectItem>
                          <SelectItem value="femenino">Femenino</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioTipo">Tipo</Label>
                      <Select value={filterUsuarioTipo} onValueChange={setFilterUsuarioTipo}>
                        <SelectTrigger className="col-span-2 h-8">
                          <SelectValue placeholder="Seleccionar tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="miembro">Miembro</SelectItem>
                          <SelectItem value="visitante">Visitante</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioTerritorio">Territorio</Label>
                      <Input
                        id="filterUsuarioTerritorio"
                        placeholder="ID, nombre o líder del territorio"
                        value={filterUsuarioTerritorio}
                        onChange={e => setFilterUsuarioTerritorio(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioCarnet">Carnet</Label>
                      <Input
                        id="filterUsuarioCarnet"
                        value={filterUsuarioCarnet}
                        onChange={e => setFilterUsuarioCarnet(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <Label htmlFor="filterUsuarioTelefono">Teléfono</Label>
                      <Input
                        id="filterUsuarioTelefono"
                        placeholder="Fijo o celular"
                        value={filterUsuarioTelefono}
                        onChange={e => setFilterUsuarioTelefono(e.target.value)}
                        className="col-span-2 h-8"
                      />
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" onClick={handleOpenNuevoUsuario}>
                <Plus />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nuevo usuario</DialogTitle>
              </DialogHeader>
              <UsuarioForm
                nombre={nombre}
                setNombre={setNombre}
                apellidos={apellidos}
                setApellidos={setApellidos}
                sexo={sexo}
                setSexo={setSexo}
                tipo={tipo}
                setTipo={setTipo}
                fechaNacimiento={fechaNacimiento}
                setFechaNacimiento={setFechaNacimiento}
                territorio={territorio}
                setTerritorio={setTerritorio}
                territorios={territorios}
                direccion={direccion}
                setDireccion={setDireccion}
                estadoCivil={estadoCivil}
                setEstadoCivil={setEstadoCivil}
                carnetIdentidad={carnetIdentidad}
                setCarnetIdentidad={setCarnetIdentidad}
                telefonoFijo={telefonoFijo}
                setTelefonoFijo={setTelefonoFijo}
                telefonoCelular={telefonoCelular}
                setTelefonoCelular={setTelefonoCelular}
                notas={notas}
                setNotas={setNotas}
                onSubmit={handleSubmit}
                submitText="Guardar"
              />
            </DialogContent>
          </Dialog>
        </div>
        <div className="w-full flex-1 overflow-x-auto overflow-y-auto pb-20">
          <Table className="table-auto w-full">
            <TableCaption>Lista de usuarios.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">ID</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Apellidos</TableHead>
                <TableHead>Sexo</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Territorio</TableHead>
                <TableHead className="w-20 text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {usuariosPagina.map((usuario) => (
                <TableRow key={usuario.id}>
                  <TableCell className="font-medium">{usuario.id}</TableCell>
                  <TableCell className="whitespace-normal break-words">{usuario.nombre}</TableCell>
                  <TableCell className="whitespace-normal break-words">{usuario.apellidos}</TableCell>
                  <TableCell>{usuario.sexo}</TableCell>
                  <TableCell>{usuario.tipo}</TableCell>
                  <TableCell>
                    {territorios.find((t) => t.codigo === usuario.territorio)?.nombre || usuario.territorio}
                  </TableCell>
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
                                onClick={() => openEditDialog(usuario)}
                              >
                                Editar
                              </DropdownMenuItem>
                            </DialogTrigger>
                            <DialogContent className="max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Editar usuario</DialogTitle>
                              </DialogHeader>
                              <UsuarioForm
                                nombre={nombre}
                                setNombre={setNombre}
                                apellidos={apellidos}
                                setApellidos={setApellidos}
                                sexo={sexo}
                                setSexo={setSexo}
                                tipo={tipo}
                                setTipo={setTipo}
                                fechaNacimiento={fechaNacimiento}
                                setFechaNacimiento={setFechaNacimiento}
                                territorio={territorio}
                                setTerritorio={setTerritorio}
                                territorios={territorios}
                                direccion={direccion}
                                setDireccion={setDireccion}
                                estadoCivil={estadoCivil}
                                setEstadoCivil={setEstadoCivil}
                                carnetIdentidad={carnetIdentidad}
                                setCarnetIdentidad={setCarnetIdentidad}
                                telefonoFijo={telefonoFijo}
                                setTelefonoFijo={setTelefonoFijo}
                                telefonoCelular={telefonoCelular}
                                setTelefonoCelular={setTelefonoCelular}
                                notas={notas}
                                setNotas={setNotas}
                                onSubmit={handleEdit}
                                submitText="Guardar"
                              />
                            </DialogContent>
                          </Dialog>
                          <DropdownMenuItem onClick={() => handleDelete(usuario.id)}>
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
      <div className="flex justify-center items-center gap-2 mt-2 py-4 bg-background sticky bottom-0 z-10">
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
  );
}
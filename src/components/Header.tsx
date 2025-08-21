"use client";

import Link from "next/link";
import ThemeButton from "@/components/ThemeButton"
import { useTheme } from "next-themes";
import { Separator } from "@/components/ui/separator";
import { usePathname } from "next/navigation";


export default function Header() {
  const theme = useTheme().theme || "dark";
  const linkClassname = `flex items-center justify-center text-gray-500 ${theme === "dark" ? "hover:text-white" : "hover:text-black"} transition-all duration-300`;
  const pathname = usePathname();

  return <div className={"flex flex-col w-full h-fit"}>
    <div className={"flex w-full h-fit items-center px-40 py-2 gap-6"}>
      <span className={`${theme === "dark" ? "bg-white text-black" : "bg-black text-white"} font-bold px-4 py-2 rounded-md mr-auto`}>Diezmos PVSR</span>
      <Link href={"/"} className={linkClassname + (pathname === "/" ? ` font-bold` : "")}>
        Inicio
      </Link>
      <Link href={"/usuarios"} className={linkClassname + (pathname === "/usuarios/" ? ` font-bold` : "")}>
        Usuarios
      </Link>
      <Link href={"/diezmos"} className={linkClassname + (pathname === "/diezmos/" ? ` font-bold` : "")}>
        Diezmos
      </Link>
      <Link href={"/territorios"} className={linkClassname + (pathname === "/territorios/" ? ` font-bold` : "")}>
        Territorios
      </Link>
      <Link href={"/estadisticas"} className={linkClassname + (pathname === "/estadisticas/" ? ` font-bold` : "")}>
        Estadísticas
      </Link>
      <Link href={"/reportes"} className={linkClassname + (pathname === "/reportes/" ? ` font-bold` : "")}>
        Reportes
      </Link>
      {/*
            <Link href={"/debug"} className={linkClassname + (pathname === "/debug/" ? ` font-bold` : "")}>
        Debug
      </Link>
      */}
      <Link href={"/acercade"} className={linkClassname + " ml-auto" + (pathname === "/acercade/" ? ` font-bold` : "")}>
        Acerca de
      </Link>
      <Link href={"/contacto"} className={linkClassname + (pathname === "/contacto/" ? ` font-bold` : "")}>
        Contacto
      </Link>
      <ThemeButton />

    </div>
    <Separator />
  </div>
}
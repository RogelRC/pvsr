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
    <div className={"grid grid-cols-5 w-full h-fit items-center px-40 py-2 gap-6"}>
      <span className={`${theme === "dark" ? "bg-white text-black" : "bg-black text-white"} font-bold px-4 py-2 rounded-md mr-auto`}>Diezmos PVSR</span>
      <div className="flex w-full mr-auto gap-6 col-span-3 justify-center">
        <Link href={"/"} className={linkClassname + (pathname === "/" ? ` font-bold !text-green-500` : "")}>
          Inicio
        </Link>
        <Link href={"/usuarios"} className={linkClassname + (pathname === "/usuarios/" ? ` font-bold !text-green-500` : "")}>
          Usuarios
        </Link>
        <Link href={"/diezmos"} className={linkClassname + (pathname === "/diezmos/" ? ` font-bold !text-green-500` : "")}>
          Diezmos
        </Link>
        <Link href={"/territorios"} className={linkClassname + (pathname === "/territorios/" ? ` font-bold !text-green-500` : "")}>
          Territorios
        </Link>
        <Link href={"/estadisticas"} className={linkClassname + (pathname === "/estadisticas/" ? ` font-bold !text-green-500` : "")}>
          Estadísticas
        </Link>
        <Link href={"/reportes"} className={linkClassname + (pathname === "/reportes/" ? ` font-bold !text-green-500` : "")}>
          Reportes
        </Link>
        
      </div>
      <div className="flex w-full justify-end">
        <ThemeButton />
      </div>

    </div>
    <Separator />
  </div>
}
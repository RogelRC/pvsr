export function formatearDinero(valor: number, decimales?: number): string {
  if (!Number.isFinite(valor)) return "0";

  let texto = decimales !== undefined
    ? valor.toFixed(decimales)
    : String(Number(valor.toFixed(4)));

  const esNegativo = texto.startsWith("-");
  if (esNegativo) texto = texto.slice(1);

  const [parteEntera, parteDecimal] = texto.split(".");
  const enteroAgrupado = parteEntera.replace(/\B(?=(\d{3})+(?!\d))/g, "'");

  return `${esNegativo ? "-" : ""}${enteroAgrupado}${parteDecimal !== undefined ? `,${parteDecimal}` : ""}`;
}

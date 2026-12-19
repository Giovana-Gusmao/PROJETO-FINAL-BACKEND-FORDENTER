/** Data local no formato yyyy-MM-dd (aceito pelos filtros da API). */
export function dataIso(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}
export function diasAtras(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dataIso(d);
}

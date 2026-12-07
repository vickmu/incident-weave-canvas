/** Parse a result cell like "1 284", "3,012" or "9.6 %" into a number. */
export function parseCell(value: string): number | null {
  const cleaned = value.replace(/[\s,%€$]/g, "");
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
}

/** Columns (other than the first, used as labels) whose every cell is numeric. */
export function chartableColumns(columns: string[], rows: string[][]): string[] {
  return columns.filter((_, index) => index > 0 && rows.length > 0 && rows.every((row) => parseCell(row[index] ?? "") !== null));
}

export function chartSeries(columns: string[], rows: string[][], metric: string) {
  const index = columns.indexOf(metric);
  return rows.map((row) => ({ label: row[0] ?? "", value: parseCell(row[index] ?? "") ?? 0, display: row[index] ?? "" }));
}

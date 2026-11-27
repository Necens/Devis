import type { CatalogItem } from "./devis";
import { uid, type ArticleN } from "./devis";

export type ParsedLine = {
  article: ArticleN;
  localisation: string;
  designation: string;
  unit: string;
  pu: number;
};

export type ImportReport = {
  added: number;
  updated: number;
  ignored: number;
};

const SKIP_PREFIXES = [
  "TOTAL",
  "TVA",
  "PRIX",
  "GARANTIES",
  "CONDITIONS",
  "T.V.A",
  "Les travaux",
  "Pour bénéficier",
  "L'entrepreneur",
  "Acompte",
];

export async function parseDevisFile(file: File): Promise<ParsedLine[]> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const sheetName = wb.SheetNames.find((n) => n.toLowerCase().startsWith("devis")) ?? wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  if (!ws) return [];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, blankrows: false });

  const lines: ParsedLine[] = [];
  let article = 0;

  for (const row of rows) {
    const colA = row[0] == null ? "" : String(row[0]).trim();
    const colB = row[1] == null ? "" : String(row[1]).replace(/\s+/g, " ").trim();
    const colU = row[3] == null ? "" : String(row[3]).trim();
    const colPU = row[5];

    if (/^[1-6]$/.test(colA) && colB && !colU) {
      article = Number(colA) as ArticleN;
      continue;
    }
    if (!colB || SKIP_PREFIXES.some((p) => colB.toUpperCase().startsWith(p.toUpperCase()))) continue;
    if (!colU || colPU == null || typeof colPU !== "number" || Number.isNaN(colPU)) continue;
    if (article === 0) continue;


    lines.push({
      article: article as ArticleN,
      localisation: colA || "Général",
      designation: colB,
      unit: colU,
      pu: colPU,
    });
  }
  return lines;
}

export function mergeCatalog(catalog: CatalogItem[], incoming: ParsedLine[]): { catalog: CatalogItem[]; report: ImportReport } {
  let added = 0;
  let updated = 0;
  let ignored = 0;
  const byKey = new Map<string, { index: number; pus: number[] }>();
  catalog.forEach((item, index) => {
    byKey.set(keyOf(item.article, item.designation, item.unit), { index, pus: [item.pu] });
  });

  const fileAgg = new Map<string, ParsedLine[]>();
  for (const line of incoming) {
    if (line.pu <= 0) {
      ignored++;
      continue;
    }
    const k = keyOf(line.article, line.designation, line.unit);
    const arr = fileAgg.get(k) ?? [];
    arr.push(line);
    fileAgg.set(k, arr);
  }

  const next = [...catalog];

  for (const [k, arr] of fileAgg) {
    const existing = byKey.get(k);
    const avgPU = arr.reduce((s, l) => s + l.pu, 0) / arr.length;
    if (existing) {
      const item = next[existing.index];
      const count = (item.count ?? 1) + 1;
      next[existing.index] = {
        ...item,
        pu: Math.round(((item.pu * (item.count ?? 1) + avgPU) / count) * 100) / 100,
        count,
      };
      updated++;
    } else {
      const first = arr[0];
      next.push({
        id: uid(),
        article: first.article,
        localisation: first.localisation,
        designation: first.designation,
        unit: first.unit,
        pu: Math.round(avgPU * 100) / 100,
        count: 1,
      });
      byKey.set(k, { index: next.length - 1, pus: [avgPU] });
      added++;
    }
  }
  void ignored;
  return { catalog: next, report: { added, updated, ignored } };
}

function keyOf(article: ArticleN, designation: string, unit: string): string {
  return `${article}|${designation.trim().toLowerCase().slice(0, 80)}|${unit.trim().toLowerCase()}`;
}

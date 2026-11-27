import { ARTICLES, COMPANY, FOOTER, articleSubtotal, devisTotals, type CatalogItem, type Devis } from "./devis";

async function saveWorkbook(aoa: unknown[][], widths: number[], filename: string, sheetName: string) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = widths.map((w) => ({ wch: w }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename);
}

export async function exportDevisToExcel(devis: Devis): Promise<void> {
  const totals = devisTotals(devis);
  const aoa: unknown[][] = [];

  aoa.push([COMPANY.nom]);
  for (const a of COMPANY.activites) aoa.push([a]);
  aoa.push([]);
  aoa.push([`Contact : ${COMPANY.contact}`]);
  aoa.push([`Email : ${COMPANY.email}`]);
  aoa.push([`Tél : ${COMPANY.tel}`]);
  aoa.push([`Corresp. : ${COMPANY.adresse}`]);
  aoa.push([]);
  aoa.push([`DEVIS N° ${devis.numero}`]);
  aoa.push([`Date : ${devis.date}`]);
  aoa.push([`Client : ${devis.client}`]);
  if (devis.adresse) aoa.push([devis.adresse]);
  if (devis.complement) aoa.push([devis.complement]);
  aoa.push([FOOTER.validite]);
  aoa.push([]);
  aoa.push(["Art", "Désignation", "U", "Qté", "P.U. HT", "Montant"]);

  for (const a of ARTICLES) {
    const lines = devis.lines.filter((l) => l.article === a.n);
    if (lines.length === 0) continue;
    aoa.push([`${a.n} — ${a.nom}`]);
    for (const l of lines) {
      aoa.push([l.localisation, l.designation, l.unit, l.qty, l.pu, l.qty * l.pu]);
    }
    aoa.push([`Sous-total ${a.nom}`, "", "", "", "", articleSubtotal(devis.lines, a.n)]);
  }

  aoa.push([]);
  aoa.push(["", "", "", "", "Total HT", totals.ht]);
  if (devis.remisePct > 0) {
    aoa.push(["", "", "", "", `Remise ${devis.remisePct} %`, -totals.remise]);
  }
  aoa.push(["", "", "", "", `TVA ${devis.tvaRate} %`, totals.tva]);
  aoa.push(["", "", "", "", "Total TTC", totals.ttc]);

  if (devis.notes) {
    aoa.push([]);
    aoa.push(["Notes / réserves :", devis.notes]);
  }

  aoa.push([]);
  aoa.push(["GARANTIES DE PAIEMENT :", FOOTER.garantiesPaiement]);
  aoa.push(["CONDITIONS DE PAIEMENT :", FOOTER.conditionsPaiement]);
  aoa.push(["GARANTIE ASSURANCE :", FOOTER.garantieAssurance]);
  aoa.push(["T.V.A A TAUX REDUIT :", FOOTER.tvaReduite]);
  aoa.push([]);
  aoa.push([COMPANY.contact]);

  await saveWorkbook(
    aoa,
    [22, 80, 8, 8, 12, 14],
    `Devis${devis.numero}${devis.client ? `-${devis.client.replace(/[^\p{L}\p{N}]+/gu, "-")}` : ""}.xlsx`,
    "Devis",
  );
}

export async function exportCatalogToExcel(items: CatalogItem[]): Promise<void> {
  const aoa: unknown[][] = [
    ["Article", "Localisation", "Désignation", "Unité", "PU HT", "Nb devis"],
  ];
  for (const i of items) {
    aoa.push([i.article, i.localisation, i.designation, i.unit, i.pu, i.count ?? 1]);
  }
  await saveWorkbook(aoa, [8, 16, 90, 8, 10, 9], "Base-tarifaire-Necens-Plus.xlsx", "Base tarifaire");
}

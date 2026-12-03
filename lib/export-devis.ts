import { ARTICLES, COMPANY, FOOTER, sectionSubtotal, devisTotals, type CatalogItem, type Devis } from "./devis";
import { LOGO_NECENS_B64 } from "./logo-necens";

type Border = { style: string; color?: { rgb: string } };
type StyleSpec = {
  font?: { name?: string; sz?: number; bold?: boolean; italic?: boolean; underline?: boolean; color?: { rgb: string } };
  alignment?: { horizontal?: string; vertical?: string; wrapText?: boolean };
  border?: Partial<Record<"left" | "right" | "top" | "bottom", Border>>;
  fill?: string;
  numFmt?: string;
};
type CellSpec = { v: unknown; s?: StyleSpec };

const THIN: Border = { style: "thin", color: { rgb: "FF000000" } };
const MED: Border = { style: "medium", color: { rgb: "FF000000" } };
const GRIS = "FF808080";
const MONEY = "#,##0.00";

type XlsxModule = typeof import("xlsx");

async function loadXlsxStyled(): Promise<XlsxModule> {
  const mod = (await import("xlsx-js-style")) as unknown as {
    utils?: XlsxModule["utils"];
    default?: XlsxModule;
  };
  if (mod.utils) return mod as unknown as XlsxModule;
  if (mod.default) return mod.default;
  throw new Error("Module xlsx-js-style indisponible");
}

type SheetSpec = {
  rows: Array<Array<CellSpec | null>>;
  merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }>;
  rowHeights: Array<{ hpt?: number }>;
  widths: number[];
};

function buildWorksheet(XLSX: XlsxModule, spec: SheetSpec): Record<string, unknown> {
  const { rows, merges, rowHeights, widths } = spec;
  const ws: Record<string, unknown> = {
    "!ref": XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: widths.length - 1 } }),
  };
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < widths.length; c++) {
      const cellSpec = rows[r][c];
      if (!cellSpec) continue;
      const cell: Record<string, unknown> = {
        v: cellSpec.v,
        t: typeof cellSpec.v === "number" ? "n" : cellSpec.v instanceof Date ? "d" : "s",
      };
      if (cellSpec.s?.numFmt) cell.z = cellSpec.s.numFmt;
      const { numFmt: _numFmt, fill: _fill, ...style } = cellSpec.s ?? {};
      if (_fill) (style as Record<string, unknown>).fill = { patternType: "solid", fgColor: { rgb: _fill } };
      if (Object.keys(style).length > 0) cell.s = style;
      ws[XLSX.utils.encode_cell({ r, c })] = cell;
    }
  }
  ws["!cols"] = widths.map((wch) => ({ wch }));
  ws["!rows"] = rowHeights;
  ws["!merges"] = merges;
  ws["!margins"] = { left: 0, right: 0, top: 0.2, bottom: 0.75, header: 0.31, footer: 0.2 };
  return ws;
}

const DRAWING_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="4699000" cy="1270000"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;

const DRAWING_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>`;

async function writeWithPageSetup(
  wb: import("xlsx").WorkBook,
  pageSetup: string,
  definedNames: string,
  logo: ArrayBuffer | null,
  headerFooter: string,
): Promise<ArrayBuffer> {
  const XLSX = await loadXlsxStyled();
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buf);
  const sheetFile = zip.file("xl/worksheets/sheet1.xml");
  if (sheetFile) {
    let xml = await sheetFile.async("string");
    if (!xml.includes("<pageSetup")) {
      const tag = `<pageSetup ${pageSetup}/>`;
      if (/<pageMargins[^>]*\/>/.test(xml)) xml = xml.replace(/(<pageMargins[^>]*\/>)/, `$1${tag}`);
      else if (xml.includes("<ignoredErrors")) xml = xml.replace(/<ignoredErrors/, `${tag}<ignoredErrors`);
      else xml = xml.replace("</worksheet>", `${tag}</worksheet>`);
    }
    if (headerFooter && !xml.includes("<headerFooter")) {
      if (/<pageSetup[^>]*\/>/.test(xml)) xml = xml.replace(/(<pageSetup[^>]*\/>)/, `$1${headerFooter}`);
      else xml = xml.replace(/(<pageMargins[^>]*\/>)/, `$1${headerFooter}`);
    }
    zip.file("xl/worksheets/sheet1.xml", xml);
  }
  if (logo) {
    zip.file("xl/media/image1.png", logo);
    zip.file("xl/drawings/drawing1.xml", DRAWING_XML);
    zip.file("xl/drawings/_rels/drawing1.xml.rels", DRAWING_RELS);
    const sheetRelsPath = "xl/worksheets/_rels/sheet1.xml.rels";
    const existingRels = zip.file(sheetRelsPath);
    if (!existingRels) {
      zip.file(
        sheetRelsPath,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`,
      );
    }
    const ctFile = zip.file("[Content_Types].xml");
    if (ctFile) {
      let ct = await ctFile.async("string");
      if (!ct.includes('Extension="png"')) {
        ct = ct.replace("</Types>", '<Default Extension="png" ContentType="image/png"/></Types>');
      }
      if (!ct.includes("/xl/drawings/drawing1.xml")) {
        ct = ct.replace(
          "</Types>",
          '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>',
        );
      }
      zip.file("[Content_Types].xml", ct);
    }
    const sheetFile2 = zip.file("xl/worksheets/sheet1.xml");
    if (sheetFile2) {
      let xml = await sheetFile2.async("string");
      if (!xml.includes("<drawing")) {
        xml = xml.replace("</worksheet>", '<drawing r:id="rId1"/></worksheet>');
      }
      zip.file("xl/worksheets/sheet1.xml", xml);
    }
  }
  const wbFile = zip.file("xl/workbook.xml");
  if (wbFile && definedNames) {
    let xml = await wbFile.async("string");
    if (!xml.includes("<definedNames")) {
      if (xml.includes("<calcPr")) xml = xml.replace(/<calcPr/, `${definedNames}<calcPr`);
      else xml = xml.replace("</workbook>", `${definedNames}</workbook>`);
    }
    zip.file("xl/workbook.xml", xml);
  }
  return zip.generateAsync({ type: "arraybuffer", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function downloadBuffer(buf: ArrayBuffer, filename: string) {
  const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function devisFileName(devis: Devis): string {
  const clean = (s?: string) => (s ?? "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const last = (s?: string) => clean(s).split(" ").filter(Boolean).pop() ?? "";
  const parts: string[] = [String(devis.numero ?? "")].filter(Boolean);
  const client = last(devis.client);
  if (client) parts.push(client);
  const rue = last(devis.adresse);
  if (rue) parts.push(rue);
  const ville = clean(devis.ville).replace(/^\d{5}\s*/, "");
  if (ville) parts.push(ville.replace(/\s+/g, "-"));
  return `${parts.join("-")}.xlsx`;
}

export async function exportDevisToExcel(devis: Devis): Promise<void> {
  const buf = await buildDevisXlsx(devis);
  downloadBuffer(buf, devisFileName(devis));
}

export async function buildDevisXlsx(devis: Devis): Promise<ArrayBuffer> {
  const XLSX = await loadXlsxStyled();

  const rows: Array<Array<CellSpec | null>> = [];
  const merges: SheetSpec["merges"] = [];
  const rowHeights: SheetSpec["rowHeights"] = [];

  function newRow(cells: Array<[col: number, v: unknown, s?: StyleSpec]>, hpt?: number): number {
    const r = rows.length;
    const arr: Array<CellSpec | null> = new Array(7).fill(null);
    for (const [col, v, s] of cells) arr[col] = { v, s };
    rows.push(arr);
    rowHeights.push(hpt ? { hpt } : {});
    return r;
  }
  function empty(n = 1, hpt?: number) {
    for (let i = 0; i < n; i++) newRow([], hpt);
  }
  function merge(r1: number, c1: number, r2: number, c2: number) {
    merges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
  }

  const num = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) ? x : 0);

  const vin = (sz: number, bold = false) => ({ font: { name: "Vinci Sans", sz, bold } });
  const arial = (sz: number, bold = false) => ({ font: { name: "Arial", sz, bold } });
  const arialLabel = { font: { name: "Arial", sz: 10, bold: true, underline: true } };
  const frameRow = (edges: { l?: boolean; r?: boolean; t?: boolean; b?: boolean }, hpt?: number) => {
    const cells: Array<[col: number, v: unknown, s?: StyleSpec]> = [];
    const e = { top: edges.t ? MED : undefined, bottom: edges.b ? MED : undefined };
    cells.push([0, "", { border: { left: MED, ...e } }]);
    for (const col of [1, 2, 3, 4, 5]) cells.push([col, "", { border: e }]);
    cells.push([6, "", { border: { right: MED, ...e } }]);
    return newRow(cells, hpt);
  };
  const B = (o: Partial<Record<"left" | "right" | "top" | "bottom", Border>>): StyleSpec["border"] => o;

  empty(1, 25);
  empty(6);

  newRow(
    [[0, COMPANY.activites[0], { font: { name: "Times New Roman", sz: 14, italic: true, color: { rgb: GRIS } }, alignment: { vertical: "center" } }]],
    18,
  );
  for (let i = 1; i < COMPANY.activites.length; i++) {
    newRow(
      [[0, COMPANY.activites[i], { font: { name: "Times New Roman", sz: 14, bold: true, italic: true }, alignment: { vertical: "center" } }]],
      18,
    );
  }
  empty(1, 14);

  const correspParts = COMPANY.adresse.split(",").map((p) => p.trim());
  const dateVal = new Date(`${devis.date}T00:00:00`);
  const safeDate = Number.isNaN(dateVal.getTime()) ? new Date() : dateVal;

  const rBox1Top = newRow([
    [0, "", { border: { left: MED, top: MED } }],
    [1, "", { border: { right: MED, top: MED } }],
    [3, `DEVIS N° ${devis.numero}`, { ...arial(10, true), alignment: { horizontal: "center", vertical: "center" }, border: { left: MED, top: MED } }],
    [4, "", { border: { top: MED } }],
    [5, "", { border: { top: MED } }],
    [6, "", { border: { right: MED, top: MED } }],
  ]);
  const contactRows: Array<[string, string]> = [
    ["Contact:", COMPANY.contact],
    ["Email:", COMPANY.email],
    ["Tel:", COMPANY.tel],
    ["Corresp.", correspParts[0] ?? ""],
  ];
  for (const [label, value] of contactRows) {
    newRow([
      [0, label, { ...arialLabel, alignment: { horizontal: "center" }, border: { left: MED } }],
      [1, value, { ...arial(10, true), alignment: { horizontal: "center" }, border: { right: MED } }],
      [3, "", { border: { left: MED } }],
      [6, "", { border: { right: MED } }],
    ]);
  }
  const rBox1Bot = rows.length;
  newRow([
    [0, "", { border: { left: MED, bottom: MED } }],
    [1, correspParts[1] ?? "", { ...arial(10, true), alignment: { horizontal: "center" }, border: { right: MED, bottom: MED } }],
    [3, "", { border: { left: MED, bottom: MED } }],
    [4, "", { border: { bottom: MED } }],
    [5, "", { border: { bottom: MED } }],
    [6, "", { border: { right: MED, bottom: MED } }],
  ]);
  merge(rBox1Top, 3, rBox1Bot, 6);

  empty(1, 20.25);

  const rC1 = rows.length;
  newRow([
    [0, "", { border: { left: MED, top: MED } }],
    [1, "", { border: { right: MED, top: MED } }],
    [3, "Date:", { ...arial(10, true), alignment: { horizontal: "center", vertical: "center" }, border: { left: MED, top: MED } }],
    [4, safeDate, { ...arial(10, true), alignment: { horizontal: "center", vertical: "center" }, numFmt: "dd/mm/yyyy", border: { top: MED } }],
    [5, "", { border: { top: MED } }],
    [6, "", { border: { right: MED, top: MED } }],
  ]);
  newRow([
    [0, "Client:", { ...arialLabel, alignment: { horizontal: "center" }, border: { left: MED } }],
    [1, devis.client, { ...arial(10), border: { right: MED } }],
    [3, "", { border: { left: MED } }],
    [6, "", { border: { right: MED } }],
  ]);
  newRow([
    [0, "", { border: { left: MED } }],
    [1, devis.clientAdresse ?? "", { ...arial(10), alignment: { horizontal: "left" }, border: { right: MED } }],
    [3, "", { border: { left: MED } }],
    [6, "", { border: { right: MED } }],
  ], 13.75);
  newRow([
    [0, "", { border: { left: MED } }],
    [1, devis.clientVille ?? "", { ...arial(10), alignment: { horizontal: "left" }, border: { right: MED } }],
    [3, "", { border: { left: MED } }],
    [6, "", { border: { right: MED } }],
  ], 13.75);
  for (let i = 0; i < 1; i++) {
    newRow([
      [0, "", { border: { left: MED } }],
      [1, "", { border: { right: MED } }],
      [3, "", { border: { left: MED } }],
      [6, "", { border: { right: MED } }],
    ], 13.75);
  }
  const rC2Bot = rows.length;
  newRow([
    [0, "", { border: { left: MED, bottom: MED } }],
    [1, "", { border: { right: MED, bottom: MED } }],
    [3, "", { border: { left: MED, bottom: MED } }],
    [4, "", { border: { bottom: MED } }],
    [5, "", { border: { bottom: MED } }],
    [6, "", { border: { right: MED, bottom: MED } }],
  ]);
  merge(rC1, 3, rC2Bot, 3);
  merge(rC1, 4, rC2Bot, 6);

  empty(1, 16);

  const chantierLines = [devis.adresse, devis.ville, devis.complement];
  if (chantierLines.some(Boolean)) {
    for (const line of chantierLines) {
      const r = newRow([[1, line ?? "", { ...vin(14, true), alignment: { horizontal: "center", vertical: "center" } }]], 18);
      merge(r, 1, r, 5);
    }
  }
  empty(1, 16);
  newRow(
    ([0, 1, 2, 3, 4, 5, 6] as const).map((col) => [col, "", { border: { bottom: MED } }]),
    24,
  );

  const rHead1 = rows.length;
  const headMid = { ...vin(16, true), alignment: { horizontal: "center", vertical: "center" } };
  newRow([
    [0, "Art", { ...headMid, border: { left: MED, right: THIN, top: MED } }],
    [1, "Désignation", { ...headMid, border: { left: THIN, right: THIN, top: MED, bottom: THIN } }],
    [2, "", { border: { left: THIN, right: THIN, top: MED, bottom: THIN } }],
    [3, "U", { ...headMid, border: { left: THIN, right: THIN, top: MED } }],
    [4, "Qté", { ...headMid, border: { left: THIN, right: THIN, top: MED } }],
    [5, "P.U.", { ...headMid, border: { left: THIN, right: THIN, top: MED } }],
    [6, "Montant", { ...headMid, border: { left: THIN, right: MED, top: MED } }],
  ], 14);
  const rHead2 = rows.length;
  newRow([
    [0, "", { border: { left: MED, right: THIN, top: THIN } }],
    [1, "", { border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
    [2, "", { border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
    [3, "", { border: { left: THIN, right: THIN, top: THIN } }],
    [4, "", { border: { left: THIN, right: THIN, top: THIN } }],
    [5, "", { border: { left: THIN, right: THIN, top: THIN } }],
    [6, "", { border: { left: THIN, right: MED, top: THIN } }],
  ], 14);
  merge(rHead1, 0, rHead2, 0);
  merge(rHead1, 1, rHead2, 2);
  merge(rHead1, 3, rHead2, 3);
  merge(rHead1, 4, rHead2, 4);
  merge(rHead1, 5, rHead2, 5);
  merge(rHead1, 6, rHead2, 6);

  const gridBorders = (col: number, top: Border = THIN): StyleSpec["border"] => {
    if (col === 0) return { left: MED, right: THIN, top };
    if (col === 1) return { left: THIN, top };
    if (col === 2) return { right: THIN, top };
    if (col === 6) return { left: THIN, right: MED, top };
    return { left: THIN, right: THIN, top };
  };
  const gridRow = (top: Border = THIN, hpt = 16) => {
    newRow(
      ([0, 1, 2, 3, 4, 5, 6] as const).map((col) => [col, "", { border: gridBorders(col, top) }]),
      hpt,
    );
  };

  const verticals = (col: number): StyleSpec["border"] => {
    if (col === 0) return { left: MED, right: THIN };
    if (col === 1) return { left: THIN };
    if (col === 2) return { right: THIN };
    if (col === 6) return { right: MED };
    return { left: THIN, right: THIN };
  };
  const spacerRow = (hpt = 16) => {
    newRow(
      ([0, 1, 2, 3, 4, 5, 6] as const).map((col) => [col, "", { border: verticals(col) }]),
      hpt,
    );
  };

  gridRow(MED);

  const blocks = (devis.sections ?? ARTICLES.map((a) => ({ id: `a${a.n}`, nom: a.nom, baseN: a.n })))
    .map((s) => ({ nom: s.nom, lines: devis.lines.filter((l) => l.sectionId === s.id) }))
    .filter((b) => b.lines.length > 0);

  blocks.forEach(({ nom, lines }, bi) => {
    const rTitle = newRow([
      [0, String(bi + 1), { ...vin(12, true), alignment: { horizontal: "center" }, border: { left: MED, right: THIN, top: THIN, bottom: THIN } }],
      [1, nom, { ...vin(12, true), alignment: { horizontal: "center" }, numFmt: "@", border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
      [2, "", { border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
      [3, "", { border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
      [4, "", { border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
      [5, "", { border: { left: THIN, right: THIN, top: THIN, bottom: THIN } }],
      [6, num(sectionSubtotal(lines)), { ...vin(16, true), alignment: { horizontal: "right" }, numFmt: MONEY, border: { left: THIN, right: MED, top: THIN, bottom: THIN } }],
    ], 21);
    merge(rTitle, 1, rTitle, 2);
    spacerRow();

    lines.forEach((l) => {
      const hLoc = Math.ceil((l.localisation || "").length / 15) * 13 + 5;
      const hDes = Math.ceil((l.designation || "").length / 50) * 14 + 4;
      const r = newRow([
        [0, l.localisation, { ...vin(12, true), alignment: { horizontal: "center", vertical: "center", wrapText: true }, border: verticals(0) }],
        [1, l.designation, { ...vin(14), alignment: { horizontal: "left", vertical: "center", wrapText: true }, border: verticals(1) }],
        [2, "", { ...vin(14), border: verticals(2) }],
        [3, l.unit, { ...vin(14), alignment: { horizontal: "center", vertical: "center" }, border: verticals(3) }],
        [4, num(l.qty), { ...vin(14), alignment: { horizontal: "right", vertical: "center" }, border: verticals(4) }],
        [5, num(l.pu), { ...vin(14), alignment: { vertical: "center" }, numFmt: MONEY, border: verticals(5) }],
        [6, num(l.qty) * num(l.pu), { ...vin(14), alignment: { vertical: "center" }, numFmt: MONEY, border: verticals(6) }],
      ], Math.max(18, hDes, hLoc));
      merge(r, 1, r, 2);
    });
    if (bi < blocks.length - 1) spacerRow();
  });

  spacerRow(18);
  spacerRow(17);

  frameRow({ l: true, r: true, t: true }, 21);
  const totals = devisTotals(devis);
  const GREY = "D9D9D9";
  const totalRow = (label: string, value: number, grey = false) => {
    const f = grey ? GREY : undefined;
    const r = newRow([
      [0, "", { border: { left: MED }, fill: f }],
      [1, label, { ...vin(16, true), alignment: { horizontal: "center" }, fill: f }],
      [2, "", { fill: f }],
      [3, "", { fill: f }],
      [4, "", { fill: f }],
      [5, "", { fill: f }],
      [6, value, { ...vin(16, true), alignment: { horizontal: "right" }, numFmt: MONEY, border: { right: MED }, fill: f }],
    ], 21);
    merge(r, 1, r, 2);
  };
  const innerSpacer = (hpt = 10) => {
    newRow(
      ([0, 1, 2, 3, 4, 5, 6] as const).map((col) => [
        col,
        "",
        col === 0 ? { border: { left: MED } } : col === 6 ? { border: { right: MED } } : {},
      ]),
      hpt,
    );
  };
  const hasRemise = totals.remiseLines.length > 0;
  totalRow(hasRemise ? "SOUS-TOTAL EN € H.T." : "TOTAL EN € H.T.", num(totals.ht));
  for (const r of totals.remiseLines) {
    totalRow(r.label, -num(r.amount));
  }
  if (hasRemise) {
    innerSpacer();
  }
  if (hasRemise) {
    totalRow("TOTAL HT", num(totals.htNet), true);
  }
  for (const r of totals.tvaByRate) {
    totalRow(`TVA ${String(r.rate).replace(".", ",")} %`, num(r.amount), true);
  }
  totalRow("TOTAL EN € T.T.C.", num(totals.ttc), true);
  frameRow({ l: true, r: true, b: true }, 22);

  empty(1, 20);
  newRow([[0, FOOTER.validite, arial(12)]], 20);

  const footerBlock = (title: string, text: string) => {
    const rT = newRow([[0, title, { ...arial(12, true), alignment: { horizontal: "left" } }]], 20);
    merge(rT, 0, rT, 1);
    const hTxt = Math.max(20, Math.ceil((text || "").length / 70) * 14);
    const rX = newRow([[0, text, { ...arial(12), alignment: { horizontal: "left", vertical: "top", wrapText: true } }]], hTxt);
    merge(rX, 0, rX, 6);
  };
  footerBlock("GARANTIES DE PAIEMENT:", FOOTER.garantiesPaiement);
  footerBlock("CONDITIONS DE PAIEMENT:", FOOTER.conditionsPaiement);
  footerBlock("GARANTIE ASSURANCE:", FOOTER.garantieAssurance);
  footerBlock("T.V.A A TAUX REDUIT:", FOOTER.tvaReduite);
  empty(1, 20);
  empty(1, 21);
  empty(1, 21);
  newRow([[4, COMPANY.contact, arial(12)]], 21);

  const ws = buildWorksheet(XLSX, { rows, merges, rowHeights, widths: [18.5, 65.83, 14.33, 7.33, 14, 15.5, 21.33] });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws as never, "Devis");

  const pageSetup = `paperSize="9" orientation="portrait" scale="60"`;
  const definedNames = `<definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">'Devis'!$A$1:$G$${rows.length}</definedName></definedNames>`;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const footerLines = [
    `${COMPANY.forme}  ${COMPANY.nomCommercial}`,
    ` ${COMPANY.adresse.replace(",", " -")}`,
    `Capital ${COMPANY.capital}`,
    `Siret ${COMPANY.siret}`,
    `TVA Intra ${COMPANY.tvaIntra}`,
  ].join("\r\n");
  const headerFooter = `<headerFooter><oddFooter>&amp;C&amp;K000000${esc(footerLines)}&amp;R&amp;K000000Page &amp;P de &amp;N</oddFooter></headerFooter>`;
  const bin = atob(LOGO_NECENS_B64);
  const logo = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) logo[i] = bin.charCodeAt(i);
  return writeWithPageSetup(wb, pageSetup, definedNames, logo.buffer, headerFooter);
}

export async function exportCatalogToExcel(items: CatalogItem[]): Promise<void> {
  const XLSX = await loadXlsxStyled();
  const aoa: unknown[][] = [["Article", "Désignation", "Unité", "PU HT"]];
  for (const i of items) aoa.push([i.article, i.designation, i.unit, i.pu]);
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [8, 90, 8, 10].map((wch) => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Base tarifaire");
  XLSX.writeFile(wb, "Base-tarifaire-Necens-Plus.xlsx");
}

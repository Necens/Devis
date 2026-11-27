"use client";

import { useState } from "react";
import { ARTICLES, type ArticleN, type CatalogItem, eur, uid } from "@/lib/devis";
import { mergeCatalog, parseDevisFile, type ImportReport } from "@/lib/import-devis";
import { exportCatalogToExcel } from "@/lib/export-devis";

type Props = {
  items: CatalogItem[];
  onChange: (items: CatalogItem[]) => void;
  onAddToDevis: (item: CatalogItem) => void;
};

export default function Catalog({ items, onChange, onAddToDevis }: Props) {
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState<(ImportReport & { file: string }) | null>(null);

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setReport(null);
    try {
      const lines = await parseDevisFile(file);
      if (lines.length === 0) {
        setReport({ file: file.name, added: 0, updated: 0, ignored: lines.length });
      } else {
        const { catalog, report: rep } = mergeCatalog(items, lines);
        onChange(catalog);
        setReport({ file: file.name, ...rep });
      }
    } catch {
      setReport({ file: file.name, added: 0, updated: 0, ignored: 0 });
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }
  function update(id: string, patch: Partial<CatalogItem>) {
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function remove(id: string) {
    onChange(items.filter((i) => i.id !== id));
  }

  function add() {
    onChange([
      ...items,
      {
        id: uid(),
        article: 1 as ArticleN,
        localisation: "Général",
        designation: "",
        unit: "m²",
        pu: 0,
      },
    ]);
  }

  return (
    <div>
      <div className="panel" style={{ marginBottom: 12 }}>
        <p style={{ marginTop: 0 }}>
          Base tarifaire par article (métier), issue de vos devis réels. Ajustez les prix à votre
          guise, tout est sauvegardé dans votre navigateur. La colonne « Nb » indique combien de
          devis ont contribué au prix (moyenne automatique à chaque import).
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button className="primary" onClick={add}>
            + Ajouter un poste
          </button>
          <label className="ghost" style={{ cursor: importing ? "default" : "pointer", opacity: importing ? 0.5 : 1 }}>
            {importing ? "Import en cours…" : "⬆ Importer un devis Excel (.xlsx)"}
            <input
              type="file"
              accept=".xlsx,.xls"
              disabled={importing}
              onChange={handleImport}
              style={{ display: "none" }}
            />
          </label>
          <button className="ghost" onClick={() => exportCatalogToExcel(items)}>
            ⬇ Exporter la base (Excel)
          </button>
        </div>
        {report && (
          <p style={{ marginBottom: 0, marginTop: 10 }}>
            <strong>{report.file}</strong> : {report.added} nouveau(x) poste(s),{" "}
            {report.updated} prix mis à jour (moyenne calculée).
            {report.added === 0 &&
              report.updated === 0 &&
              " Aucun poste détecté — vérifiez que le fichier est bien un devis au format Necens Plus."}
          </p>
        )}
      </div>

      <div className="panel">
        <table className="devis-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th style={{ width: 120 }}>Localisation</th>
              <th>Désignation</th>
              <th style={{ width: 70 }}>Unité</th>
              <th className="num" style={{ width: 110 }}>
                Prix HT
              </th>
              <th className="num" style={{ width: 40 }} title="Nombre de devis d'où ce poste est relevé">
                Nb
              </th>
              <th className="no-print" style={{ width: 130 }}></th>
            </tr>
          </thead>
          <tbody>
            {ARTICLES.map((a) => (
              <ArticleBlock
                key={a.n}
                n={a.n}
                nom={a.nom}
                items={items}
                update={update}
                remove={remove}
                onAddToDevis={onAddToDevis}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ArticleBlock({
  n,
  nom,
  items,
  update,
  remove,
  onAddToDevis,
}: {
  n: ArticleN;
  nom: string;
  items: CatalogItem[];
  update: (id: string, patch: Partial<CatalogItem>) => void;
  remove: (id: string) => void;
  onAddToDevis: (item: CatalogItem) => void;
}) {
  const rows = items.filter((i) => i.article === n);
  if (rows.length === 0) return null;
  return (
    <>
      <tr className="article-row">
        <td colSpan={7}>
          {n} — {nom}
        </td>
      </tr>
      {rows.map((item, idx) => (
        <tr key={item.id}>
          <td>{idx + 1}</td>
          <td>
            <input
              value={item.localisation}
              onChange={(e) => update(item.id, { localisation: e.target.value })}
            />
          </td>
          <td>
            <input
              value={item.designation}
              onChange={(e) => update(item.id, { designation: e.target.value })}
            />
          </td>
          <td>
            <input
              value={item.unit}
              onChange={(e) => update(item.id, { unit: e.target.value })}
            />
          </td>
          <td className="num">
            <input
              type="number"
              step="0.01"
              min="0"
              value={item.pu}
              onChange={(e) => update(item.id, { pu: Number(e.target.value) })}
              style={{ textAlign: "right" }}
            />
          </td>
          <td className="num" style={{ color: "var(--muted)" }}>{item.count ?? 1}</td>
          <td className="no-print">
            <button className="ghost" onClick={() => onAddToDevis(item)} title="Ajouter au devis en cours">
              → Devis
            </button>{" "}
            <button className="ghost danger" onClick={() => remove(item.id)}>
              ✕
            </button>
          </td>
        </tr>
      ))}
      <tr>
        <td colSpan={7} style={{ fontSize: 12, color: "var(--muted)" }}>
          {rows.length} poste(s) — sous-total catalogue : {eur(rows.reduce((s, i) => s + i.pu, 0))} (prix unitaires cumulés)
        </td>
      </tr>
    </>
  );
}

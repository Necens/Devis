"use client";

import { useState } from "react";
import {
  ARTICLES,
  COMPANY,
  FOOTER,
  devisTotals,
  eur,
  uid,
  type ArticleN,
  type CatalogItem,
  type Devis,
  type DevisLine,
} from "@/lib/devis";
import { exportDevisToExcel } from "@/lib/export-devis";

type Props = {
  devis: Devis;
  catalog: CatalogItem[];
  onChange: (devis: Devis) => void;
  onSave: () => void;
};

export default function QuoteEditor({ devis, catalog, onChange, onSave }: Props) {
  const totals = devisTotals(devis);
  const [exporting, setExporting] = useState(false);

  async function exportExcel() {
    if (exporting) return;
    setExporting(true);
    try {
      await exportDevisToExcel(devis);
    } finally {
      setExporting(false);
    }
  }

  function patch(p: Partial<Devis>) {
    onChange({ ...devis, ...p });
  }

  function addFromCatalog(item: CatalogItem) {
    const line: DevisLine = {
      id: uid(),
      article: item.article,
      localisation: item.localisation,
      designation: item.designation,
      unit: item.unit,
      qty: 1,
      pu: item.pu,
    };
    patch({ lines: [...devis.lines, line] });
  }

  function addFreeLine(article: ArticleN) {
    patch({
      lines: [
        ...devis.lines,
        {
          id: uid(),
          article,
          localisation: "Général",
          designation: "",
          unit: "u",
          qty: 1,
          pu: 0,
        },
      ],
    });
  }

  function updateLine(id: string, p: Partial<DevisLine>) {
    patch({ lines: devis.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) });
  }

  function removeLine(id: string) {
    patch({ lines: devis.lines.filter((l) => l.id !== id) });
  }

  function moveLine(id: string, dir: -1 | 1) {
    const idx = devis.lines.findIndex((l) => l.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= devis.lines.length) return;
    const lines = [...devis.lines];
    [lines[idx], lines[target]] = [lines[target], lines[idx]];
    patch({ lines });
  }

  return (
    <div>
      <div className="panel devis-header no-print">
        <div>
          <label>N° de devis</label>
          <input value={devis.numero} onChange={(e) => patch({ numero: e.target.value })} />
        </div>
        <div>
          <label>Date</label>
          <input
            type="date"
            value={devis.date}
            onChange={(e) => patch({ date: e.target.value })}
          />
        </div>
        <div>
          <label>Client</label>
          <input
            value={devis.client}
            placeholder="Nom du client"
            onChange={(e) => patch({ client: e.target.value })}
          />
        </div>
        <div>
          <label>Adresse du chantier</label>
          <input
            value={devis.adresse}
            placeholder="Adresse"
            onChange={(e) => patch({ adresse: e.target.value })}
          />
        </div>
        <div>
          <label>Complément (étage, bâtiment…)</label>
          <input
            value={devis.complement}
            onChange={(e) => patch({ complement: e.target.value })}
          />
        </div>
        <div>
          <label>Remise %</label>
          <input
            type="number"
            min="0"
            max="100"
            value={devis.remisePct}
            onChange={(e) => patch({ remisePct: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label>TVA</label>
          <select
            value={devis.tvaRate}
            onChange={(e) => patch({ tvaRate: Number(e.target.value) })}
          >
            <option value={10}>10 % (rénovation)</option>
            <option value={5.5}>5,5 % (rénovation énergétique)</option>
            <option value={20}>20 %</option>
          </select>
        </div>
      </div>

      <div className="print-area">
        <div
          className="print-only"
          style={{ display: "flex", justifyContent: "space-between", gap: 24, marginBottom: 8 }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{COMPANY.nom}</div>
            {COMPANY.activites.map((a) => (
              <div key={a} style={{ fontSize: 12 }}>
                {a}
              </div>
            ))}
            <div style={{ marginTop: 8, fontSize: 12 }}>
              Contact : {COMPANY.contact}
              <br />
              Email : {COMPANY.email}
              <br />
              Tél : {COMPANY.tel}
              <br />
              Corresp. : {COMPANY.adresse}
            </div>
          </div>
          <div style={{ fontSize: 13, textAlign: "right" }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>DEVIS N° {devis.numero}</div>
            <div>Date : {devis.date}</div>
            <div>Client : {devis.client}</div>
            {devis.adresse && <div>{devis.adresse}</div>}
            {devis.complement && <div>{devis.complement}</div>}
            <div style={{ marginTop: 8 }}>{FOOTER.validite}</div>
          </div>
        </div>

        <div className="panel">
          <table className="devis-table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>Art</th>
                <th>Désignation</th>
                <th style={{ width: 60 }}>U</th>
                <th className="num" style={{ width: 70 }}>
                  Qté
                </th>
                <th className="num" style={{ width: 100 }}>
                  P.U. HT
                </th>
                <th className="num" style={{ width: 100 }}>
                  Montant
                </th>
                <th className="no-print" style={{ width: 90 }}></th>
              </tr>
            </thead>
            <tbody>
              {ARTICLES.map((a) => {
                const lines = devis.lines.filter((l) => l.article === a.n);
                if (lines.length === 0) return null;
                return (
                  <ReactBlock key={a.n} n={a.n} nom={a.nom} lines={lines}>
                    {lines.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <input
                            value={l.localisation}
                            onChange={(e) => updateLine(l.id, { localisation: e.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            value={l.designation}
                            placeholder="Désignation"
                            onChange={(e) => updateLine(l.id, { designation: e.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            value={l.unit}
                            onChange={(e) => updateLine(l.id, { unit: e.target.value })}
                          />
                        </td>
                        <td className="num">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={l.qty}
                            style={{ textAlign: "right" }}
                            onChange={(e) => updateLine(l.id, { qty: Number(e.target.value) })}
                          />
                        </td>
                        <td className="num">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={l.pu}
                            style={{ textAlign: "right" }}
                            onChange={(e) => updateLine(l.id, { pu: Number(e.target.value) })}
                          />
                        </td>
                        <td className="num">{eur(l.qty * l.pu)}</td>
                        <td className="no-print" style={{ whiteSpace: "nowrap" }}>
                          <button className="ghost" onClick={() => moveLine(l.id, -1)} title="Monter">
                            ↑
                          </button>{" "}
                          <button className="ghost" onClick={() => moveLine(l.id, 1)} title="Descendre">
                            ↓
                          </button>{" "}
                          <button className="ghost danger" onClick={() => removeLine(l.id)}>
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="article-row">
                      <td colSpan={5}>Sous-total {a.nom}</td>
                      <td className="num">{eur(lines.reduce((s, l) => s + l.qty * l.pu, 0))}</td>
                      <td className="no-print"></td>
                    </tr>
                  </ReactBlock>
                );
              })}
              {devis.lines.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "var(--muted)" }}>
                    Aucune ligne. Ajoutez des postes depuis la base tarifaire ou ci-dessous.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {devis.notes && (
          <div className="panel" style={{ marginTop: 10 }}>
            <label style={{ fontSize: 12, color: "var(--muted)" }}>Notes / réserves</label>
            <div>{devis.notes}</div>
          </div>
        )}

        <div className="totals">
          <table>
            <tbody>
              <tr>
                <td>Total HT</td>
                <td>{eur(totals.ht)}</td>
              </tr>
              {devis.remisePct > 0 && (
                <tr>
                  <td>Remise {devis.remisePct} %</td>
                  <td>- {eur(totals.remise)}</td>
                </tr>
              )}
              <tr>
                <td>TVA {devis.tvaRate} %</td>
                <td>{eur(totals.tva)}</td>
              </tr>
              <tr className="ttc">
                <td>Total TTC</td>
                <td>{eur(totals.ttc)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="print-only" style={{ marginTop: 16, fontSize: 11 }}>
          <p style={{ fontWeight: 700, margin: "8px 0 2px" }}>GARANTIES DE PAIEMENT :</p>
          <p style={{ margin: "0 0 8px" }}>{FOOTER.garantiesPaiement}</p>
          <p style={{ fontWeight: 700, margin: "8px 0 2px" }}>CONDITIONS DE PAIEMENT :</p>
          <p style={{ margin: "0 0 8px" }}>{FOOTER.conditionsPaiement}</p>
          <p style={{ fontWeight: 700, margin: "8px 0 2px" }}>GARANTIE ASSURANCE :</p>
          <p style={{ margin: "0 0 8px" }}>{FOOTER.garantieAssurance}</p>
          <p style={{ fontWeight: 700, margin: "8px 0 2px" }}>T.V.A A TAUX REDUIT :</p>
          <p style={{ margin: "0 0 8px" }}>{FOOTER.tvaReduite}</p>
          <p style={{ textAlign: "right", margin: "24px 8px 0", fontWeight: 600 }}>
            {COMPANY.contact}
          </p>
        </div>
      </div>

      <div className="panel no-print" style={{ marginTop: 12 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <select
            defaultValue=""
            onChange={(e) => {
              const item = catalog.find((c) => c.id === e.target.value);
              if (item) addFromCatalog(item);
              e.target.value = "";
            }}
            style={{ maxWidth: 420 }}
          >
            <option value="">+ Ajouter un poste depuis la base tarifaire…</option>
            {catalog.map((c) => (
              <option key={c.id} value={c.id}>
                {c.article} — {c.designation} ({eur(c.pu)} / {c.unit})
              </option>
            ))}
          </select>
          {ARTICLES.map((a) => (
            <button key={a.n} className="ghost" onClick={() => addFreeLine(a.n)}>
              + Ligne {a.n}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 10 }}>
          <label style={{ fontSize: 12, color: "var(--muted)" }}>Notes / réserves</label>
          <textarea
            value={devis.notes}
            placeholder="Ex : surfaces à vérifier après dépose"
            onChange={(e) => patch({ notes: e.target.value })}
          />
        </div>
        <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
          <button className="primary" onClick={onSave}>
            💾 Enregistrer le devis
          </button>
          <button className="ghost" onClick={() => window.print()}>
            🖨 Imprimer / PDF
          </button>
          <button className="ghost" onClick={exportExcel} disabled={exporting}>
            {exporting ? "Export en cours…" : "📊 Exporter Excel"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReactBlock({
  n,
  nom,
  children,
}: {
  n: ArticleN;
  nom: string;
  lines: DevisLine[];
  children: React.ReactNode;
}) {
  return (
    <>
      <tr className="article-row">
        <td colSpan={7}>
          {n} — {nom}
        </td>
      </tr>
      {children}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  ARTICLES,
  COMPANY,
  FOOTER,
  devisTotals,
  remisesOf,
  budgetOf,
  type Remise,
  eur,
  fixedSectionId,
  uid,
  type CatalogItem,
  type Devis,
  type DevisLine,
  type DevisSection,
} from "@/lib/devis";
import { exportDevisToExcel } from "@/lib/export-devis";
import { LOGO_NECENS_B64 } from "@/lib/logo-necens";

type Props = {
  devis: Devis;
  catalog: CatalogItem[];
  localisations?: string[];
  onChange: (devis: Devis) => void;
  onSave: () => void;
  onCatalogChange: (items: CatalogItem[]) => void;
  onLocalisationsChange?: (items: string[]) => void;
};

export default function QuoteEditor({
  devis,
  catalog,
  localisations = [],
  onChange,
  onSave,
  onCatalogChange,
  onLocalisationsChange = () => {},
}: Props) {
  const totals = devisTotals(devis);
  const remiseList = remisesOf(devis);

  function addRemise() {
    patch({ remises: [...remiseList, { type: "pct", val: 0 }], remisePct: 0 });
  }
  function updateRemise(i: number, p: Partial<Remise>) {
    patch({ remises: remiseList.map((r, j) => (j === i ? { ...r, ...p } : r)), remisePct: 0 });
  }
  function removeRemise(i: number) {
    patch({ remises: remiseList.filter((_, j) => j !== i), remisePct: 0 });
  }

  function parseLocs(v: string): string[] {
    return (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  }

  function addLocToLine(id: string, loc: string) {
    const line = devis.lines.find((l) => l.id === id);
    if (!line) return;
    const cur = parseLocs(line.localisation);
    if (!cur.includes(loc)) updateLine(id, { localisation: [...cur, loc].join(", ") });
  }
  const displayedSections = (devis.sections ?? [])
    .map((s) => ({ sec: s, lines: devis.lines.filter((l) => l.sectionId === s.id) }))
    .filter((b) => b.lines.length > 0);
  const dragIdRef = useRef<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [suiviAll, setSuiviAll] = useState(false);
  const suiviCols = suiviAll ? 6 : 0;
  const rates = [...new Set([...(devis.tvaRates ?? [5.5, 10, 20]), devis.tvaRate])].sort((a, b) => a - b);

  function addTvaRate() {
    const raw = window.prompt("Nouveau taux de TVA (%)", "");
    if (raw === null) return;
    const v = Number(raw.replace(",", "."));
    if (!Number.isFinite(v) || v < 0 || v > 100) {
      if (raw !== "") alert("Taux invalide.");
      return;
    }
    patch({
      tvaRates: [...new Set([...(devis.tvaRates ?? [5.5, 10, 20]), v])].sort((a, b) => a - b),
      tvaRate: v,
    });
  }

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
      sectionId: fixedSectionId(item.article),
      localisation: item.localisation,
      designation: item.designation,
      unit: item.unit,
      qty: 1,
      pu: item.pu,
    };
    patch({ lines: [...devis.lines, line] });
  }

  function addFreeLine(baseN: number) {
    patch({
      sections: (devis.sections ?? []).some((s) => s.id === fixedSectionId(baseN))
        ? devis.sections
        : [...(devis.sections ?? []), { id: fixedSectionId(baseN), nom: ARTICLES[baseN - 1].nom, baseN }],
      lines: [
        ...devis.lines,
        {
          id: uid(),
          sectionId: fixedSectionId(baseN),
          localisation: "Général",
          designation: "",
          unit: "u",
          qty: 1,
          pu: 0,
        },
      ],
    });
  }

  function addSection() {
    const name = window.prompt("Nom de l'ensemble :", "");
    const n = (name ?? "").trim();
    if (!n) return;
    const secId = `c${Date.now().toString(36)}`;
    patch({
      sections: [...(devis.sections ?? []), { id: secId, nom: n.toUpperCase() } as DevisSection],
      lines: [
        ...devis.lines,
        {
          id: uid(),
          sectionId: secId,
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

  function addLineToSection(sectionId: string) {
    patch({
      lines: [
        ...devis.lines,
        {
          id: uid(),
          sectionId,
          localisation: "Général",
          designation: "",
          unit: "u",
          qty: 1,
          pu: 0,
        },
      ],
    });
  }

  function renameSection(id: string, nom: string) {
    patch({ sections: (devis.sections ?? []).map((s) => (s.id === id ? { ...s, nom } : s)) });
  }

  function dropSection(targetId: string, e: React.DragEvent) {
    e.preventDefault();
    const dragId = dragIdRef.current;
    dragIdRef.current = null;
    if (!dragId || dragId === targetId) return;
    const sections = [...(devis.sections ?? [])];
    const from = sections.findIndex((s) => s.id === dragId);
    if (from < 0) return;
    const [moved] = sections.splice(from, 1);
    const to = sections.findIndex((s) => s.id === targetId);
    if (to < 0) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    sections.splice(before ? to : to + 1, 0, moved);
    patch({ sections });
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
          <label>Adresse du client</label>
          <input
            value={devis.clientAdresse ?? ""}
            placeholder="Adresse du client"
            onChange={(e) => patch({ clientAdresse: e.target.value })}
          />
        </div>
        <div>
          <label>Ville + CP du client</label>
          <input
            value={devis.clientVille ?? ""}
            placeholder="75012 Paris"
            onChange={(e) => patch({ clientVille: e.target.value })}
          />
        </div>
        <div>
          <label>Adresse du chantier (rue)</label>
          <input
            value={devis.adresse}
            placeholder="N° et rue"
            onChange={(e) => patch({ adresse: e.target.value })}
          />
        </div>
        <div>
          <label>Ville + code postal</label>
          <input
            value={devis.ville ?? ""}
            placeholder="75012 Paris"
            onChange={(e) => patch({ ville: e.target.value })}
          />
        </div>
        <div>
          <label>Divers (étage, bâtiment…)</label>
          <input
            value={devis.complement}
            onChange={(e) => patch({ complement: e.target.value })}
          />
        </div>
        <div>
          <label>Remises (cumulables)</label>
          <div className="remises-list">
            {remiseList.map((r, i) => (
              <div key={i} className="remise-row">
                <select
                  value={r.type}
                  onChange={(e) => updateRemise(i, { type: e.target.value as "pct" | "ht" | "ttc" })}
                >
                  <option value="pct">%</option>
                  <option value="ht">€ HT</option>
                  <option value="ttc">€ TTC</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step={r.type === "pct" ? "1" : "0.01"}
                  value={r.val}
                  onChange={(e) => updateRemise(i, { val: Number(e.target.value) || 0 })}
                />
                <button
                  className="ghost danger"
                  title="Supprimer cette remise"
                  onClick={() => removeRemise(i)}
                >
                  ✕
                </button>
              </div>
            ))}
            <button className="ghost" onClick={addRemise}>
              ＋ Ajouter une remise
            </button>
          </div>
        </div>
        <div>
          <label>TVA</label>
          <select
            value={devis.tvaRate}
            onChange={(e) => {
              if (e.target.value === "__add__") {
                addTvaRate();
                return;
              }
              patch({ tvaRate: Number(e.target.value) });
            }}
          >
            {rates.map((r) => (
              <option key={r} value={r}>
                {String(r).replace(".", ",")} %
                {r === 10 ? " (rénovation)" : r === 5.5 ? " (rénovation énergétique)" : ""}
              </option>
            ))}
            <option value="__add__">＋ Nouveau taux…</option>
          </select>
        </div>
      </div>

      <div className="print-area">
        <div className="print-only">
          <img src={`data:image/png;base64,${LOGO_NECENS_B64}`} alt="NECENS PLUS" className="devis-logo" />
          <div className="devis-activities">
            {COMPANY.activites.map((a, i) => (
              <div key={a} className={i === 0 ? "act-first" : undefined}>
                {a}
              </div>
            ))}
          </div>
          <div className="devis-head-cols">
            <div>
              <div className="devis-contact-box">
                <div className="row">
                  <span className="lbl">Contact:</span>
                  <span className="val">{COMPANY.contact}</span>
                </div>
                <div className="row">
                  <span className="lbl">Email:</span>
                  <span className="val">{COMPANY.email}</span>
                </div>
                <div className="row">
                  <span className="lbl">Tel:</span>
                  <span className="val">{COMPANY.tel}</span>
                </div>
                <div className="row">
                  <span className="lbl">Corresp.</span>
                  <span className="val">{COMPANY.adresse.split(",")[0]}</span>
                </div>
                <div className="row">
                  <span className="lbl"></span>
                  <span className="val">{COMPANY.adresse.split(",")[1]?.trim()}</span>
                </div>
              </div>
              <div className="devis-client-box">
                <div className="row">
                  <span className="lbl">Client:</span>
                  <span className="val">{devis.client}</span>
                </div>
                <div className="row">
                  <span className="lbl"></span>
                  <span className="val left">{devis.clientAdresse ?? ""}</span>
                </div>
                <div className="row">
                  <span className="lbl"></span>
                  <span className="val left">{devis.clientVille ?? ""}</span>
                </div>
              </div>
            </div>
            <div>
              <div className="devis-num-box">DEVIS N° {devis.numero}</div>
              <div className="devis-date-box">
                <span>Date:</span>
                <span>{new Date(`${devis.date}T00:00:00`).toLocaleDateString("fr-FR")}</span>
              </div>
            </div>
          </div>
          {[devis.adresse, devis.ville, devis.complement].some(Boolean) && (
            <div className="devis-chantier">
              {[devis.adresse, devis.ville, devis.complement].map((l, i) => (
                <div key={i}>{l || "\u00A0"}</div>
              ))}
            </div>
          )}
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
                <th className="num" style={{ width: 60 }}>TVA %</th>
                <th className="num" style={{ width: 100 }}>
                  Montant
                </th>
                <th className="no-print" style={{ width: 34 }}></th>
                {suiviAll && (
                  <>
                    <th className="num no-print" style={{ width: 110 }}>Budget PU</th>
                    <th className="num no-print" style={{ width: 90 }}>Budget ST</th>
                    <th className="num no-print" style={{ width: 90 }}>Marge HT</th>
                    <th className="num no-print" style={{ width: 70 }}>Marge %</th>
                    <th className="num no-print" style={{ width: 80 }}>Av. %</th>
                    <th className="num no-print" style={{ width: 90 }}>Av. HT</th>
                    <th className="no-print" style={{ width: 160 }}>Commentaire</th>
                  </>
                )}
                <th className="no-print" style={{ width: 90 }}></th>
              </tr>
            </thead>
            <tbody>
              {displayedSections.map(({ sec, lines }, si) => {
                return (
                  <ReactBlock
                    key={sec.id}
                    n={si + 1}
                    nom={sec.nom}
                    lines={lines}
                    colSpan={10 + suiviCols}
                    onDragStart={() => {
                      dragIdRef.current = sec.id;
                    }}
                    onDrop={(e) => dropSection(sec.id, e)}
                    onAddLine={() => addLineToSection(sec.id)}
                    onRename={(v) => renameSection(sec.id, v)}
                  >
                    {lines.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <div className="loc-cell">
                            <div className="loc-chips">
                              {parseLocs(l.localisation).map((p) => (
                                <span key={p} className="loc-chip">
                                  {p}
                                  <button
                                    title="Retirer cette pièce"
                                    onClick={() =>
                                      updateLine(l.id, {
                                        localisation: parseLocs(l.localisation)
                                          .filter((x) => x !== p)
                                          .join(", "),
                                      })
                                    }
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))}
                            </div>
                            <select
                              value=""
                              onChange={(e) => {
                                const v = e.target.value;
                                if (!v) return;
                                if (v === "__add__") {
                                  const name = window.prompt("Nouvelle pièce :", "");
                                  const n = (name ?? "").trim();
                                  if (n) {
                                    onLocalisationsChange(
                                      localisations.includes(n) ? localisations : [...localisations, n],
                                    );
                                    addLocToLine(l.id, n);
                                  }
                                  return;
                                }
                                addLocToLine(l.id, v);
                              }}
                            >
                              <option value="">＋ pièce</option>
                              {parseLocs(l.localisation)
                                .filter((p) => !localisations.includes(p))
                                .map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              {localisations
                                .filter((p) => !parseLocs(l.localisation).includes(p))
                                .map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              <option value="__add__">＋ Nouvelle pièce…</option>
                            </select>
                          </div>
                        </td>
                        <td>
                          <DesignationInput
                            value={l.designation}
                            article={sec.baseN ?? 0}
                            catalog={catalog}
                            onChange={(v) => updateLine(l.id, { designation: v })}
                            onCatalogChange={onCatalogChange}
                            onPick={(item) =>
                              updateLine(l.id, {
                                designation: item.designation,
                                unit: item.unit,
                                pu: item.pu,
                              })
                            }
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
                        <td className="num">
                          <select
                            value={l.tva ?? devis.tvaRate}
                            onChange={(e) => updateLine(l.id, { tva: Number(e.target.value) })}
                          >
                            {[...new Set([...rates, l.tva ?? devis.tvaRate])]
                              .sort((a, b) => a - b)
                              .map((r) => (
                                <option key={r} value={r}>
                                  {String(r).replace(".", ",")} %
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="num">{eur(l.qty * l.pu)}</td>
                        <td className="no-print" style={{ textAlign: "center" }}>
                          <button
                            className="ghost"
                            title="Afficher/masquer le suivi (budget, marge, avancement)"
                            onClick={() => setSuiviAll(!suiviAll)}
                          >
                            📊
                          </button>
                        </td>
                        {suiviAll && (
                          <>
                            <td className="num no-print">
                              <input
                                value={l.budgetPu ?? ""}
                                placeholder="12,5 ou =10+2*5"
                                title="Budget unitaire : nombre simple (multiplié par la quantité) ou formule =10+2*5"
                                style={{ textAlign: "right", minWidth: 90 }}
                                onChange={(e) => updateLine(l.id, { budgetPu: e.target.value })}
                              />
                            </td>
                            <td className="num no-print" title={budgetOf(l.qty, l.budgetPu, l.budgetSt).detail}>
                              {eur(budgetOf(l.qty, l.budgetPu, l.budgetSt).st)}
                            </td>
                            <td className="num no-print">{eur(l.qty * l.pu - budgetOf(l.qty, l.budgetPu, l.budgetSt).st)}</td>
                            <td className="num no-print">
                              {l.qty * l.pu !== 0
                                ? `${(((l.qty * l.pu - budgetOf(l.qty, l.budgetPu, l.budgetSt).st) / (l.qty * l.pu)) * 100).toFixed(0).replace(".", ",")} %`
                                : "—"}
                            </td>
                            <td className="num no-print">
                              <input
                                type="number"
                                step="5"
                                min="0"
                                max="100"
                                value={l.avancementPct ?? 0}
                                style={{ textAlign: "right" }}
                                onChange={(e) => updateLine(l.id, { avancementPct: Number(e.target.value) || 0 })}
                              />
                            </td>
                            <td className="num no-print">{eur(((l.avancementPct ?? 0) / 100) * l.qty * l.pu)}</td>
                            <td className="no-print">
                              <input
                                value={l.commentaire ?? ""}
                                onChange={(e) => updateLine(l.id, { commentaire: e.target.value })}
                              />
                            </td>
                          </>
                        )}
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
                      <td colSpan={6}>Sous-total {sec.nom}</td>
                      <td className="num">{eur(lines.reduce((s, l) => s + l.qty * l.pu, 0))}</td>
                      <td className="no-print"></td>
                      {suiviAll && (
                        <>
                          <td className="num no-print"></td>
                          <td className="num no-print">{eur(lines.reduce((s, l) => s + budgetOf(l.qty, l.budgetPu, l.budgetSt).st, 0))}</td>
                          <td className="num no-print">
                            {eur(lines.reduce((s, l) => s + l.qty * l.pu - budgetOf(l.qty, l.budgetPu, l.budgetSt).st, 0))}
                          </td>
                          <td className="num no-print">
                            {(() => {
                              const m = lines.reduce((s, l) => s + l.qty * l.pu, 0);
                              return m !== 0
                                ? `${((lines.reduce((s, l) => s + l.qty * l.pu - budgetOf(l.qty, l.budgetPu, l.budgetSt).st, 0) / m) * 100).toFixed(0).replace(".", ",")} %`
                                : "—";
                            })()}
                          </td>
                          <td className="num no-print">
                            {(() => {
                              const m = lines.reduce((s, l) => s + l.qty * l.pu, 0);
                              const av = lines.reduce((s, l) => s + ((l.avancementPct ?? 0) / 100) * l.qty * l.pu, 0);
                              return m !== 0 ? `${((av / m) * 100).toFixed(0).replace(".", ",")} %` : "—";
                            })()}
                          </td>
                          <td className="num no-print">
                            {eur(lines.reduce((s, l) => s + ((l.avancementPct ?? 0) / 100) * l.qty * l.pu, 0))}
                          </td>
                          <td className="no-print"></td>
                        </>
                      )}
                      <td className="no-print"></td>
                    </tr>
                  </ReactBlock>
                );
              })}
              {devis.lines.length === 0 && (
                <tr>
                  <td colSpan={10 + suiviCols} style={{ textAlign: "center", color: "var(--muted)" }}>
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
                <td>{totals.remiseLines.length > 0 ? "Sous-total HT" : "Total HT"}</td>
                <td>{eur(totals.ht)}</td>
              </tr>
              {totals.remiseLines.map((r, i) => (
                <tr key={i}>
                  <td>{r.label}</td>
                  <td>- {eur(r.amount)}</td>
                </tr>
              ))}
              {totals.remiseLines.length > 0 && <tr className="totals-spacer" />}
              {totals.remiseLines.length > 0 && (
                <tr className="grey">
                  <td>TOTAL HT</td>
                  <td>{eur(totals.htNet)}</td>
                </tr>
              )}
              {totals.tvaByRate.map((r) => (
                <tr key={r.rate} className="grey">
                  <td>TVA {String(r.rate).replace(".", ",")} %</td>
                  <td>{eur(r.amount)}</td>
                </tr>
              ))}
              <tr className="ttc grey">
                <td>Total TTC</td>
                <td>{eur(totals.ttc)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="print-only devis-footer">
          <p className="prix-valeurs">{FOOTER.validite}</p>
          <p className="fb-title">GARANTIES DE PAIEMENT :</p>
          <p className="fb-text">{FOOTER.garantiesPaiement}</p>
          <p className="fb-title">CONDITIONS DE PAIEMENT :</p>
          <p className="fb-text">{FOOTER.conditionsPaiement}</p>
          <p className="fb-title">GARANTIE ASSURANCE :</p>
          <p className="fb-text">{FOOTER.garantieAssurance}</p>
          <p className="fb-title">T.V.A A TAUX REDUIT :</p>
          <p className="fb-text">{FOOTER.tvaReduite}</p>
          <p className="devis-signature">{COMPANY.contact}</p>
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
              + {a.nom}
            </button>
          ))}
          <button className="ghost" onClick={addSection} title="Créer un ensemble avec un nom libre">
            ＋ Ensemble libre…
          </button>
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
          <button className="ghost" onClick={() => setSuiviAll(!suiviAll)}>
            {suiviAll ? "Masquer le suivi" : "📊 Suivi marge/avancement"}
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
  onDragStart,
  onDrop,
  onAddLine,
  onRename,
  colSpan,
}: {
  n: number;
  nom: string;
  lines: DevisLine[];
  children: React.ReactNode;
  colSpan: number;
  onDragStart: () => void;
  onDrop: (e: React.DragEvent) => void;
  onAddLine: () => void;
  onRename: (nom: string) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(nom);
  return (
    <>
      <tr
        className="article-row"
        draggable
        title="Glisser pour déplacer cet ensemble"
        onDragStart={onDragStart}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        <td colSpan={colSpan}>
          <div className="sec-head">
            {renaming ? (
              <input
                className="sec-rename"
                autoFocus
                draggable={false}
                value={draft}
                onMouseDown={(e) => e.stopPropagation()}
                onDragStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDoubleClick={(e) => e.stopPropagation()}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                  const v = draft.trim();
                  setRenaming(false);
                  if (v && v !== nom) onRename(v);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  if (e.key === "Escape") {
                    setDraft(nom);
                    setRenaming(false);
                  }
                }}
              />
            ) : (
              <span
                draggable={false}
                onDragStart={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setDraft(nom);
                  setRenaming(true);
                }}
                title="Double-cliquez pour renommer cet ensemble"
              >
                {n} — {nom}
              </span>
            )}
            <span className="sec-tools">
              <button
                className="ghost sec-add"
                title="Renommer cet ensemble"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setDraft(nom);
                  setRenaming(true);
                }}
              >
                ✎
              </button>
              <button
                className="ghost sec-add"
                title="Ajouter une ligne dans cet ensemble"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onAddLine();
                }}
              >
                ＋ ligne
              </button>
            </span>
          </div>
        </td>
      </tr>
      {children}
    </>
  );
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function DesignationInput({
  value,
  article,
  catalog,
  onChange,
  onPick,
  onCatalogChange,
}: {
  value: string;
  article: number;
  catalog: CatalogItem[];
  onChange: (v: string) => void;
  onPick: (item: CatalogItem) => void;
  onCatalogChange: (items: CatalogItem[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ designation: string; unit: string; pu: string } | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const q = norm(value);
  const pool = q ? catalog.filter((i) => norm(i.designation).includes(q)) : catalog;
  const sameArt = pool.filter((i) => i.article === article);
  const suggestions = (sameArt.length > 0 ? sameArt : pool)
    .slice()
    .sort(
      (a, b) =>
        (b.count ?? 1) - (a.count ?? 1) ||
        a.designation.localeCompare(b.designation, "fr"),
    );

  useEffect(() => {
    const el = listRef.current?.querySelector("li.active");
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function openEdit(item: CatalogItem) {
    setEditingId(item.id);
    setDraft({ designation: item.designation, unit: item.unit, pu: String(item.pu) });
  }
  function saveEdit() {
    if (!editingId || !draft) return;
    const pu = Number(draft.pu.replace(",", "."));
    onCatalogChange(
      catalog.map((i) =>
        i.id === editingId
          ? { ...i, designation: draft.designation, unit: draft.unit, pu: Number.isFinite(pu) ? pu : i.pu }
          : i,
      ),
    );
    setEditingId(null);
    setDraft(null);
  }
  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
  }
  function deleteItem(item: CatalogItem) {
    if (!window.confirm(`Supprimer ce poste de la base tarifaire ?\n\n${item.designation}`)) return;
    onCatalogChange(catalog.filter((i) => i.id !== item.id));
    if (editingId === item.id) cancelEdit();
  }

  return (
    <div
      className="desig-wrap"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <input
        value={value}
        placeholder="Désignation"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (editingId) return;
          if (!open || suggestions.length === 0) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, suggestions.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            const s = suggestions[active];
            if (s) {
              onPick(s);
              setOpen(false);
            }
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && suggestions.length > 0 && (
        <ul className="desig-suggestions" ref={listRef}>
          {suggestions.map((s, i) => (
            <li
              key={s.id}
              className={`${i === active ? "active" : ""} ${editingId === s.id ? "editing" : ""}`}
              onMouseDown={(e) => {
                if (editingId === s.id) return;
                e.preventDefault();
                onPick(s);
                setOpen(false);
              }}
            >
              {editingId === s.id && draft ? (
                <div className="desig-edit" onMouseDown={(e) => e.stopPropagation()}>
                  <input
                    value={draft.designation}
                    onChange={(e) => setDraft({ ...draft, designation: e.target.value })}
                  />
                  <input
                    className="desig-edit-unit"
                    value={draft.unit}
                    onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                  />
                  <input
                    className="desig-edit-pu"
                    type="number"
                    step="0.01"
                    min="0"
                    value={draft.pu}
                    onChange={(e) => setDraft({ ...draft, pu: e.target.value })}
                  />
                  <button className="primary" onMouseDown={(e) => e.preventDefault()} onClick={saveEdit}>
                    Enregistrer
                  </button>
                  <button className="ghost" onMouseDown={(e) => e.preventDefault()} onClick={cancelEdit}>
                    Annuler
                  </button>
                </div>
              ) : (
                <>
                  <span>{s.designation}</span>
                  <span className="desig-meta">
                    - {s.unit} · {s.pu.toFixed(2)} €
                  </span>
                  <span className="desig-actions">
                    <button
                      className="ghost"
                      title="Placer dans le devis"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPick(s);
                        setOpen(false);
                      }}
                    >
                      ＋
                    </button>
                    <button
                      className="ghost"
                      title="Modifier dans la base tarifaire"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(s);
                      }}
                    >
                      ✎
                    </button>
                    <button
                      className="ghost danger"
                      title="Supprimer de la base tarifaire"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteItem(s);
                      }}
                    >
                      ✕
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

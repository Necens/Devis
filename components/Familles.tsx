"use client";

import { useMemo, useState } from "react";
import { ARTICLES, eur, type ArticleN, type CatalogItem, type DevisLine } from "@/lib/devis";
import { buildFamillesStats, type FamilleStats } from "@/lib/familles";

type Props = {
  catalog: CatalogItem[];
  onAddLine: (line: Omit<DevisLine, "id">) => void;
};

export default function Familles({ catalog, onAddLine }: Props) {
  const stats = useMemo(() => buildFamillesStats(catalog), [catalog]);
  const [openFamille, setOpenFamille] = useState<string | null>(null);

  function addToDevis(s: FamilleStats) {
    onAddLine({
      article: s.article as ArticleN,
      localisation: "Général",
      designation: s.famille,
      unit: s.unite,
      qty: 1,
      pu: s.puMoyen,
    });
  }

  const groupes = ARTICLES.map((a) => ({
    ...a,
    familles: stats.filter((s) => s.article === a.n),
  })).filter((g) => g.familles.length > 0);

  return (
    <div>
      <div className="panel" style={{ marginBottom: 12 }}>
        <p style={{ marginTop: 0 }}>
          <strong>Postes types</strong> : vos 498 postes regroupés par famille de travaux. Le PU
          moyen est la moyenne pondérée des devis où la famille apparaît (min–max pour voir la
          dispersion). La colonne « Fourniture » donne le prix matériel relevé sur les sites
          fournisseurs — le reste du PU est la main-d&apos;œuvre + pose.
        </p>
        <p className="hint" style={{ marginTop: 0 }}>
          Sources relevées en ligne (Leroy Merlin, IKEA…) à date : ragréage, carrelage, stratifié,
          peinture. Les autres fourchettes sont indicatives — remplacez-les par vos prix négociés
          chez vos fournisseurs.
        </p>
        <p className="hint" style={{ marginTop: 0 }}>
          <span className="badge-warn" title="Prix hétérogène ou relevé unique — vérifiez avant d'utiliser ce tarif">⚠ hétérogène</span>{" "}
          = fourchette de prix large ou un seul devis source : vérifiez avant d&apos;utiliser ce
          tarif. Unité « forf. » = forfait spécifique à un chantier, non transposable tel quel.
        </p>
      </div>

      {groupes.map((g) => (
        <div key={g.n} className="panel" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 15, color: "var(--accent)" }}>
            {g.n} — {g.nom}
          </h2>
          <table className="devis-table">
            <thead>
              <tr>
                <th>Famille</th>
                <th style={{ width: 60 }}>Unité</th>
                <th className="num" style={{ width: 70 }}>Postes</th>
                <th className="num" style={{ width: 80 }}>Relevés</th>
                <th className="num" style={{ width: 100 }}>PU moyen</th>
                <th className="num" style={{ width: 140 }}>Min – Max</th>
                <th className="num" style={{ width: 110 }}>Fourniture</th>
                <th className="no-print" style={{ width: 80 }}></th>
              </tr>
            </thead>
            <tbody>
              {g.familles.map((s) => {
                const key = `${s.article}|${s.famille}|${s.unite}`;
                const open = openFamille === key;
                return (
                  <FamilleRow
                    key={key}
                    s={s}
                    open={open}
                    onToggle={() => setOpenFamille(open ? null : key)}
                    onAdd={() => addToDevis(s)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

function FamilleRow({
  s,
  open,
  onToggle,
  onAdd,
}: {
  s: FamilleStats;
  open: boolean;
  onToggle: () => void;
  onAdd: () => void;
}) {
  return (
    <>
      <tr>
        <td>
          <button
            className="ghost"
            onClick={onToggle}
            style={{ padding: "0 6px", marginRight: 6 }}
            title="Voir quelques exemples"
          >
            {open ? "▾" : "▸"}
          </button>
          {s.famille}{" "}
          {s.heterogene && (
            <span
              className="badge-warn"
              title="Prix hétérogène ou relevé unique — vérifiez avant d'utiliser ce tarif"
            >
              ⚠ hétérogène
            </span>
          )}
          {s.unite === "forf." && (
            <span
              className="badge-muted"
              title="Forfait spécifique à un chantier — non transposable"
            >
              forf. chantier
            </span>
          )}
          {open && (
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
              {s.exemples.map((e, i) => (
                <div key={i}>• {e}</div>
              ))}
            </div>
          )}
          {s.fourniture && (
            <div style={{ fontSize: 11, color: "var(--muted)" }}>
              {s.fourniture.source}
              {s.partFourniture !== undefined && (
                <> — fourniture ≈ {s.partFourniture} % du PU</>
              )}
            </div>
          )}
        </td>
        <td>{s.unite}</td>
        <td className="num">{s.nPostes}</td>
        <td className="num">{s.nReleves}</td>
        <td className="num">
          <strong>{eur(s.puMoyen)}</strong>
        </td>
        <td className="num" style={{ fontSize: 12, color: "var(--muted)" }}>
          {eur(s.puMin)} – {eur(s.puMax)}
        </td>
        <td className="num" style={{ fontSize: 12 }}>
          {s.fourniture ? (
            <>
              {eur(s.fourniture.prix)}/{s.fourniture.unite}
              <div style={{ color: s.fourniture.mode === "relevé en ligne" ? "var(--accent)" : "var(--muted)" }}>
                {s.fourniture.mode === "relevé en ligne" ? "✔ relevé en ligne" : "~ fourchette"}
              </div>
            </>
          ) : (
            "—"
          )}
        </td>
        <td className="no-print">
          <button className="ghost" onClick={onAdd} title="Ajouter une ligne avec ce PU moyen">
            → Devis
          </button>
        </td>
      </tr>
    </>
  );
}

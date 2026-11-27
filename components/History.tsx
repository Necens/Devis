"use client";

import { eur, devisTotals, type Devis } from "@/lib/devis";

type Props = {
  devisList: Devis[];
  onOpen: (devis: Devis) => void;
  onDuplicate: (devis: Devis) => void;
  onDelete: (id: string) => void;
};

export default function History({ devisList, onOpen, onDuplicate, onDelete }: Props) {
  if (devisList.length === 0) {
    return (
      <div className="panel" style={{ color: "var(--muted)" }}>
        Aucun devis enregistré pour l&apos;instant. Créez un devis dans l&apos;onglet « Devis » puis
        cliquez sur « Enregistrer le devis ».
      </div>
    );
  }

  const sorted = [...devisList].sort((a, b) =>
    (b.savedAt ?? "").localeCompare(a.savedAt ?? ""),
  );

  return (
    <div className="panel history-list">
      {sorted.map((d) => {
        const totals = devisTotals(d);
        return (
          <div key={d.id} className="history-item">
            <strong>{d.numero}</strong>
            <span className="meta">
              {d.client || "Client non renseigné"} · {d.date} · {d.lines.length} ligne(s) ·{" "}
              {eur(totals.ttc)} TTC
              {d.savedAt ? ` · enregistré le ${new Date(d.savedAt).toLocaleString("fr-FR")}` : ""}
            </span>
            <span style={{ display: "flex", gap: 6 }}>
              <button className="ghost" onClick={() => onOpen(d)}>
                Ouvrir
              </button>
              <button className="ghost" onClick={() => onDuplicate(d)}>
                Dupliquer
              </button>
              <button className="ghost danger" onClick={() => onDelete(d.id)}>
                ✕
              </button>
            </span>
          </div>
        );
      })}
    </div>
  );
}

"use client";

import { useState } from "react";

type Props = {
  items: string[];
  onChange: (items: string[]) => void;
};

export default function Localisations({ items, onChange }: Props) {
  const [name, setName] = useState("");

  function add() {
    const n = name.trim();
    if (!n || items.includes(n)) return;
    onChange([...items, n]);
    setName("");
  }
  function rename(oldName: string, next: string) {
    const n = next.trim();
    if (!n || n === oldName || items.includes(n)) return;
    onChange(items.map((p) => (p === oldName ? n : p)));
  }
  function remove(p: string) {
    if (!window.confirm(`Supprimer « ${p} » de la liste des pièces ?`)) return;
    onChange(items.filter((x) => x !== p));
  }

  return (
    <div>
      <div className="panel" style={{ marginBottom: 12 }}>
        <p style={{ marginTop: 0 }}>
          Liste des pièces proposées dans le menu déroulant de la colonne Localisation du devis en
          cours. Tu peux aussi créer une pièce directement depuis le devis (option « ＋ Nouvelle
          pièce… » du menu).
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={name}
            placeholder="Nouvelle pièce (ex. Véranda)"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") add();
            }}
          />
          <button className="primary" onClick={add}>
            + Ajouter
          </button>
        </div>
      </div>
      <div className="panel">
        <table className="devis-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th>Pièce</th>
              <th className="no-print" style={{ width: 60 }}></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p, i) => (
              <tr key={p}>
                <td>{i + 1}</td>
                <td>
                  <input value={p} onChange={(e) => rename(p, e.target.value)} />
                </td>
                <td className="no-print">
                  <button className="ghost danger" onClick={() => remove(p)} title="Supprimer">
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

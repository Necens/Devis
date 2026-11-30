"use client";

import { useEffect, useMemo, useState } from "react";
import Catalog from "@/components/Catalog";
import Chat from "@/components/Chat";
import Familles from "@/components/Familles";
import History from "@/components/History";
import Localisations from "@/components/Localisations";
import QuoteEditor from "@/components/QuoteEditor";
import { catalogToText, emptyDevis, fixedSectionId, normalizeDevis, uid, newNumero, type CatalogItem, type Devis } from "@/lib/devis";
import { seedCatalog } from "@/lib/catalog-seed";
import { LOCALISATIONS_SEED } from "@/lib/localisations";

type Tab = "devis" | "familles" | "catalog" | "pieces" | "history" | "chat";

const LS_CATALOG = "necens-catalog";
const LS_HISTORY = "necens-history";
const LS_LOCALISATIONS = "necens-localisations";

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("devis");
  const [hydrated, setHydrated] = useState(false);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [devis, setDevis] = useState<Devis>(emptyDevis);
  const [history, setHistory] = useState<Devis[]>([]);
  const [localisations, setLocalisations] = useState<string[]>([]);

  useEffect(() => {
    setCatalog(load<CatalogItem[]>(LS_CATALOG, seedCatalog()));
    setHistory(load<Devis[]>(LS_HISTORY, []).map(normalizeDevis));
    setLocalisations(load<string[]>(LS_LOCALISATIONS, LOCALISATIONS_SEED));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(LS_CATALOG, JSON.stringify(catalog));
  }, [catalog, hydrated]);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(LS_HISTORY, JSON.stringify(history));
  }, [history, hydrated]);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(LS_LOCALISATIONS, JSON.stringify(localisations));
  }, [localisations, hydrated]);

  const catalogText = useMemo(() => catalogToText(catalog), [catalog]);

  function saveDevis() {
    const entry = { ...devis, savedAt: new Date().toISOString() };
    setHistory((prev) => [entry, ...prev.filter((d) => d.id !== entry.id)]);
    alert(`Devis ${entry.numero} enregistré.`);
  }

  function openDevis(d: Devis) {
    setDevis(normalizeDevis(d));
    setTab("devis");
  }

  function duplicateDevis(d: Devis) {
    setDevis({
      ...d,
      id: uid(),
      numero: nextNumero(),
      date: new Date().toISOString().slice(0, 10),
      savedAt: undefined,
    });
    setTab("devis");
  }

  function nextNumero(): string {
    const used = [
      ...history.map((d) => d.numero),
      ...(devis.numero ? [devis.numero] : []),
    ];
    return newNumero(used);
  }

  function newDevis() {
    setDevis({ ...emptyDevis(), numero: nextNumero() });
    setTab("devis");
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Necens Plus — Devis Rénovation</h1>
        <span>
          <button className="ghost" onClick={newDevis}>
            + Nouveau devis
          </button>
        </span>
      </header>

      <nav className="tabs no-print">
        <button className={tab === "devis" ? "active" : ""} onClick={() => setTab("devis")}>
          Devis en cours
        </button>
        <button className={tab === "familles" ? "active" : ""} onClick={() => setTab("familles")}>
          Postes types
        </button>
        <button className={tab === "catalog" ? "active" : ""} onClick={() => setTab("catalog")}>
          Base tarifaire ({catalog.length})
        </button>
        <button className={tab === "pieces" ? "active" : ""} onClick={() => setTab("pieces")}>
          Pièces ({localisations.length})
        </button>
        <button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
          Historique ({history.length})
        </button>
        <button className={tab === "chat" ? "active" : ""} onClick={() => setTab("chat")}>
          Assistant IA
        </button>
      </nav>

      {!hydrated ? null : tab === "devis" ? (
        <QuoteEditor
          devis={devis}
          catalog={catalog}
          localisations={localisations}
          onChange={setDevis}
          onSave={saveDevis}
          onCatalogChange={setCatalog}
          onLocalisationsChange={setLocalisations}
        />
      ) : tab === "familles" ? (
        <Familles
          catalog={catalog}
          onAddLine={(line) =>
            setDevis((prev) => {
              const dv = normalizeDevis(prev);
              return {
                ...dv,
                lines: [
                  ...dv.lines,
                  { ...line, id: uid(), sectionId: fixedSectionId(line.article ?? 1) },
                ],
              };
            })
          }
        />
      ) : tab === "catalog" ? (
        <Catalog
          items={catalog}
          onChange={setCatalog}
          onAddToDevis={(item) => {
            setDevis((prev) => ({
              ...prev,
              lines: [
                ...prev.lines,
                {
                  id: uid(),
                  sectionId: fixedSectionId(item.article),
                  localisation: item.localisation,
                  designation: item.designation,
                  unit: item.unit,
                  qty: 1,
                  pu: item.pu,
                },
              ],
            }));
            setTab("devis");
          }}
        />
      ) : tab === "pieces" ? (
        <Localisations items={localisations} onChange={setLocalisations} />
      ) : tab === "history" ? (
        <History
          devisList={history}
          onOpen={openDevis}
          onDuplicate={duplicateDevis}
          onDelete={(id) => setHistory((prev) => prev.filter((d) => d.id !== id))}
        />
      ) : (
        <Chat catalog={catalog} />
      )}
    </div>
  );
}

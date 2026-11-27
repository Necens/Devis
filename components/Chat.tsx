"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, ChatMessage } from "@/lib/devis";
import { buildFamillesStats, famillesToText } from "@/lib/familles";

export default function Chat({ catalog }: { catalog: CatalogItem[] }) {
  const catalogText = useMemo(
    () =>
      catalog
        .map((i) => `${i.article} | ${i.localisation} | ${i.designation} | ${i.unit} | ${i.pu.toFixed(2)} €`)
        .join("\n"),
    [catalog],
  );
  const famillesText = useMemo(() => famillesToText(buildFamillesStats(catalog)), [catalog]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Bonjour ! Je suis votre assistant devis Necens Plus. Décrivez un chantier (surface, pièces, travaux souhaités) et je vous proposerai les postes et une estimation à partir de votre base tarifaire.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.filter((m) => m.role !== "assistant" || m !== next[0]),
          catalog: catalogText,
          familles: famillesText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Erreur ${res.status}`);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel chat">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`}>
            {m.content}
          </div>
        ))}
        {busy && <div className="chat-bubble assistant">…</div>}
        {error && <div className="chat-error">⚠ {error}</div>}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input no-print">
        <textarea
          value={input}
          placeholder="Ex : rénovation complète d'une salle de bain de 5 m², remplacement du carrelage et de la baignoire par une douche…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button className="primary" onClick={send} disabled={busy || !input.trim()}>
          Envoyer
        </button>
      </div>
      <div className="hint">
        L&apos;assistant connaît votre base tarifaire actuelle (modifiez-la dans l&apos;onglet
        « Base tarifaire »). La clé API reste côté serveur.
      </div>
    </div>
  );
}

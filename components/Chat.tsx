"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, ChatMessage } from "@/lib/devis";
import { buildFamillesStats, famillesToText } from "@/lib/familles";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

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
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setVoiceSupported(
      typeof window !== "undefined" &&
        ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
    );
    return () => recRef.current?.stop();
  }, []);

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

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("La reconnaissance vocale n'est pas disponible dans ce navigateur — utilisez Safari ou Chrome.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    const base = input.trim() ? input.trimEnd() + " " : "";
    rec.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      setInput(base + text);
    };
    rec.onerror = (event) => {
      setListening(false);
      setError(
        event.error === "not-allowed"
          ? "Micro refusé — autorisez le microphone pour http://localhost:3000 dans les réglages du navigateur."
          : `Erreur micro : ${event.error ?? "inconnue"}`,
      );
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setError(null);
    setListening(true);
    rec.start();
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
        {voiceSupported && (
          <button
            className="ghost"
            onClick={toggleMic}
            disabled={busy}
            title={listening ? "Arrêter la dictée" : "Décrire le chantier à la voix"}
            style={{
              fontSize: 18,
              lineHeight: 1,
              padding: "0 12px",
              ...(listening ? { background: "var(--accent)", color: "white" } : {}),
            }}
          >
            {listening ? "⏹" : "🎤"}
          </button>
        )}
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

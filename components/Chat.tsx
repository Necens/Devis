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
        .map((i) => `${i.article} | ${i.designation} | ${i.unit} | ${i.pu.toFixed(2)} €`)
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
  const [pending, setPending] = useState<{ name: string; data: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
    if ((!text && pending.length === 0) || busy) return;
    const images = pending.map((p) => p.data);
    const next = [
      ...messages,
      {
        role: "user" as const,
        content: text || "Voici des photos / plans du chantier — analyse-les et prépare-moi les postes de devis correspondants.",
        images,
      },
    ];
    setMessages(next);
    setInput("");
    setPending([]);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next
            .filter((m) => m.role !== "assistant" || m !== next[0])
            .map((m) =>
              m.images && m.images.length > 0
                ? {
                    role: m.role,
                    content: [
                      { type: "text", text: m.content },
                      ...m.images.map((url) => ({ type: "image_url", imageUrl: url })),
                    ],
                  }
                : { role: m.role, content: m.content },
            ),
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

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: { name: string; data: string }[] = [];
    let room = 6 - pending.length;
    for (const file of Array.from(files)) {
      if (room <= 0) break;
      if (file.type === "application/pdf") {
        try {
          const pages = await pdfPagesToImages(file, room);
          pages.forEach((data, i) => added.push({ name: `${file.name} — page ${i + 1}`, data }));
          room -= pages.length;
        } catch {
          setError(`PDF illisible : ${file.name}`);
        }
      } else if (file.type.startsWith("image/")) {
        try {
          added.push({ name: file.name, data: await shrinkImage(file) });
          room -= 1;
        } catch {
          setError(`Fichier illisible : ${file.name}`);
        }
      }
    }
    setPending((prev) => [...prev, ...added].slice(0, 6));
  }

  async function pdfPagesToImages(file: File, maxPages: number): Promise<string[]> {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const buf = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    const n = Math.min(doc.numPages, Math.max(1, maxPages));
    const out: string[] = [];
    for (let i = 1; i <= n; i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(2, 1400 / Math.max(base.width, base.height));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport }).promise;
      out.push(canvas.toDataURL("image/jpeg", 0.8));
    }
    await (doc as unknown as { destroy?: () => Promise<void> }).destroy?.();
    return out;
  }

  function shrinkImage(file: File, max = 1400): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result);
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          if (scale >= 1 && file.size < 700_000) {
            resolve(url);
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(url);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        img.onerror = () => resolve(url);
        img.src = url;
      };
      reader.onerror = () => reject(new Error("read"));
      reader.readAsDataURL(file);
    });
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
            {m.images && m.images.length > 0 && (
              <div className="chat-photos">
                {m.images.map((src, j) => (
                  <img key={j} src={src} alt={`Photo ${j + 1}`} />
                ))}
              </div>
            )}
            {m.content}
          </div>
        ))}
        {busy && <div className="chat-bubble assistant">…</div>}
        {error && <div className="chat-error">⚠ {error}</div>}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input no-print">
        {pending.length > 0 && (
          <div className="chat-attach">
            {pending.map((p, i) => (
              <span key={i} className="thumb">
                <img src={p.data} alt={p.name} title={p.name} />
                <button
                  className="rm"
                  onClick={() => setPending((prev) => prev.filter((_, j) => j !== i))}
                  title="Retirer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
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
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          style={{ display: "none" }}
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          className="ghost"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          title="Joindre des photos ou des plans (images ou PDF)"
          style={{ fontSize: 18, lineHeight: 1, padding: "0 12px" }}
        >
          📷
        </button>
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
        <button className="primary" onClick={send} disabled={busy || (!input.trim() && pending.length === 0)}>
          Envoyer
        </button>
      </div>
      <div className="hint">
        L&apos;assistant connaît votre base tarifaire actuelle (modifiez-la dans l&apos;onglet
        « Base tarifaire »). Vous pouvez joindre des photos ou des plans en PDF — chaque page du
        PDF devient une image analysée par un modèle vision (6 pièces jointes max). La clé API
        reste côté serveur.
      </div>
    </div>
  );
}

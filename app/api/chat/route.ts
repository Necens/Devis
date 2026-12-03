import { NextResponse } from "next/server";
import { Mistral } from "@mistralai/mistralai";

export const runtime = "nodejs";

type IncomingMessage = { role?: unknown; content?: unknown };

type HistoryItem = { role: "user" | "assistant"; text: string; images: string[] };

function historyFromMessages(messages: IncomingMessage[]): HistoryItem[] {
  const items: HistoryItem[] = [];
  for (const m of messages) {
    if (m.role !== "user" && m.role !== "assistant") continue;
    let text = "";
    const images: string[] = [];
    if (typeof m.content === "string") {
      text = m.content.slice(0, 8000);
    } else if (Array.isArray(m.content)) {
      for (const part of m.content) {
        if (!part || typeof part !== "object") continue;
        const p = part as Record<string, unknown>;
        if (p.type === "text" && typeof p.text === "string") {
          text += p.text;
        } else if (
          p.type === "image_url" &&
          typeof p.imageUrl === "string" &&
          p.imageUrl.startsWith("data:image/") &&
          images.length < 6 &&
          p.imageUrl.length < 6_000_000
        ) {
          images.push(p.imageUrl);
        }
      }
    }
    items.push({ role: m.role, text, images });
  }
  return items.slice(-20);
}

function buildSystemPrompt(catalogSummary: string, famillesSummary: string): string {
  return [
    "Tu es l'assistant devis de Necens Plus, entreprise de rénovation d'appartements et de maisons.",
    "Tu aides l'artisan à préparer ses devis : estimer des quantités, suggérer des postes et des prix, structurer un devis.",
    "Réponds toujours en français, de façon concise et concrète.",
    "Règles de précision tarifaire — obligatoires :",
    "- N'invente jamais un tarif : n'utilise que les postes et relevés ci-dessous.",
    "- Si un poste est absent de la base, dis-le explicitement et propose une fourchette clairement signalée comme indicative, à valider par l'artisan.",
    "- Ne réutilise pas un tarif marqué « ⚠ fourchette large ou relevé unique » sans demander confirmation.",
    "- Les postes en unité « forf. » sont des forfaits spécifiques à un chantier : ne les transpose pas à un autre chantier sans recalcul.",
    "- Distingue les opérations bien différentes même si elles se ressemblent : primaire ≠ ragréage, cloison ≠ doublage, dépose ≠ fourniture et pose.",
    "- Une ligne de devis mélangeant plusieurs opérations (ex. dépose + fourniture et pose) doit être séparée en lignes distinctes pour garder des tarifs fiables.",
    "Pour séparer fourniture et main-d'œuvre, appuie-toi sur les prix fourniture relevés chez les fournisseurs (2e tableau).",
    "",
    "Postes types regroupés (famille | article | unité | PU moyen HT | nb relevés | fourniture indicative) :",
    famillesSummary,
    "",
    "Base tarifaire détaillée (article | désignation | unité | prix HT) :",
    catalogSummary,
  ].join("\n");
}

export async function POST(req: Request) {
  if (!process.env.MISTRAL_API_KEY) {
    return NextResponse.json(
      { error: "MISTRAL_API_KEY n'est pas configurée sur le serveur." },
      { status: 500 },
    );
  }

  let body: { messages?: IncomingMessage[]; catalog?: string; familles?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const history = historyFromMessages(body.messages ?? []);

  if (history.length === 0 || !history.some((h) => h.role === "user")) {
    return NextResponse.json({ error: "Aucun message utilisateur." }, { status: 400 });
  }

  const lastUserIdx = history.map((h) => h.role).lastIndexOf("user");
  const hasImages = lastUserIdx >= 0 && history[lastUserIdx].images.length > 0;
  const chatMessages = history.map((h, i) => {
    if (h.role === "user" && i === lastUserIdx && h.images.length > 0) {
      return {
        role: h.role,
        content: [
          { type: "text", text: h.text || "Voici des photos / plans du chantier." },
          ...h.images.map((url) => ({ type: "image_url", imageUrl: url })),
        ],
      };
    }
    return {
      role: h.role,
      content: h.images.length > 0 ? `${h.text}\n[photos jointes]` : h.text,
    };
  });

  const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });

  const models = hasImages
    ? ["pixtral-12b-2409", "pixtral-large-latest", "mistral-small-latest"]
    : ["mistral-small-latest"];

  let lastError = "Erreur inconnue";
  for (const model of models) {
    try {
      const result = await client.chat.complete({
        model,
        messages: [
          {
            role: "system",
            content: buildSystemPrompt(
              String(body.catalog ?? "").slice(0, 12000),
              String(body.familles ?? "").slice(0, 8000),
            ),
          },
          ...chatMessages,
        ],
      } as never);

      const raw = result.choices?.[0]?.message?.content;
      const text =
        typeof raw === "string"
          ? raw
          : Array.isArray(raw)
            ? raw.map((part) => (part && typeof part === "object" && "text" in part ? part.text : "")).join("")
            : "";

      if (!text) {
        return NextResponse.json({ error: "Réponse vide du modèle." }, { status: 502 });
      }
      return NextResponse.json({ reply: text });
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Erreur inconnue";
      if (/402|2314|subscription|billing/i.test(lastError)) {
        return NextResponse.json(
          {
            error:
              "Votre compte Mistral n'a pas d'abonnement actif (erreur 402). Allez sur console.mistral.ai → « Facturation » (Billing) : vérifiez votre plan et ajoutez un budget ou une carte, puis réessayez.",
          },
          { status: 502 },
        );
      }
      if (!/invalid model|1500|400/i.test(lastError)) {
        return NextResponse.json(
          { error: `Appel à l'API Mistral impossible : ${lastError}` },
          { status: 502 },
        );
      }
    }
  }

  return NextResponse.json(
    { error: `Aucun modèle vision disponible sur votre compte Mistral. Détail : ${lastError}` },
    { status: 502 },
  );
}

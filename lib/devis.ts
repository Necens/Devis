export const ARTICLES = [
  { n: 1, nom: "PROTECTION / DEMOLITION" },
  { n: 2, nom: "MAÇONNERIE" },
  { n: 3, nom: "PLOMBERIE" },
  { n: 4, nom: "ELECTRICITE" },
  { n: 5, nom: "MENUISERIE / AMENAGEMENT" },
  { n: 6, nom: "PEINTURE" },
] as const;

export type ArticleN = 1 | 2 | 3 | 4 | 5 | 6;

export type CatalogItem = {
  id: string;
  article: ArticleN;
  localisation: string;
  designation: string;
  unit: string;
  pu: number;
  count?: number;
};

export const COMPANY = {
  nom: "NECENS PLUS",
  activites: [
    "Travaux de rénovation tous corps d'état",
    "Construction – Surélévation, extension, etc…",
    "Gros-Œuvre – Reprise de caves, reprise en sous-œuvre, etc…",
    "Charpente - Couverture",
    "Ravalement - Etanchéité",
  ],
  contact: "Florent de La Porte",
  email: "fdelaportedesvaux@necens.com",
  tel: "06 75 05 34 17",
  adresse: "2 rue Abel, 75012 Paris",
};

export const FOOTER = {
  validite: "PRIX VALEURS : 1 mois",
  garantiesPaiement:
    "L'entrepreneur, nonobstant les articles 551 et 552 du Code Civil, demeure propriétaire de l'ouvrage exécuté jusqu'à l'entier paiement de sa créance née du marché des travaux. Les présentes dispositions ne modifient pas ses obligations telles que fixées aux articles 1788, 1792 et suivants 2270 du Code Civil. Toute situation d'avancement de travaux présentée au Client devra être réglée par chèque ou virement au comptant. Toute modification, autre référence, changement d'implantation de toute sorte pendant la durée des travaux fera l'objet d'un devis supplémentaire. Le devis détaillé ci-dessus est limité au descriptif inscrit et en aucun cas ne peut se prévaloir de prestations complémentaires.",
  conditionsPaiement:
    "Acompte 30 % sur le TTC à la commande, 30 % en cours de chantier, 30 % en cours de chantier, solde 10 % sur le TTC à la fin des travaux, à la livraison. De convention expresse, nous nous réservons la propriété du matériel fourni jusqu'au dernier jour de son parfait paiement conformément aux termes de la loi N° 80 335 du 12 mai 1980. Le paiement sera prévu par chèque bancaire. En cas de règlement par traite, les agios seront ajoutés au solde. Notre entreprise se réserve le droit de sous-traiter certains corps d'état. Les commandes ne seront prises en considération qu'au reçu du devis signé et accompagné d'un acompte. Tout retard de paiement est susceptible d'engendrer un rallongement du délai de réalisation des travaux.",
  garantieAssurance:
    "Les travaux au présent devis bénéficient des garanties légales « RCP, BIENNALE et/ou DECENNALE » (sauf spécifications contraires indiquées dans les articles de cette étude).",
  tvaReduite:
    "Pour bénéficier du taux réduit de T.V.A. à 10 %, nous retourner, avant travaux, un exemplaire de l'attestation ci-jointe concernant votre habitation. Dans le cas contraire, nous sommes dans l'obligation d'appliquer le taux de T.V.A. à 20 %.",
};

export type DevisLine = {
  id: string;
  sectionId: string;
  article?: number;
  localisation: string;
  designation: string;
  unit: string;
  qty: number;
  pu: number;
  tva?: number;
};

export type DevisSection = { id: string; nom: string; baseN?: number };

export type NewLineInput = Omit<DevisLine, "id" | "sectionId"> & { article?: number };

export type Devis = {
  id: string;
  numero: string;
  date: string;
  client: string;
  clientAdresse?: string;
  clientVille?: string;
  adresse: string;
  ville?: string;
  complement: string;
  lines: DevisLine[];
  sections?: DevisSection[];
  remisePct: number;
  remiseType?: "pct" | "ht" | "ttc";
  remiseVal?: number;
  tvaRate: number;
  tvaRates?: number[];
  notes: string;
  savedAt?: string;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function eur(n: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);
}

export function newNumero(existing: string[] = []): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const prefix = `${yy}${mm}${dd}`;
  let max = 0;
  for (const n of existing) {
    const s = String(n);
    if (s.startsWith(prefix)) {
      const seq = parseInt(s.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > max) max = seq;
    }
  }
  return `${prefix}${String(max + 1).padStart(2, "0")}`;
}

export function emptyDevis(existing: string[] = []): Devis {
  return {
    id: uid(),
    numero: newNumero(existing),
    date: new Date().toISOString().slice(0, 10),
    client: "",
    clientAdresse: "",
    clientVille: "",
    adresse: "",
    ville: "",
    complement: "",
    lines: [],
    sections: ARTICLES.map((a) => ({ id: `a${a.n}`, nom: a.nom, baseN: a.n })),
    remisePct: 0,
    tvaRate: 10,
    tvaRates: [5.5, 10, 20],
    notes: "",
  };
}

export function sectionSubtotal(lines: DevisLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty * l.pu, 0);
}

export function devisTotals(devis: Devis) {
  const ht = devis.lines.reduce((sum, l) => sum + l.qty * l.pu, 0);
  const byRate = new Map<number, number>();
  for (const l of devis.lines) {
    const rate = typeof l.tva === "number" && Number.isFinite(l.tva) ? l.tva : devis.tvaRate;
    byRate.set(rate, (byRate.get(rate) ?? 0) + l.qty * l.pu);
  }
  const baseByRate = [...byRate.entries()].sort((a, b) => a[0] - b[0]).map(([rate, base]) => ({ rate, base }));
  const type = devis.remiseType ?? "pct";
  let remise = 0;
  if (type === "pct") remise = (ht * devis.remisePct) / 100;
  else if (type === "ht") remise = devis.remiseVal ?? 0;
  else {
    const blended = ht > 0 ? baseByRate.reduce((s, r) => s + r.base * (r.rate / 100), 0) / ht : 0;
    remise = ht > 0 ? (devis.remiseVal ?? 0) / (1 + blended) : (devis.remiseVal ?? 0);
  }
  remise = Math.min(Math.round(remise * 100) / 100, ht);
  const ratio = ht > 0 ? 1 - remise / ht : 0;
  const tvaByRate = baseByRate.map(({ rate, base }) => {
    const b = Math.round(base * ratio * 100) / 100;
    return { rate, base: b, amount: Math.round(b * rate) / 100 };
  });
  const tva = tvaByRate.reduce((s, r) => s + r.amount, 0);
  return { ht, remise, htNet: ht - remise, tvaByRate, tva, ttc: ht - remise + tva };
}

export function catalogToText(items: CatalogItem[]): string {
  return items
    .map(
      (i) =>
        `${i.article} | ${i.designation} | ${i.unit} | ${i.pu.toFixed(2)} €`,
    )
    .join("\n");
}

export function normalizeDevis(d: Devis): Devis {
  const lines = (d.lines ?? []).map((l) => ({ ...l }));
  const tvaRates = [...new Set([...(Array.isArray(d.tvaRates) ? d.tvaRates : [5.5, 10, 20]), d.tvaRate])].sort((a, b) => a - b);
  const sectionsOk =
    Array.isArray(d.sections) && d.sections.length > 0 && lines.every((l) => typeof l.sectionId === "string" && l.sectionId);
  if (sectionsOk) return { ...d, tvaRates };
  const sections: DevisSection[] = ARTICLES.map((a) => ({ id: `a${a.n}`, nom: a.nom, baseN: a.n }));
  const legacy = (d.sections ?? []) as Array<{ n?: number; nom?: string }>;
  const customMap = new Map<number, string>();
  for (const s of legacy) {
    const n = s.n ?? 0;
    if (n > 6) {
      const id = `c${n}`;
      customMap.set(n, id);
      if (!sections.some((x) => x.id === id)) sections.push({ id, nom: s.nom ?? `ENSEMBLE ${n}` });
    }
  }
  for (const l of lines) {
    if (!l.sectionId) {
      const n = l.article ?? 1;
      l.sectionId = customMap.get(n) ?? `a${n <= 6 ? n : 6}`;
    }
  }
  return { ...d, sections, lines, tvaRates };
}

export function fixedSectionId(baseN: number): string {
  return `a${baseN}`;
}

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
  article: number;
  localisation: string;
  designation: string;
  unit: string;
  qty: number;
  pu: number;
};

export type DevisSection = { n: number; nom: string };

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
  tvaRate: number;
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
    sections: [],
    remisePct: 0,
    tvaRate: 10,
    notes: "",
  };
}

export function articleSubtotal(lines: DevisLine[], article: number): number {
  return lines
    .filter((l) => l.article === article)
    .reduce((sum, l) => sum + l.qty * l.pu, 0);
}

export function devisTotals(devis: Devis) {
  const ht = devis.lines.reduce((sum, l) => sum + l.qty * l.pu, 0);
  const remise = (ht * devis.remisePct) / 100;
  const htNet = ht - remise;
  const tva = (htNet * devis.tvaRate) / 100;
  return { ht, remise, htNet, tva, ttc: htNet + tva };
}

export function catalogToText(items: CatalogItem[]): string {
  return items
    .map(
      (i) =>
        `${i.article} | ${i.designation} | ${i.unit} | ${i.pu.toFixed(2)} €`,
    )
    .join("\n");
}

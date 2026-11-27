import { ARTICLES, type ArticleN, type CatalogItem } from "./devis";

export type Fourniture = {
  prix: number;
  unite: string;
  source: string;
  mode: "relevé en ligne" | "fourchette indicative";
};

export const FOURNITURES: Record<string, Fourniture> = {
  "Ragréage": {
    prix: 7,
    unite: "m²",
    source: "Leroy Merlin — ragréage autolissant sac 25 kg 29,90–42,90 € (~4,5 m² à 3 mm)",
    mode: "relevé en ligne",
  },
  "Primaire d'étanchéité / d'accrochage": {
    prix: 1.5,
    unite: "m²",
    source: "Primaire IST / d'accrochage sous carrelage (pot quelques €, très haut rendement)",
    mode: "fourchette indicative",
  },
  "Étanchéité liquide (SEL)": {
    prix: 12,
    unite: "m²",
    source: "SEL douche : kit 5 kg 50–90 € pour ~5 m²",
    mode: "fourchette indicative",
  },
  "Chape": {
    prix: 5,
    unite: "m²",
    source: "Ciment + aggregates chape traditionnelle (hors main-d'œuvre)",
    mode: "fourchette indicative",
  },
  "Carrelage sol": {
    prix: 25,
    unite: "m²",
    source: "Leroy Merlin — carrelage sol 45–60 cm, 19,90–29,90 €/m²",
    mode: "relevé en ligne",
  },
  "Carrelage mural / faïence": {
    prix: 25,
    unite: "m²",
    source: "Leroy Merlin — gamme carrelage mur milieu de gamme",
    mode: "fourchette indicative",
  },
  "Sol stratifié / parquet": {
    prix: 28.89,
    unite: "m²",
    source: "Leroy Merlin — sol stratifié ARTENS intenso ép. 12 mm, 28,89 €/m²",
    mode: "relevé en ligne",
  },
  "Peinture murs et plafonds": {
    prix: 1.5,
    unite: "m²",
    source:
      "Leroy Merlin — LUXENS 10 L 27,90–44,90 € (~10 m²/L, 2 couches + impression)",
    mode: "relevé en ligne",
  },
  "Cloisons": {
    prix: 12,
    unite: "m²",
    source: "Cloison 98 mm : 2 × BA13 hydro + laine de verre + rails/sabots M48/70",
    mode: "fourchette indicative",
  },
  "Doublage murs": {
    prix: 8,
    unite: "m²",
    source: "Doublage : BA13 + colle/BAP ou rail + isolant 30–60 mm",
    mode: "fourchette indicative",
  },
  "Isolation": {
    prix: 2.5,
    unite: "m²",
    source: "Laine de verre R5–R7 en rouleau",
    mode: "fourchette indicative",
  },
  "Faux-plafond": {
    prix: 6,
    unite: "m²",
    source: "BA13 + ossature F47",
    mode: "fourchette indicative",
  },
  "Fenêtres / menuiseries ext.": {
    prix: 450,
    unite: "u.",
    source: "Fenêtre PVC 2 vantaux double vitrage standard",
    mode: "fourchette indicative",
  },
  "Portes intérieures": {
    prix: 160,
    unite: "u.",
    source: "Bloc-porte âme pleine + poignées",
    mode: "fourchette indicative",
  },
  "Receveur + paroi douche": {
    prix: 150,
    unite: "u.",
    source: "Leroy Merlin — receveur SMC/résine extra-plat 80×80",
    mode: "fourchette indicative",
  },
  "WC": {
    prix: 250,
    unite: "u.",
    source: "Pack WC complet (cuvette + réservoir + abattant)",
    mode: "fourchette indicative",
  },
  "Meuble vasque / lavabo": {
    prix: 350,
    unite: "u.",
    source: "Meuble vasque 60 cm + miroir",
    mode: "fourchette indicative",
  },
  "Robinetterie": {
    prix: 80,
    unite: "u.",
    source: "Mitigeur lavabo/douche milieu de gamme",
    mode: "fourchette indicative",
  },
  "Radiateurs électriques": {
    prix: 300,
    unite: "u.",
    source: "Radiateur à chaleur douce 1000–1500 W (Noirot NEO 260–300 € dans vos devis)",
    mode: "fourchette indicative",
  },
  "Luminaires / spots": {
    prix: 15,
    unite: "u.",
    source: "Spot LED encastré 3000 K",
    mode: "fourchette indicative",
  },
  "Tableau électrique": {
    prix: 200,
    unite: "u.",
    source: "Coffret 2-3 rangées nu (hors disjoncteurs)",
    mode: "fourchette indicative",
  },
  "Plinthes": {
    prix: 4,
    unite: "ml",
    source: "Plinthe médium/PVC à peindre",
    mode: "fourchette indicative",
  },
  "Cuisine (meubles + électroménager)": {
    prix: 3000,
    unite: "ens",
    source: "Cuisine IKEA METOD complète + électroménager (cf. devis Favre-Dutot)",
    mode: "fourchette indicative",
  },
};

const RULES: Array<[RegExp, string]> = [
  // Cheminées (avant les déposes génériques)
  [/^(dépose|démolition|démontage) (de la |du |d')?cheminée|foyer de cheminée/, "Cheminée"],

  // Déposes spécifiques (verbe + objet identifié)
  [/dépose.*(papier peint|toile de verre|toile tendue|tentue|tenture|revêtement mur)/, "Dépose revêtements muraux"],
  [/dépose.*(moquette|parquet|carrelage|revêtement de sol|revêtements de sol|dalle|vinyle|lino|sol\b)/, "Dépose revêtements de sol"],
  [/dépose.*(faïence|carrelage mur|crédence)/, "Dépose faïence / crédence"],
  [/(dépose|démontage).*cuisine|éléments de cuisine/, "Dépose cuisine"],
  [/(dépose|démontage).*(sanitaire|baignoire|wc\b|vasque|douche|robinetterie|lavabo|sèche-serviette)/, "Dépose sanitaires"],
  [/(dépose|démontage).*(électricité|compteur|tableau|radiateur)/, "Dépose équipements électriques"],
  [/(dépose|démontage).*(fenêtre|volet|porte-fenêtre|porte d'entrée|menuiser)/, "Dépose menuiseries ext."],
  [/(dépose|démolition|démontage|découpe).*(cloison|plancher|doublage|plafond)/, "Démolition cloisons / planchers"],

  // Escaliers / garde-corps (opérations combinées dépose + repose comprises)
  [/réalisation d'un escalier|création d'un escalier|escalier de secours/, "Escaliers"],
  [/garde-corps/, "Garde-corps"],
  [/main.?courante|courante|nez de marche|colimaçon/, "Escaliers"],

  // Découpes de réseaux avant la dépose générique
  [/découpe.*évacuation/, "Plomberie — réseaux"],

  // Dépose générique : uniquement si le verbe ouvre la ligne (évite de capturer
  // "création des alimentations… après dépose du coffrage" ou "rattrapage suite aux démolitions")
  [/^(dépose|démolition|démontage|découpe)\b|^option\s*:\s*d[ée]pose/, "Autres déposes"],

  // Évacuation / locations / renforts / protections / études
  [/^(mise en décharge|curage|benne)/, "Évacuation / décharge"],
  [/location (d'un|de la|du|des)/, "Locations (matériel)"],
  [/renforcements?|renforts?\b/, "Maçonnerie / reprises"],
  [/protection|polyane|installation de chantier|manutention/, "Protections chantier"],
  [/étude|etude|honoraires|maîtrise d'œuvre|maitrise d'œuvre|maitrise d'oeuvre|archi\b|dossier copro|déclaration préalable/, "Études et honoraires"],
  [/^surface à traiter.*nettoyage/, "Façade / étanchéité"],
  [/^surface à traiter/, "Peinture murs et plafonds"],
  [/quart de rond/, "Peinture murs et plafonds"],

  // Électricité — points identifiables (avant les règles produit qui partagent des mots)
  [/^\d+\s*(pc\b|sorties?\b|alim|interrup?teurs?|rj45|(?<!t[ée]l[ée])(?<!de )commande\b|four\b|v&v)/, "Points électriques"],
  [/création d'une? ligne|ajout d'une? ligne|création de \d+ lignes?|réseau d'éclairage/, "Points électriques"],
  [/rj45|goulottes?|fibre|gaine vide|sonnette/, "Points électriques"],
  [/\bpc\b|\bpr(î|i)ses?\b|interrup?teurs?|va-et-vient|(?<!t[ée]l[ée])(?<!de )commande\b|appareillage/, "Points électriques"],
  [/tableau(x)? électriques?|gtl|coffret/, "Tableau électrique"],

  // Coffrages / niches : uniquement quand c'est l'opération principale
  [/création d'un coffrage|création d'une? niche|coffrage des conduits/, "Coffrages / niches"],

  // VMC / ventilation (avant les règles produit : lignes mixtes "VMC … interrupteur")
  [/vmc|aérateur|extraction|conduits?\b/, "VMC / ventilation"],

  // Chauffe-eau (avant le mot "prise" des lignes mixtes)
  [/chauffe-eau|ballon/, "Chauffe-eau"],

  // Réseaux de plomberie explicites (avant robinetterie/meuble/cuisine : "création des alimentations… évier, vasque, WC")
  [/création (\/ modification )?des alimentations|modification des (alimentations|arrivées)|modification de l'alimentation|révision\b/, "Plomberie — réseaux"],

  // Portes intérieures / quincaillerie (avant luminaires : "serrure 3 points en applique")
  [/bloc-porte|porte intérieure|porte plane|porte à galandage|porte métallique|porte blindée|porte de secours|porte mdf|réglage de la porte|serrures?/, "Portes intérieures"],
  [/(?!.*baignoire).*(poignées?|tringles?|porte-serviettes?|barre porte|porte papier|butée de porte|cornières?|cylindres?|clés\b)/, "Poignées / quincaillerie"],

  // Placards / rangements (avant meuble vasque et parquet : "placard… portes coulissantes… miroir", "structure 19mm stratifié")
  [/(?!.*meuble)(?!.*douche)(placards?|dressing|portes? coulissantes)/, "Placards / rangements"],

  // Robinetterie / meuble vasque (avant cuisine, luminaires, WC)
  [/(?!.*(meuble|kitchenette|cuisine)).*(mitigeur|robinet|pommeau|douchette|colonne de douche)/, "Robinetterie"],
  [/(?!.*\bspots?\b).*(meuble vasque|vasque|lavabo|lave-mains?|armoire de toilette|miroir|meuble de sdb|meuble sous vasque)/, "Meuble vasque / lavabo"],

  // Cuisine (pas les plinthes/carrelages "de cuisine", ni les mentions "hors zone cuisine")
  [/(?!.*(hors zone|plinthes?|carrelage|faïence|crédence)).*(cuisine|metod|maximera|underverk|kilsviken|vattudalen|säljan|ekbacken|mästerlig|mittled|älmaren|kitchenette|évier|plan de travail|hotte|plaque (de )?cuisson|induction|\bfour\b|frigo|réfrigérateur|lave-vaisselle|\blv\b|\bcuve\b)/, "Cuisine (meubles + électroménager)"],

  // Mezzanine / aménagements bois (après cuisine : "METOD Élément mural tablettes/2portes")
  [/(?!.*meuble)(mezzanine|tablettes?|étagères?)/, "Mezzanine / aménagements bois"],

  // Luminaires
  [/spot|applique|luminaire|éclairage|plafonnier|projecteur|minirail|\bled\b|paulmann|nexia/, "Luminaires / spots"],

  // Radiateurs (avant les réseaux génériques)
  [/radiateur|s[èeé]che-?serviettes?/, "Radiateurs électriques"],

  // Réseaux plomberie génériques (avant WC : "alimentation électrique pour cuvette WC")
  [/alimentations?\b|évacuations?\b|arrivées?\b|descente ep|vannes?\b|plomberie|curage/, "Plomberie — réseaux"],

  // WC
  [/wc\b|cuvette|washlet/, "WC"],

  // Techniques de sol — opérations bien distinctes
  [/chape/, "Chape"],
  [/ragréage/, "Ragréage"],
  [/primaire d'étanchéité|primaire d'accrochage|primaire\b/, "Primaire d'étanchéité / d'accrochage"],
  [/étanchéité liquide/, "Étanchéité liquide (SEL)"],
  [/^(fourniture et pose de|raccord de|pose de) plinthes?/, "Plinthes"],
  [/carrelage sol|carrelage au sol/, "Carrelage sol"],
  [/carrelage mural|faïence|crédence|carrelage.*murs?\b/, "Carrelage mural / faïence"],
  [/moquette/, "Moquette"],
  [/dalle pvc|pvc adhésive|vinyle|lino|sol souple/, "Sols PVC / lino"],
  [/parquet|stratifié|flottant|contrecollé|deschaumes/, "Sol stratifié / parquet"],
  [/caniveau/, "Receveur + paroi douche"],
  [/receveur|paroi de douche|porte de douche|pare-baignoire|wedi/, "Receveur + paroi douche"],
  [/baignoire/, "Baignoire"],
  [/carrelage/, "Carrelage sol"],
  [/^ponçage(?!.*traitement)|vitrification/, "Ponçage / vitrification parquet"],
  [/^(fourniture et pose de|raccord de|pose de) plinthes?/, "Plinthes"],
  [/plinthes?/, "Plinthes"],

  // Isolation / doublage / cloisons / plafonds
  [/isolation|liège/, "Isolation"],
  [/papier.?peint/, "Papier peint"],
  [/doublage|placo habito/, "Doublage murs"],
  [/cloison/, "Cloisons"],
  [/plafond/, "Faux-plafond"],
  [/toiture|charpente|tuiles?\b|liteaux|gouttières?|solins?|bande de rives|velux/, "Toiture / charpente / velux"],
  [/maçonnerie|reprises?\b|mur porteur|parpaing|siporex|béton armé|poutres?\b|dalle de plancher|[ée]taiement|empochements?|sommiers?\b|bouchage|purge/, "Maçonnerie / reprises"],
  [/ravalement|façade|étanchéité/, "Façade / étanchéité"],

  // Portes / quincaillerie (avant cloisons pour "bloc-porte … fleur de cloison")
  [/bloc-porte|porte intérieure|porte plane|porte à galandage|porte métallique|porte blindée|porte de secours|porte mdf|réglage de la porte|serrures?/, "Portes intérieures"],
  [/(?!.*baignoire).*(poignées?|tringles?|porte-serviettes?|barre porte|porte papier|butée de porte|cornières?|cylindres?|clés\b)/, "Poignées / quincaillerie"],

  // Climatisation / fenêtres
  [/climatisation|splits?\b|unité (extérieure|intérieure)|daikin|mitsubishi|decoclim|\bclim\b/, "Climatisation"],
  [/fenêtre|porte-fenêtre|baie vitrée|volets?\b|porte d'entrée|menuiseries? ext|film 3m|fasara/, "Fenêtres / menuiseries ext."],

  // Aménagements
  [/peinture|grattage|enduit|rebouchage|fissures?|syntofer|impression|antirouille|toile de verre|voile de verre|fissnet/, "Peinture murs et plafonds"],
];

export function classifyFamille(item: { article: ArticleN; designation: string }): string {
  const d = item.designation.toLowerCase();
  for (const [re, fam] of RULES) {
    if (re.test(d)) return fam;
  }
  return `Autres (${ARTICLES.find((a) => a.n === item.article)?.nom ?? item.article})`;
}

export type FamilleStats = {
  famille: string;
  article: ArticleN;
  nPostes: number;
  nReleves: number;
  unite: string;
  puMoyen: number;
  puMin: number;
  puMax: number;
  heterogene: boolean;
  fourniture?: Fourniture;
  partFourniture?: number;
  exemples: string[];
};

export const SEUIL_HETEROGENEITE = 2.5;

export function buildFamillesStats(catalog: CatalogItem[]): FamilleStats[] {
  const map = new Map<string, FamilleStats & { _puSum: number; _pus: number[] }>();

  for (const item of catalog) {
    const famille = classifyFamille(item);
    const unit = item.unit.toLowerCase().startsWith("forf") ? "forf." : item.unit;
    const key = `${item.article}|${famille}|${unit === "ml" ? "ml" : unit}`;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        famille,
        article: item.article,
        nPostes: 0,
        nReleves: 0,
        unite: unit,
        puMoyen: 0,
        puMin: Infinity,
        puMax: 0,
        heterogene: false,
        _puSum: 0,
        _pus: [],
        exemples: [],
      };
      map.set(key, entry);
    }
    entry.nPostes++;
    entry.nReleves += item.count ?? 1;
    entry._puSum += item.pu * (item.count ?? 1);
    entry._pus.push(item.pu);
    entry.puMin = Math.min(entry.puMin, item.pu);
    entry.puMax = Math.max(entry.puMax, item.pu);
    if (entry.exemples.length < 3) entry.exemples.push(item.designation);
  }

  const stats: FamilleStats[] = [];
  for (const entry of map.values()) {
    const fourniture = FOURNITURES[entry.famille];
    const puMoyen = entry._puSum / entry.nReleves;
    const dispersion = entry.puMin > 0 ? entry.puMax / entry.puMin : Infinity;
    stats.push({
      famille: entry.famille,
      article: entry.article,
      nPostes: entry.nPostes,
      nReleves: entry.nReleves,
      unite: entry.unite,
      puMoyen: Math.round(puMoyen * 100) / 100,
      puMin: Math.round(entry.puMin * 100) / 100,
      puMax: Math.round(entry.puMax * 100) / 100,
      heterogene: entry.nReleves < 2 || (entry.nPostes > 1 && dispersion > SEUIL_HETEROGENEITE),
      fourniture,
      partFourniture:
        fourniture && fourniture.unite === entry.unite && puMoyen > 0
          ? Math.round((fourniture.prix / puMoyen) * 100)
          : undefined,
      exemples: entry.exemples,
    });
  }
  return stats.sort(
    (a, b) => a.article - b.article || b.nReleves - a.nReleves || b.nPostes - a.nPostes,
  );
}

export function famillesToText(stats: FamilleStats[]): string {
  return stats
    .filter((s) => s.nReleves >= 2 || s.puMoyen > 0)
    .slice(0, 60)
    .map(
      (s) =>
        `${s.famille} | art ${s.article} | ${s.unite} | PU moyen ${s.puMoyen.toFixed(2)} € (${s.nPostes} postes, ${s.nReleves} relevés)` +
        (s.fourniture ? ` | fourniture ≈ ${s.fourniture.prix} €/${s.fourniture.unite}` : "") +
        (s.heterogene ? " | ⚠ fourchette large ou relevé unique — à vérifier, ne pas utiliser sans confirmation" : ""),
    )
    .join("\n");
}

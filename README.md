# Devis Rénovation — Necens Plus

Application web de devis pour votre activité de rénovation d'appartements et de maisons, avec assistant IA intégré (API Mistral).

## Fonctionnalités

- **Devis en cours** : en-tête client (n° de devis auto au format `AAMMNN`, date, client, adresse, complément), lignes groupées par articles (1 PROTECTION/DEMOLITION → 6 PEINTURE) avec colonnes Art (localisation), Désignation, U, Qté, P.U., Montant, sous-total par article, remise, TVA (10 % rénovation, 5,5 % énergétique, 20 %), totaux HT/TVA/TTC, notes, et impression/PDF au format de vos devis.
- **Base tarifaire** : catalogue éditable de **498 postes réels** extraits de 9 devis Necens Plus (Favre-Dutot, Jeanvoine-Faure, SCI Euridice, Puybasset-Vanves, Litzow-Eragny, Sannier-Sceaux, Drouin-Reno, Shigeru-Jost, Mourau-Parmentier) ; les postes à 0 € (« compris dans… ») sont exclus ; ajoutez/ajustez librement — tout est sauvegardé dans le navigateur (localStorage).
- **Import de devis Excel** : dans l'onglet « Base tarifaire », importez vos devis `.xlsx` (format Necens Plus) — les postes sont extraits automatiquement, les prix existants deviennent la moyenne des devis où ils apparaissent, la colonne « Nb » indique combien de devis ont contribué. Envoyez vos 50+ devis pour affiner la base.
- **Format devis exact** : en-tête Necens Plus (activités, contact Florent de La Porte, coordonnées), totaux HT / TVA / TTC et conditions complètes en pied de page (acompte 30 %, garanties RCP/biennale/décennale, TVA réduite 10 %, validité 1 mois).
- **Historique** : devis enregistrés, réouvrables et duplicables en un clic.
- **Postes types** : regroupement automatique des 498 postes en familles de travaux précises (58 familles : chape, ragréage, primaire, SEL, cloisons, doublages, déposes par type…), avec PU moyen pondéré, min–max, nombre de relevés, et prix de **fourniture** relevé sur les sites fournisseurs (Leroy Merlin, IKEA…) — la part fourniture vs main-d'œuvre est calculée automatiquement. Ajout d'une famille au devis en un clic. Les familles à prix hétérogène ou basées sur un seul devis sont signalées **⚠ hétérogène** ; les forfaits propres à un chantier sont marqués « forf. chantier » — à ne pas transposer tels quels.
- **Assistant IA** : chat branché sur l'API Mistral (`mistral-small-latest`) via le SDK TypeScript officiel. L'assistant connaît votre base tarifaire, les postes types et les prix fourniture, et vous aide à estimer un chantier à partir de vos descriptions. La clé API reste **côté serveur** (route `/api/chat`), elle n'est jamais exposée au navigateur.

## Installation

Prérequis : Node.js 18+.

```bash
npm install
```

Configurez votre clé API Mistral (créez-la sur https://console.mistral.ai/api-keys) :

```bash
cp .env.local.example .env.local
# puis éditez .env.local et remplacez par votre vraie clé :
# MISTRAL_API_KEY=...
```

## Lancement

```bash
npm run dev
```

Ouvrez http://localhost:3000

## Production

```bash
npm run build
npm start
```

## Structure

- `app/page.tsx` — page unique : onglets Devis / Base tarifaire / Historique / Assistant IA
- `app/api/chat/route.ts` — route serveur qui appelle l'API Mistral (clé `MISTRAL_API_KEY`, modèle `mistral-small-latest`)
- `components/` — `QuoteEditor`, `Catalog`, `History`, `Chat`
- `lib/devis.ts` — types, articles, calculs (sous-totaux, TVA, TTC)
- `lib/catalog-seed.ts` — base tarifaire initiale issue de vos devis

## Prochaines étapes prévues (du projet précédent)

- Import de vos 50+ devis Excel pour enrichir la base tarifaire avec vos prix réels
- Gestion des options (Option 1 / Option 2)
- Pré-remplissage des quantités depuis les surfaces du chantier

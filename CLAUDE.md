# Planificateur d'usines Satisfactory

Outil en français pour **dessiner soi-même** des plans d'usines Satisfactory, à deux joueurs. On pose les machines et les conteneurs, on les relie, et l'outil fait les comptes (débits, électricité, manques). Une carte relie les usines entre elles (y compris celles de l'autre joueur, importées en lecture seule). Il ne génère jamais d'usine automatiquement (le plan au sol reprend seulement la disposition dessinée dans le schéma). Chaque joueur a l'outil sur son PC ; les usines s'échangent par fichiers.

- Besoin complet : `docs/cahier-des-charges.md` (à lire avant toute nouvelle fonction).
- Plan de construction par étapes : `docs/plan-etapes.md`.
- Notice d'utilisation de l'éditeur : `docs/utilisation.md`.
- Format des données du jeu : `docs/donnees.md`, types commentés dans `src/data/donnees.ts`. Coûts de construction : `docs/couts-construction.md` (le JSON d'origine `docs/satisfactory-couts-construction-fr.json` est recopié dans la clé `couts_construction` des données). `docs/prompts/` est prévu mais absent de ce dossier.

## Pile technique

- React 19 + TypeScript (mode strict), construit avec Vite.
- Éditeur nodal : React Flow (`@xyflow/react`), façon nœuds de Blender.
- État de l'application : Zustand (un store par sujet, dans `src/etat/`).
- Tests : Vitest (`*.test.ts` à côté du fichier testé).
- Lint : oxlint.
- Application de bureau Windows avec Electron (`electron/`), emballée par electron-builder en **exe portable** (un seul fichier, sans installation) dans `release/`. On développe toujours dans le navigateur (`npm run dev`) ; `npm run bureau` ouvre la même chose dans Electron.
- Toutes les bibliothèques sont en `devDependencies` : Vite les regroupe dans `dist/`, et electron-builder n'embarque alors aucun `node_modules`.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm install` | Installer les dépendances (une fois, puis après chaque ajout de bibliothèque). |
| `npm run dev` | Lancer l'outil sur http://localhost:5173 avec rechargement automatique. |
| `npm test` | Lancer les tests. |
| `npm run typecheck` | Vérifier les types TypeScript (`src/`, puis `electron/` en JavaScript vérifié via `tsconfig.electron.json`). |
| `npm run lint` | Vérifier le style du code (`src/` et `electron/`). |
| `npm run build` | Construire la version finale dans `dist/`. |
| `npm run bureau` | Lancer l'application de bureau en développement (serveur Vite + fenêtre Electron, `electron/lancer-dev.mjs`). |
| `npm run installateur` | Construire l'exe portable `release/Planificateur-Satisfactory.exe` (nom fixe pour le lien « dernière version » des Releases GitHub). |

Dépôt : https://github.com/DemoxxMik/planificateur-satisfactory (branche `main`). L'exe n'est pas dans le dépôt : il est joint aux Releases GitHub (`gh release create`, voir `docs/utilisation.md`). Il doit rester sous 100 Mo : seules les langues `fr` et `en-US` de Chromium sont embarquées (`electronLanguages`).

Node.js est dans `C:\Program Files\nodejs`, qui n'est pas toujours dans le PATH des terminaux lancés par l'outil : l'y ajouter au besoin.

Après une modification, lancer au minimum `npm run typecheck` et `npm test`.

## Organisation du code

```
src/
  data/          Données du jeu (JSON) et fonctions d'accès (donnees.ts). Rien d'autre n'importe le JSON.
                 La jonction de tuyaux et les entrées / sorties d'usine y sont ajoutées dans le code.
  calculs/       Calculs purs, sans React, testés :
    debits.ts      débit d'une machine ou d'un extracteur, horloge pour un débit voulu ;
    electricite.ts électricité à l'horloge (puissance fixe ou variable), fonctionnement d'un générateur ;
    fonctionnement.ts ce que fait un nœud à ses réglages (objets consommés / produits / extraits, MW) ;
    bilan.ts       totaux de l'usine (électricité, ressources brutes, objets consommés / produits / reçus / envoyés) ;
    carte.ts       carte des usines : résumé d'une usine, règles des liaisons, bilan global (manques, surplus, matériaux) ;
    materiaux.ts   matériaux de construction : longueur des liens (plan au sol ou saisie, partie verticale entre étages),
                   coût à la longueur (tronçons de 56 m pour les convoyeurs), fondations par étage, ajouts à la main,
                   total par objet et détail par catégorie, liste en texte ;
    plan.ts        plan au sol en cases de fondation : gabarit de chaque élément, base tirée du schéma, place des éléments
                   déplacés à la main, chevauchements, fondations (sous les bâtiments et rectangle), altitudes ;
    branchements.ts objet porté par chaque branchement d'une machine ;
    reseau.ts      moteur de calcul des débits sur les liens (répartiteurs, saturation, boucles) ;
    schema.ts      traduit le schéma de l'éditeur pour reseau.ts et diagnostic.ts ;
    diagnostic.ts  avertissements des nœuds : arrêté / ralenti, et pourquoi (manque en amont, objet hors recette,
                   sortie non branchée ou bloquée en aval), d'après les débits réels et un débit « potentiel » ;
    format.ts      affichage des nombres en français.
  etat/          Stores Zustand et logique du schéma :
    usine.ts       usine ouverte (nœuds, liens, plan au sol, copier-coller) ;
    carte.ts       carte des usines (places, liaisons, usines des autres joueurs) ;
    affichage.ts   onglet ouvert (schéma, plan au sol ou carte) ;
    plan.ts        modifications du plan au sol (étages, placements, éléments de construction ajoutés à la main),
                   fonctions pures utilisées par usine.ts ;
    vuePlan.ts     vue du plan au sol (étage affiché, sélection) ;
    bibliotheque.ts liste des usines, nouvelle / ouvrir / supprimer / importer / exporter ;
    connexion.ts   règles de connexion et identifiants des branchements (e-convoyeur-0, j-1…) ;
    liens.ts       construction d'un lien ; presse-papiers.ts copier-coller ; types.ts.
  composants/    Composants React : Editeur, BarreUsines (avec les onglets), PanneauAjout, RechercheRapide,
                 LienDebit (avec ChampLongueurLien quand le lien est sélectionné), BilanUsine,
                 noeuds/ (un composant par famille, NoeudPointUsine pour les entrées / sorties d'usine, CadreNoeud
                 avec AvertissementsNoeud,
                 Branchements, LigneElectricite, champs d'horloge et de débit),
                 carte/ (VueCarte, CarteUsines, NoeudCarteUsine, PanneauCarte, PanneauBilanGlobal),
                 plan/ (VuePlan, PlanSol dessiné en SVG, ElementSurPlan, PanneauPlan, ResumeFondations, ListeEtages,
                 SelectionPlan, camera.ts),
                 materiaux/ (PanneauMateriaux à droite du plan au sol, TableauMateriaux, DetailMateriaux,
                 ReglagesFondations, AjoutsMateriaux, BoutonCopier).
  fichiers/      format.ts : format versionné des fichiers d'usine (export, import avec vérification) ;
                 stockage.ts : sauvegarde des usines et de la carte (dossier de l'application ou localStorage) ;
                 bureau.ts : API du preload (`window.bureau`, absente dans le navigateur), découpage de la
                 sauvegarde en fichiers (bibliotheque.json + usines/<id>.json) et recomposition ;
                 dialogues.ts : export / import (boîtes de dialogue natives, ou téléchargement du navigateur) ;
                 demarrage.ts : chargement au lancement (message au premier lancement de l'application).
  App.tsx        Mise en page générale : onglet « Schéma » ou « Carte des usines ».
electron/        Application de bureau, en JavaScript CommonJS vérifié par TypeScript (`// @ts-check`) :
  principal.cjs  fenêtre (serveur Vite si URL_DEV, sinon dist/index.html), dossier Documents\Plans Satisfactory
                 (écriture seulement de ce qui change, fichier temporaire puis renommage), boîtes de dialogue,
                 une seule instance ;
  preload.cjs    pont sécurisé (contextIsolation, sandbox, pas de nodeIntegration) ;
  lancer-dev.mjs `npm run bureau`.
```

Le format de fichier (`src/fichiers/format.ts`) porte `format` et `version` (version 5 depuis les matériaux de construction : `longueur_m` des liens, `fondation` et `fondationsEnPlus` des étages, `ajouts` du plan, tous facultatifs ; versions 1 et 2 relues avec un plan vide, version 3 sans la rotation, version 4 telle quelle). Pour le faire évoluer : augmenter `VERSION_FORMAT` et ajouter la conversion dans `migrer`, pour que les anciens fichiers restent lisibles.

## Règles de code

- **Tout en français** : interface, noms de variables, fonctions, types, commentaires et messages de commit. Exceptions : les mots imposés par React, TypeScript ou les bibliothèques, et les identifiants du jeu (`Build_ConstructorMk1_C`, `Desc_IronPlate_C`…).
- Les noms des objets et des machines affichés viennent toujours des données (`nom`), jamais écrits en dur.
- Les calculs (débits, électricité, bilans) sont des **fonctions pures** dans `src/calculs/`, sans dépendance à React, et chacune a ses tests Vitest. Les composants affichent, ils ne calculent pas.
- Accès aux données uniquement via `src/data/donnees.ts` (ajouter une fonction là si besoin).
- Unités : objets/min pour les solides, m³/min pour les fluides, MW pour l'électricité, horloge en fraction (1 = 100 %, de 0,01 à 2,5). Afficher les nombres au format français (virgule décimale, `toLocaleString('fr-FR')`).
- Électricité d'une machine à l'horloge h : `electricite_MW * h ** exposant_horloge`.
- Débit d'une machine : débit de la recette × horloge. Débit d'une foreuse : `debit_par_min_normal × pureté × horloge`.
- Pas de `any`. Des types explicites pour les données sauvegardées.
- Composants petits et lisibles : un composant par fichier, du CSS simple dans `src/index.css` ou un fichier `.css` à côté du composant.
- Pas de nouvelle bibliothèque sans raison claire ; la mentionner dans ce fichier si on en ajoute une.
- Les fichiers d'usine exportés portent un numéro de version de format, pour pouvoir les relire après une évolution de l'outil.

## Règles du jeu à respecter

- Deux types de branchements : **convoyeur** et **tuyau**. Un convoyeur ne se relie jamais à un tuyau, et une sortie va toujours vers une entrée. Couleurs : convoyeur `--convoyeur` (orange), tuyau `--tuyau` (bleu).
- Nombre de branchements par bâtiment : champ `ports` des données (le tableau du cahier des charges est la référence s'ils diffèrent).
- Répartiteur : partage à parts égales entre ses sorties reliées ; ce qu'une sortie ne peut pas prendre va aux autres.
- Convoyeurs Mk.1 à Mk.6 : 60, 120, 270, 480, 780, 1 200 /min. Tuyaux Mk.1 : 300 m³/min, Mk.2 : 600 m³/min. Signaler les liens saturés.
- Pureté des gisements : impur ×0,5, normal ×1, pur ×2.
- Calcul des débits (décidé le 13/12/2026) :
  - chaque lien porte le débit de chaque objet (convoyeurs mélangés suivis objet par objet) ; une machine ne prend que les objets de sa recette ;
  - une machine dont une sortie n'est pas branchée ou est bloquée ralentit ou s'arrête, comme en jeu ;
  - une jonction de tuyaux répartit comme un répartiteur (parts égales, le surplus va aux autres) ;
  - un lien est saturé quand il bride le débit : l'amont voudrait envoyer plus que sa capacité, et l'aval prendrait plus que sa capacité. Il l'est aussi quand il est plein, que l'amont voudrait envoyer plus, et que le calcul refait avec ce lien sans limite y fait passer plus (l'aval se cale parfois sur ce qui arrive : une assembleuse qui manque de plaques prend moins de vis).
  - le résultat ne dépend pas de l'ordre des nœuds : un répartiteur ou un groupeur réserve sa part à chaque entrée sans regarder ce qu'elle envoie déjà (corrigé le 13/12/2026 : avant, une machine sortant sur un répartiteur pouvait ne jamais démarrer).
- Pas de recettes alternatives en première version (les masquer par défaut, ne pas les supprimer des données). Pas de simulation du remplissage dans le temps. Pas de mods.

## Données du jeu

`src/data/satisfactory-donnees-fr.json` vient du fichier français du jeu. Les `ports` ont été saisis à la main et les `taille` sont calculées : les deux restent à vérifier en jeu. La jonction de tuyaux n'est pas dans le fichier : elle est à ajouter dans le code (son coût de construction est celui de la jonction de pipeline en croix). Les coûts de construction (`couts_construction`, lus avec `coutConstruction`, `coutElement`, `coutLien`) viennent des recettes du pistolet de construction ; la règle « 1 coût par 2 m » des convoyeurs et tuyaux est marquée `a_verifier`. Après toute modification du JSON, relancer `npm test` (tests de cohérence dans `src/data/donnees.test.ts`).

## État d'avancement

- [x] Étape 1 : projet prêt pour VS Code (structure, données, documentation, prompts).
- [x] Étape 2 : éditeur de schéma (`docs/prompts/etape-2-editeur-schema.md`).
  - [x] 2a : nœuds par famille (machine, extracteur, générateur, répartiteur, groupeur, conteneur, réservoir, jonction), liens, règles de connexion (`src/etat/connexion.ts`), panneau d'ajout, suppression (Suppr). L'éditeur est en `ConnectionMode.Loose` pour les jonctions : `orienterConnexion` refuse les connexions interdites et remet chaque lien dans le sens sortie → entrée.
  - [x] 2b : recette et horloge des machines, gisement / modèle / horloge des extracteurs, objet et débit sur chaque branchement. Calculs dans `src/calculs/` (`debits.ts`, `branchements.ts`, `format.ts`).
  - [x] Raccourcis : Ctrl+C / Ctrl+V (nœuds avec leurs réglages et les liens entre eux, `src/etat/presse-papiers.ts`), Alt+clic sur un lien ou un branchement pour débrancher, bout de lien lâché dans le vide = débranché. Horloge réglable en tapant un débit voulu (`horlogePourDebit`).
  - [x] 2c : niveau de chaque lien (Mk.1…), débit sur les liens, liens saturés en rouge. Calcul dans `src/calculs/reseau.ts` (moteur) et `src/calculs/schema.ts` (traduction du schéma de l'éditeur).
  - [x] 2d : sauvegarde automatique dans le navigateur, plusieurs usines, export / import en .json versionné. Recherche rapide Maj+A (AZERTY) / Maj+Q (QWERTY), touche physique `KeyQ`.
- [x] Étape 3 : consommations et liaisons entre usines (`docs/prompts/etape-3-consommations-liaisons.md`).
  - [x] 3a : électricité de chaque machine et extracteur (puissance variable : moyenne et plage), générateurs réglables (carburant, horloge, eau, déchets, MW produits ; dans le moteur de réseau ils se comportent comme une machine), panneau « Bilan de l'usine ». Le bilan est théorique (horloges réglées, sans ralentissement). Réglage `carburant` ajouté au fichier (facultatif).
  - [x] 3b : nœuds « Entrée d'usine » / « Sortie d'usine » (objet, débit, convoyeur ou tuyau ; format de fichier version 2), onglet « Carte des usines » (une usine = un nœud, liaison sortie → entrée du même objet et du même type), import de l'usine d'un autre joueur (nom du joueur, lecture seule, réimport = mise à jour), bilan global des manques et surplus (`src/calculs/carte.ts`). Bilan théorique : un manque dans une usine ne réduit pas ce qu'elle envoie.
- [x] Étape 4 : plan au sol et application de bureau (`docs/prompts/etape-4-plan-au-sol-bureau.md`).
  - [x] 4a : onglet « Plan au sol » dessiné en SVG (grille de fondations 8 m, zoom, déplacement). Décidé le 13/12/2026 : chaque bâtiment occupe une case (une fondation), répartiteurs / groupeurs / jonctions une demi-case, entrées / sorties d'usine en repères ; pas de rotation ; la place vient du schéma (colonnes et rangées resserrées) tant que l'élément n'a pas été déplacé à la main ; liens du schéma tracés ; étages (4 m par défaut, base au premier étage, autres étages en transparence) ; chevauchements signalés ; nombre de fondations (sous les bâtiments et rectangle englobant). Plan enregistré avec l'usine (format de fichier version 4). Calculs dans `src/calculs/plan.ts`. Les `taille` réelles des données ne servent pas au plan.
  - [x] 4b : application de bureau Electron, exe portable (electron-builder, cible `portable`). Sauvegarde dans Documents\Plans Satisfactory par le preload ; le navigateur garde localStorage. Export / import par boîtes de dialogue natives. Le stockage du navigateur n'est pas lisible depuis l'application (profils séparés) : au premier lancement, un message explique comment exporter puis importer.

- [x] Étape 5 : matériaux de construction. Longueur de chaque lien (calculée sur le plan au sol d'un centre à l'autre en équerre, modifiable dans le schéma en sélectionnant le lien), convoyeur vertical ou tuyau entre deux étages, fondations par étage (modèle au choix, fondations en plus), éléments ajoutés à la main (logistique et électricité), panneau « Matériaux de construction » à droite du plan au sol (total, détail par catégorie, copie en texte), total de toutes les usines dans le bilan global de la carte. Format de fichier version 5. Calcul dans `src/calculs/materiaux.ts`. Comme tous les éléments sont sur le plan au sol, chaque lien a une longueur calculée ; « lien sans longueur » ne sert que si un bout manque.

Mettre à jour cette liste, et la section « Organisation du code » si elle change, à la fin de chaque étape.

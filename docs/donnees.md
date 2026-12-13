# Format des données du jeu

Fichier : `src/data/satisfactory-donnees-fr.json` (copie de travail ; types TypeScript et accès dans `src/data/donnees.ts`).

Débits en objets/min, fluides en m³/min, électricité en MW, à 100 % d'horloge sauf mention.

| Clé | Contenu | Nombre |
| --- | --- | --- |
| `purete` | Multiplicateurs : impur 0,5, normal 1, pur 2. | 3 |
| `machines` | Machines de production : `electricite_MW`, `exposant_horloge`, `ports`, `taille`. | 11 |
| `recettes` | `machine`, `entrees` et `sorties` (objet + `par_min`). Options : `alternative`, `evenement`, `electricite_variable_MW` {min, max}. | 291 (dont 110 alternatives, 12 d'événement) |
| `extracteurs` | Foreuses Mk.1 à Mk.3, puits de pétrole, pompe à eau : `debit_par_min_normal`. | 5 |
| `generateurs` | `production_MW`, `carburants` (avec `complement` en eau ou `dechet` nucléaire). | 4 |
| `convoyeurs` | Mk.1 à Mk.6 : `max_par_min`. | 6 |
| `pipelines` | Mk.1 et Mk.2 : `max_m3_par_min`. | 2 |
| `stockages` | Conteneurs (`emplacements` 24 ou 48) et réservoirs (`capacite_m3` 400 ou 2 400). | 4 |
| `repartiteurs_groupeurs` | Répartiteurs (normal, programmable, intelligent) et groupeurs (normal, prioritaire). | 5 |
| `objets` | Indexés par identifiant : `nom`, `fluide`, `ressource_brute`. | 168 |
| `couts_construction` | Coût de construction (pistolet de construction) : `id` du bâtiment, `categorie`, `materiaux` (objet + `quantite`), `unite`, `metres_par_cout`, `a_verifier`. | 77 |

## Coûts de construction

Extraits du fichier du jeu `docs/source-jeu/fr-FR.json` (copie de `<Satisfactory>/CommunityResources/Docs/fr-FR.json`) par `scripts/extraire-couts-construction.ts` (script et commande pas encore présents dans ce dossier). Après une mise à jour du jeu, recopier le fichier puis lancer :

```
npm run extraire-couts -- docs/source-jeu/fr-FR.json
npm test
```

Dans le fichier du jeu, un coût de construction est une recette (`FGRecipe`) dont `mProducedIn` contient `BP_BuildGun_C` ; `mProduct` donne l'élément construit (`Desc_X_C`, qui correspond au bâtiment `Build_X_C`) et `mIngredients` les matériaux.

| Catégorie | Contenu | Nombre |
| --- | --- | --- |
| `batiment` | Toutes les machines, extracteurs, générateurs, stockages, répartiteurs et groupeurs des données. | 29 |
| `convoyeur` | Convoyeurs Mk.1 à Mk.6. | 6 |
| `convoyeur_vertical` | Convoyeurs verticaux (élévateurs) Mk.1 à Mk.6. | 6 |
| `tuyau` | Pipelines Mk.1 et Mk.2, avec et sans indicateur de débit. | 4 |
| `logistique` | Jonctions de pipeline (croix et T), pompes Mk.1 et Mk.2, valve, pylônes et supports de convoyeur et de pipeline, passages de sol. | 12 |
| `electricite` | Ligne électrique, poteaux Mk.1 à Mk.3, pylône électrique. | 5 |
| `fondation` | Fondations de 8 m × 8 m (1, 2 et 4 m d'épaisseur, tous revêtements), fondation en verre, cadre métallique. Toutes coûtent 5 béton, sauf le cadre (5 tôles d'acier) et le verre (5 béton + 2 tôles d'acier). | 15 |

Coût à la longueur (`unite: "par_longueur"`) : matériaux × arrondi supérieur de (longueur / `metres_par_cout`).

- Ligne électrique : 1 câble par tranche de 25 m. Cette règle est donnée par le fichier (`mLengthPerCost`).
- Convoyeurs, convoyeurs verticaux et tuyaux : `metres_par_cout` = 2 m. C'est la longueur d'un tronçon de maillage dans le fichier (`mMeshLength`, `mMeshHeight`), ce qui donne environ 0,5 matériau par mètre comme l'indique le wiki. **À vérifier en jeu** (`a_verifier: true`) : le coût réel d'un convoyeur de 20 m, d'un convoyeur vertical de 8 m et d'un tuyau de 20 m.

## Formules

- Électricité à l'horloge h (1 = 100 %) : `electricite_MW * h ** exposant_horloge` (exposant 1,3219).
- Débit d'une recette à l'horloge h : `par_min * h`.
- Débit d'une foreuse : `debit_par_min_normal * purete * h`.

## Points à vérifier en jeu

- `ports` : saisis à la main.
- `taille` : calculées depuis les volumes d'encombrement, rotations ignorées. À vérifier avant le plan au sol.
- Machines à puissance variable (accélérateur de particules, convertisseur, encodeur quantique) : `electricite_MW` vaut 0, la puissance est dans la recette (`electricite_variable_MW`).
- La jonction de tuyaux (4 branchements, sens selon le raccordement) n'est pas dans `machines` ni `stockages`, mais son coût est dans `couts_construction` (`Build_PipelineJunction_Cross_C`).
- La règle de coût à la longueur des convoyeurs, convoyeurs verticaux et tuyaux (voir plus haut).

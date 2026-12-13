# Planificateur d'usines Satisfactory

## Objectif

Un outil en français pour **dessiner nos propres plans d'usines** Satisfactory, à deux : c'est nous qui posons les machines et les conteneurs, et l'outil fait les comptes. Il ne génère pas d'usine à notre place. Chacun a son outil sur son PC ; les plans s'échangent par fichiers.

## Fonctions de l'outil

| Fonction | Ce qu'on doit pouvoir faire |
| --- | --- |
| Schéma de l'usine | Poser soi-même les machines, les déplacer, choisir leur recette et les relier. Voir le débit sur chaque liaison. |
| Conteneurs | Poser des conteneurs de stockage (24 emplacements), industriels (48) et des réservoirs de fluide (400 ou 2 400 m³). Voir leurs débits d'entrée et de sortie. |
| Consommations | Pour chaque machine : ce qu'elle consomme et produit par minute, et son électricité en MW selon la vitesse d'horloge. Totaux par usine. |
| Gisements | Déclarer chaque nœud : ressource, pureté (impur ×0,5, normal ×1, pur ×2), foreuse, vitesse d'horloge. L'outil calcule le débit par minute. |
| Liaisons entre usines | Définir les entrées et sorties de chaque usine, puis brancher une sortie sur l'entrée d'une autre. Signaler les manques et les surplus. |
| Plan au sol | Placer les bâtiments à l'échelle sur une grille de fondations de 8 m × 8 m, étage par étage. |
| Échange | Exporter une usine dans un fichier et importer celle de l'autre joueur. |

## Interface nodale

L'éditeur fonctionne comme les nœuds de Blender : chaque élément est un bloc avec ses vraies entrées et sorties, et on tire un lien d'un branchement à un autre. Un branchement de convoyeur ne se relie pas à un branchement de tuyau, et une sortie va toujours vers une entrée.

| Élément | Entrées | Sorties |
| --- | --- | --- |
| Répartiteur | 1 convoyeur | 3 convoyeurs |
| Groupeur | 3 convoyeurs | 1 convoyeur |
| Fonderie | 1 convoyeur | 1 convoyeur |
| Constructeur | 1 convoyeur | 1 convoyeur |
| Assembleuse, fonderie avancée | 2 convoyeurs | 1 convoyeur |
| Façonneuse | 4 convoyeurs | 1 convoyeur |
| Raffinerie, conditionneur | 1 convoyeur, 1 tuyau | 1 convoyeur, 1 tuyau |
| Mélangeur | 2 convoyeurs, 2 tuyaux | 1 convoyeur, 1 tuyau |
| Conteneur de stockage | 1 convoyeur | 1 convoyeur |
| Conteneur industriel | 2 convoyeurs | 2 convoyeurs |
| Réservoir de fluide | 1 tuyau | 1 tuyau |
| Jonction de tuyaux | 4 branchements, sens selon le raccordement | |

Un répartiteur partage à parts égales entre ses sorties reliées ; ce qu'une sortie ne peut pas prendre va aux autres. Le nombre de branchements est à vérifier en jeu.

## Données du jeu

Le fichier `satisfactory-donnees-fr.json`, tiré du fichier français du jeu, contient les recettes, les objets, les machines et leur électricité, les foreuses, les générateurs, les convoyeurs, les tuyaux et les stockages. Les entrées et sorties des bâtiments ont été ajoutées à la main. Les tailles des bâtiments sont calculées et restent à vérifier en jeu avant le plan au sol.

## Étapes de construction

Chaque étape donne un outil utilisable, à tester en jeu avant de passer à la suivante.

1. Données : fait (`satisfactory-donnees-fr.json`).
2. Éditeur de schéma : interface nodale, poser des machines, des gisements, des répartiteurs, des groupeurs et des conteneurs, les relier branchement par branchement, voir les débits, sauvegarder et exporter.
3. Consommations : ressources et électricité par machine et par usine, alertes de manque et de liens saturés.
4. Liaisons entre usines : import des usines de l'autre joueur, bilan global des manques et surplus.
5. Plan au sol : grille de fondations, bâtiments à l'échelle, étages.

## Décisions

- On choisit le niveau de chaque convoyeur (Mk.1 à Mk.6 : 60, 120, 270, 480, 780, 1 200 par minute) et de chaque tuyau (Mk.1 : 300 m³/min, Mk.2 : 600). L'outil signale les liens saturés.
- Les recettes alternatives ne sont pas nécessaires pour la première version.
- Pas de simulation du remplissage des conteneurs dans le temps.
- Pas de mods pour le moment.

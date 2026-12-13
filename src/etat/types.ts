import type { Edge, Node } from '@xyflow/react';
import type { Famille, Purete } from '../data/donnees';

export type TypeBranchement = 'convoyeur' | 'tuyau';

/** Données propres à chaque nœud, sauvegardées avec l'usine. */
export type DonneesNoeud = {
  /** Identifiant de l'élément dans les données du jeu (ex. Build_ConstructorMk1_C). */
  elementId: string;
  /** Extracteur sur gisement uniquement. */
  purete?: Purete;
  /** Extracteur sur gisement uniquement : objet extrait (ex. Desc_OreIron_C). */
  ressource?: string;
  /** Machine uniquement : recette choisie (ex. Recipe_IronPlate_C). */
  recetteId?: string;
  /** Générateur uniquement : carburant brûlé (ex. Desc_Coal_C). */
  carburant?: string;
  /** Entrée ou sortie d'usine : objet reçu ou envoyé (ex. Desc_IronPlate_C). */
  objet?: string;
  /** Entrée ou sortie d'usine : débit par minute (objets/min ou m³/min). Absent = 0. */
  debit?: number;
  /** Entrée ou sortie d'usine : type de son branchement. Absent = convoyeur. */
  typeLien?: TypeBranchement;
  /** Machine, extracteur et générateur : vitesse d'horloge en fraction (1 = 100 %, de 0,01 à 2,5). Absente = 1. */
  horloge?: number;
};

export type DonneesLien = {
  type: TypeBranchement;
  /** Niveau du convoyeur (1 à 6) ou du tuyau (1 à 2). Absent = Mk.1. */
  niveau?: number;
  /**
   * Longueur au sol saisie à la main, en mètres. Absente = longueur calculée sur le plan au sol
   * (la partie verticale entre deux étages est toujours calculée).
   */
  longueur_m?: number;
};

/** Le `type` React Flow d'un nœud est sa famille : il choisit le composant affiché. */
export type NoeudUsine = Node<DonneesNoeud, Famille>;
export type LienUsine = Edge<DonneesLien>;

/** Un étage du plan au sol. Les étages sont rangés du bas vers le haut. */
export type Etage = {
  id: string;
  nom: string;
  /** Hauteur de l'étage (du sol de cet étage au sol de l'étage du dessus), en mètres. */
  hauteur_m: number;
  /** Modèle de fondation de l'étage (ex. Build_Foundation_8x1_01_C). Absent = fondation de 1 m. */
  fondation?: string;
  /** Fondations ajoutées à la main (allées, marge), en plus de celles sous les bâtiments. */
  fondationsEnPlus?: number;
};

/**
 * Place d'un élément déplacé à la main sur le plan au sol.
 * Les éléments sans placement suivent leur position dans le schéma, au premier étage.
 */
export type Placement = {
  /** Nœud du schéma (un seul placement par nœud). */
  noeudId: string;
  etageId: string;
  /** Coin en haut à gauche, en mètres (multiple de 8 pour un bâtiment, de 4 pour une demi-case). */
  x_m: number;
  y_m: number;
};

/**
 * Élément de construction ajouté à la main dans la liste des matériaux (pylône, support, poteau, pompe, valve…).
 * `quantite` : nombre d'éléments, ou longueur en mètres pour un élément payé à la longueur (ligne électrique).
 */
export type AjoutMateriaux = { id: string; coutId: string; quantite: number };

/** Plan au sol d'une usine : ses étages, les éléments déplacés à la main, et les éléments ajoutés à la main. */
export type PlanUsine = { etages: Etage[]; placements: Placement[]; ajouts?: AjoutMateriaux[] };

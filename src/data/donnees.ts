// Seul point d'accès aux données du jeu : rien d'autre n'importe le JSON.
import brut from './satisfactory-donnees-fr.json';

export type Ports = {
  entrees_convoyeur: number;
  entrees_tuyau: number;
  sorties_convoyeur: number;
  sorties_tuyau: number;
};

export type Famille =
  | 'machine'
  | 'extracteur'
  | 'generateur'
  | 'repartiteur'
  | 'groupeur'
  | 'conteneur'
  | 'reservoir'
  | 'jonction'
  | 'entree_usine'
  | 'sortie_usine';

export type Purete = 'impur' | 'normal' | 'pur';

/** Carburant d'un générateur, consommé à 100 % d'horloge. */
export type Carburant = {
  objet: string;
  par_min: number;
  /** Consommé en plus du carburant (ex. l'eau du générateur à charbon). */
  complement?: { objet: string; par_min: number };
  /** Produit en brûlant le carburant (ex. déchets nucléaires). */
  dechet?: { objet: string; par_min: number };
};

/** Encombrement d'un bâtiment, en mètres (à vérifier en jeu : valeurs calculées). */
export type Taille = { largeur_m: number; longueur_m: number; hauteur_m: number };

/** Un bâtiment que l'on peut poser dans l'éditeur. */
export type Element = {
  id: string;
  nom: string;
  famille: Famille;
  ports: Ports;
  /** Encombrement au sol et en hauteur ; absent pour les éléments sans bâtiment (jonction, entrées / sorties d'usine…). */
  taille?: Taille;
  /** Extracteur posé sur un gisement (pureté et ressource à choisir). */
  avecGisement?: boolean;
  /** Fluide extrait (sortie tuyau) ou solide (sortie convoyeur). */
  extraitFluide?: boolean;
  /** Extracteur : débit par minute sur un gisement normal, à 100 %. */
  debitNormal?: number;
  /** Extracteur sans gisement : objet toujours extrait (ex. l'eau de la pompe à eau). */
  ressourceFixe?: string;
  carburants?: Carburant[];
  /** Machine et extracteur : électricité consommée à 100 %, en MW. */
  electricite_MW?: number;
  /** Machine et extracteur : électricité à l'horloge h = electricite_MW × h ^ exposant_horloge. */
  exposant_horloge?: number;
  /** Générateur : électricité produite à 100 %, en MW. */
  production_MW?: number;
};

export type Objet = { id: string; nom: string; fluide: boolean; ressource_brute: boolean };

export type QuantiteObjet = { objet: string; par_min: number };

export type Recette = {
  id: string;
  nom: string;
  machine: string;
  entrees: QuantiteObjet[];
  sorties: QuantiteObjet[];
  alternative?: boolean;
  evenement?: boolean;
  /** Machines à puissance variable (ex. accélérateur de particules) : plage à 100 %, en MW. */
  electricite_variable_MW?: { min: number; max: number };
};

/** Catégorie d'un coût de construction (pistolet de construction). */
export type CategorieCout =
  | 'batiment'
  | 'convoyeur'
  | 'convoyeur_vertical'
  | 'tuyau'
  | 'logistique'
  | 'electricite'
  | 'fondation';

/** Matériau d'un coût de construction. */
export type QuantiteMateriau = { objet: string; quantite: number };

/**
 * Coût de construction d'un élément. `par_element` : coût d'un élément posé.
 * `par_longueur` : coût × arrondi supérieur (longueur en m / metres_par_cout).
 */
export type CoutConstruction = {
  /** Bâtiment construit (ex. Build_ConstructorMk1_C). */
  id: string;
  nom: string;
  categorie: CategorieCout;
  materiaux: QuantiteMateriau[];
  unite: 'par_element' | 'par_longueur';
  metres_par_cout?: number;
  /** Règle supposée, à vérifier en jeu. */
  a_verifier?: boolean;
};

type Batiment = { id: string; nom: string; ports: Ports; taille?: Taille };
type Consommateur = Batiment & { electricite_MW: number; exposant_horloge: number };
type DonneesBrutes = {
  purete: Record<Purete, number>;
  machines: Consommateur[];
  recettes: Recette[];
  extracteurs: (Consommateur & { debit_par_min_normal: number })[];
  generateurs: (Batiment & { carburants: Carburant[]; production_MW: number })[];
  stockages: (Batiment & { capacite_m3?: number })[];
  repartiteurs_groupeurs: Batiment[];
  objets: Record<string, Omit<Objet, 'id'>>;
  convoyeurs: { nom: string; max_par_min: number }[];
  pipelines: { nom: string; max_m3_par_min: number }[];
  couts_construction: (Omit<CoutConstruction, 'materiaux'> & { materiaux: (QuantiteMateriau & { nom: string })[] })[];
};

const donnees = brut as DonneesBrutes;

/** Extracteurs qui ne se posent pas sur un gisement, avec l'objet qu'ils extraient. */
const EXTRACTEURS_SANS_GISEMENT: Record<string, string> = { Build_WaterPump_C: 'Desc_Water_C' };

/** La jonction de tuyaux n'existe pas dans le fichier du jeu : ajoutée ici. */
export const ID_JONCTION = 'Jonction_Tuyaux';
export const NB_BRANCHEMENTS_JONCTION = 4;
const JONCTION: Element = {
  id: ID_JONCTION,
  nom: 'Jonction de tuyaux',
  famille: 'jonction',
  // Les 4 branchements n'ont pas de sens fixe : voir NB_BRANCHEMENTS_JONCTION.
  ports: { entrees_convoyeur: 0, entrees_tuyau: 0, sorties_convoyeur: 0, sorties_tuyau: 0 },
};

/**
 * Entrée et sortie d'usine : ce que l'usine reçoit d'une autre usine ou lui envoie.
 * Pas dans le fichier du jeu : ajoutées ici. Leur unique branchement (convoyeur ou tuyau) dépend du réglage.
 */
export const ID_ENTREE_USINE = 'Entree_Usine';
export const ID_SORTIE_USINE = 'Sortie_Usine';
const SANS_PORTS: Ports = { entrees_convoyeur: 0, entrees_tuyau: 0, sorties_convoyeur: 0, sorties_tuyau: 0 };
const ENTREE_USINE: Element = { id: ID_ENTREE_USINE, nom: "Entrée d'usine", famille: 'entree_usine', ports: SANS_PORTS };
const SORTIE_USINE: Element = { id: ID_SORTIE_USINE, nom: "Sortie d'usine", famille: 'sortie_usine', ports: SANS_PORTS };

/** Branchement d'une entrée ou d'une sortie d'usine : une sortie pour l'entrée d'usine (elle alimente l'usine), et inversement. */
export function portsPointUsine(famille: 'entree_usine' | 'sortie_usine', type: 'convoyeur' | 'tuyau'): Ports {
  const un = (sens: 'entrees' | 'sorties', t: 'convoyeur' | 'tuyau') => (sens === (famille === 'entree_usine' ? 'sorties' : 'entrees') && t === type ? 1 : 0);
  return {
    entrees_convoyeur: un('entrees', 'convoyeur'),
    entrees_tuyau: un('entrees', 'tuyau'),
    sorties_convoyeur: un('sorties', 'convoyeur'),
    sorties_tuyau: un('sorties', 'tuyau'),
  };
}

/** Familles que l'on place sur le plan au sol : seules celles-ci gardent leur taille. */
const FAMILLES_PLACABLES: Famille[] = ['machine', 'extracteur', 'generateur', 'conteneur', 'reservoir'];

function versElement(b: Batiment, famille: Famille): Element {
  const e: Element = { id: b.id, nom: b.nom, famille, ports: b.ports };
  if (b.taille && FAMILLES_PLACABLES.includes(famille)) e.taille = b.taille;
  return e;
}

function electricite(b: Consommateur): Pick<Element, 'electricite_MW' | 'exposant_horloge'> {
  return { electricite_MW: b.electricite_MW, exposant_horloge: b.exposant_horloge };
}

const ELEMENTS: Element[] = [
  ...donnees.machines.map((b) => ({ ...versElement(b, 'machine'), ...electricite(b) })),
  ...donnees.extracteurs.map((b) => ({
    ...versElement(b, 'extracteur'),
    ...electricite(b),
    avecGisement: !(b.id in EXTRACTEURS_SANS_GISEMENT),
    ressourceFixe: EXTRACTEURS_SANS_GISEMENT[b.id],
    extraitFluide: b.ports.sorties_tuyau > 0,
    debitNormal: b.debit_par_min_normal,
  })),
  ...donnees.generateurs.map((b) => ({
    ...versElement(b, 'generateur'),
    carburants: b.carburants,
    production_MW: b.production_MW,
  })),
  ...donnees.repartiteurs_groupeurs.map((b) =>
    versElement(b, b.ports.sorties_convoyeur > b.ports.entrees_convoyeur ? 'repartiteur' : 'groupeur'),
  ),
  ...donnees.stockages.map((b) => versElement(b, b.capacite_m3 !== undefined ? 'reservoir' : 'conteneur')),
  JONCTION,
  ENTREE_USINE,
  SORTIE_USINE,
];

const PAR_ID = new Map(ELEMENTS.map((e) => [e.id, e]));

/** Groupes du panneau d'ajout, dans l'ordre d'affichage. */
export const FAMILLES: { familles: Famille[]; libelle: string }[] = [
  { familles: ['entree_usine', 'sortie_usine'], libelle: "Entrées et sorties d'usine" },
  { familles: ['extracteur'], libelle: 'Foreuses et extracteurs' },
  { familles: ['machine'], libelle: 'Machines de production' },
  { familles: ['generateur'], libelle: "Générateurs d'électricité" },
  { familles: ['repartiteur'], libelle: 'Répartiteurs' },
  { familles: ['groupeur'], libelle: 'Groupeurs' },
  { familles: ['conteneur'], libelle: 'Conteneurs' },
  { familles: ['reservoir'], libelle: 'Réservoirs' },
  { familles: ['jonction'], libelle: 'Tuyauterie' },
];

export function listerElements(): Element[] {
  return ELEMENTS;
}

export function trouverElement(id: string): Element | undefined {
  return PAR_ID.get(id);
}

/** Taille d'un bâtiment que l'on peut placer sur le plan au sol ; undefined pour les autres éléments. */
export function tailleElement(id: string): Taille | undefined {
  return PAR_ID.get(id)?.taille;
}

export function trouverObjet(id: string): Objet | undefined {
  const o = donnees.objets[id];
  return o ? { id, ...o } : undefined;
}

/** Ressources que l'on peut extraire d'un gisement, solides ou fluides. */
export function ressourcesDeGisement(fluide: boolean): Objet[] {
  return Object.entries(donnees.objets)
    .filter(([, o]) => o.ressource_brute && o.fluide === fluide)
    .map(([id, o]) => ({ id, ...o }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

export function multiplicateurPurete(p: Purete): number {
  return donnees.purete[p];
}

/**
 * Recettes standard d'une machine : sans les recettes alternatives ni celles
 * des événements (elles restent dans les données), triées par nom.
 */
export function recettesDeMachine(machineId: string): Recette[] {
  return donnees.recettes
    .filter((r) => r.machine === machineId && !r.alternative && !r.evenement)
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

export function trouverRecette(id: string): Recette | undefined {
  return donnees.recettes.find((r) => r.id === id);
}

/** Carburant choisi pour un générateur, s'il fait partie de ceux qu'il accepte. */
export function carburantDeGenerateur(elementId: string, objet: string | undefined): Carburant | undefined {
  if (!objet) return undefined;
  return trouverElement(elementId)?.carburants?.find((c) => c.objet === objet);
}

/** Tous les objets solides ou fluides, triés par nom (choix de l'objet d'une entrée ou sortie d'usine). */
export function listerObjets(fluide: boolean): Objet[] {
  return Object.entries(donnees.objets)
    .filter(([, o]) => o.fluide === fluide)
    .map(([id, o]) => ({ id, ...o }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

export function estFluide(objetId: string): boolean {
  return donnees.objets[objetId]?.fluide ?? false;
}

export function nomObjet(objetId: string): string {
  return donnees.objets[objetId]?.nom ?? objetId;
}

/** Modèles interchangeables avec cet extracteur (ex. foreuses Mk.1 à Mk.3), lui compris. */
export function extracteursCompatibles(elementId: string): Element[] {
  const e = trouverElement(elementId);
  if (!e || e.famille !== 'extracteur') return [];
  return ELEMENTS.filter(
    (x) =>
      x.famille === 'extracteur' &&
      x.avecGisement === e.avecGisement &&
      x.extraitFluide === e.extraitFluide &&
      JSON.stringify(x.ports) === JSON.stringify(e.ports),
  );
}

/** Un niveau de convoyeur ou de tuyau (Mk.1, Mk.2…). */
export type NiveauLien = { niveau: number; nom: string; capacite: number };

/** Niveaux disponibles pour un type de lien, du plus petit au plus grand (niveau 1 = Mk.1). */
export function niveauxLien(type: 'convoyeur' | 'tuyau'): NiveauLien[] {
  return type === 'convoyeur'
    ? donnees.convoyeurs.map((c, i) => ({ niveau: i + 1, nom: c.nom, capacite: c.max_par_min }))
    : donnees.pipelines.map((c, i) => ({ niveau: i + 1, nom: c.nom, capacite: c.max_m3_par_min }));
}

/** Capacité par minute d'un lien ; un niveau inconnu est ramené au plus proche. */
export function niveauLien(type: 'convoyeur' | 'tuyau', niveau: number): NiveauLien {
  const niveaux = niveauxLien(type);
  return niveaux[Math.min(niveaux.length, Math.max(1, Math.round(niveau))) - 1];
}

// --- Coûts de construction ---

const COUTS = new Map<string, CoutConstruction>(
  donnees.couts_construction.map((c) => [
    c.id,
    { ...c, materiaux: c.materiaux.map((m) => ({ objet: m.objet, quantite: m.quantite })) },
  ]),
);

/** Coût de construction d'un élément (identifiant du bâtiment, ex. Build_ConstructorMk1_C). */
export function coutConstruction(id: string): CoutConstruction | undefined {
  return COUTS.get(id);
}

/** Coûts d'une catégorie, dans l'ordre du fichier. */
export function coutsDeCategorie(categorie: CategorieCout): CoutConstruction[] {
  return [...COUTS.values()].filter((c) => c.categorie === categorie);
}

/** La jonction de tuyaux de l'éditeur se construit comme une jonction de pipeline en croix. */
const COUT_JONCTION = 'Build_PipelineJunction_Cross_C';

/**
 * Coût à compter pour un élément du schéma : le sien, celui de la jonction de pipeline pour la jonction de tuyaux,
 * aucun pour les entrées / sorties d'usine (ce ne sont pas des bâtiments).
 */
export function coutElement(elementId: string): CoutConstruction | undefined {
  if (elementId === ID_JONCTION) return COUTS.get(COUT_JONCTION);
  return COUTS.get(elementId);
}

/** Coût d'un lien au niveau donné (Mk.1…) : convoyeur, convoyeur vertical, ou tuyau (droit ou vertical). */
export function coutLien(type: 'convoyeur' | 'tuyau', niveau: number, vertical: boolean): CoutConstruction | undefined {
  const n = niveauLien(type, niveau).niveau;
  if (type === 'tuyau') return COUTS.get(n === 1 ? 'Build_Pipeline_C' : `Build_PipelineMK${n}_C`);
  return COUTS.get(vertical ? `Build_ConveyorLiftMk${n}_C` : `Build_ConveyorBeltMk${n}_C`);
}

/** Fondation proposée par défaut pour un étage. */
export const FONDATION_PAR_DEFAUT = 'Build_Foundation_8x1_01_C';

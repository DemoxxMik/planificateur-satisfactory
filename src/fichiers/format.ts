// Format des fichiers d'usine (export, import, sauvegarde dans le navigateur).
// Le format porte un numéro de version : si on le fait évoluer, augmenter VERSION_FORMAT
// et ajouter une étape dans `migrer` pour relire les anciens fichiers.
import {
  carburantDeGenerateur,
  coutConstruction,
  estFluide,
  niveauxLien,
  nomObjet,
  ressourcesDeGisement,
  trouverElement,
  trouverObjet,
  trouverRecette,
  type Purete,
} from '../data/donnees';
import { aimanter, coteGabarit, gabarit } from '../calculs/plan';
import { lireBranchement, orienterConnexion } from '../etat/connexion';
import { creerLien } from '../etat/liens';
import { planVide } from '../etat/plan';
import type { ContenuUsine } from '../etat/usine';
import type { AjoutMateriaux, Etage, LienUsine, NoeudUsine, Placement, PlanUsine, TypeBranchement } from '../etat/types';

export const MARQUE_FORMAT = 'planificateur-satisfactory/usine';
/**
 * Version 2 : entrées et sorties d'usine (réglages objet, debit, typeLien).
 * Version 3 : plan au sol (champ `plan` : étages et place des bâtiments, avec rotation).
 * Version 4 : plan au sol en cases de fondation ; `placements` ne contient que les éléments déplacés à la main,
 * sans rotation.
 * Version 5 : matériaux de construction (champs facultatifs) : `longueur_m` des liens, `fondation` et
 * `fondationsEnPlus` des étages, `ajouts` du plan (éléments de construction ajoutés à la main).
 */
export const VERSION_FORMAT = 5;

/** Réglages d'un nœud ; seuls ceux qui ont un sens pour l'élément sont présents. */
export type ReglagesFichier = {
  recette?: string;
  horloge?: number;
  purete?: Purete;
  ressource?: string;
  /** Générateur : objet brûlé. */
  carburant?: string;
  /** Entrée ou sortie d'usine : objet, débit par minute et type de branchement. */
  objet?: string;
  debit?: number;
  typeLien?: TypeBranchement;
};

export type NoeudFichier = {
  id: string;
  /** Identifiant du bâtiment dans les données du jeu (ex. Build_ConstructorMk1_C). */
  element: string;
  position: { x: number; y: number };
  reglages: ReglagesFichier;
};

export type LienFichier = {
  id: string;
  source: string;
  /** Branchement de sortie (ex. s-convoyeur-0, ou j-1 sur une jonction). */
  sourceBranchement: string;
  cible: string;
  /** Branchement d'entrée (ex. e-convoyeur-0). */
  cibleBranchement: string;
  type: TypeBranchement;
  /** Niveau du convoyeur ou du tuyau : 1 = Mk.1. */
  niveau: number;
  /** Longueur au sol saisie à la main, en mètres (absente = calculée sur le plan au sol). */
  longueur_m?: number;
};

export type EtageFichier = {
  id: string;
  nom: string;
  /** Hauteur de l'étage, en mètres. */
  hauteur_m: number;
  /** Modèle de fondation (ex. Build_Foundation_8x1_01_C) ; absent = fondation de 1 m. */
  fondation?: string;
  /** Fondations ajoutées à la main, en plus de celles sous les bâtiments. */
  fondationsEnPlus?: number;
};

/** Élément déplacé à la main sur le plan au sol (les autres suivent leur position dans le schéma). */
export type PlacementFichier = {
  /** Identifiant du nœud (un seul placement par nœud). */
  noeud: string;
  etage: string;
  /** Coin en haut à gauche, en mètres. */
  x_m: number;
  y_m: number;
};

/** Élément de construction ajouté à la main : nombre posé, ou longueur en mètres (ligne électrique). */
export type AjoutFichier = { element: string; quantite: number };

/** Plan au sol : étages rangés du bas vers le haut, éléments déplacés à la main, éléments de construction ajoutés. */
export type PlanFichier = { etages: EtageFichier[]; placements: PlacementFichier[]; ajouts?: AjoutFichier[] };

/** Contenu d'un fichier d'usine exporté (version 5). */
export type FichierUsine = {
  format: typeof MARQUE_FORMAT;
  version: typeof VERSION_FORMAT;
  nom: string;
  noeuds: NoeudFichier[];
  liens: LienFichier[];
  /** Absent des fichiers des versions 1 et 2 (un plan vide est alors créé à la lecture). */
  plan?: PlanFichier;
};

export type ResultatImport = { ok: true; usine: ContenuUsine } | { ok: false; erreur: string };

/** Nombre maximal d'erreurs détaillées dans un message. */
const ERREURS_MAX = 5;

// --- Export ---

export function exporterUsine(usine: ContenuUsine): FichierUsine {
  return {
    format: MARQUE_FORMAT,
    version: VERSION_FORMAT,
    nom: usine.nom,
    noeuds: usine.noeuds.map((n) => {
      const reglages: ReglagesFichier = {};
      if (n.data.recetteId !== undefined) reglages.recette = n.data.recetteId;
      if (n.data.horloge !== undefined) reglages.horloge = n.data.horloge;
      if (n.data.purete !== undefined) reglages.purete = n.data.purete;
      if (n.data.ressource !== undefined) reglages.ressource = n.data.ressource;
      if (n.data.carburant !== undefined) reglages.carburant = n.data.carburant;
      if (n.data.objet !== undefined) reglages.objet = n.data.objet;
      if (n.data.debit !== undefined) reglages.debit = n.data.debit;
      if (n.data.typeLien !== undefined) reglages.typeLien = n.data.typeLien;
      return {
        id: n.id,
        element: n.data.elementId,
        position: { x: Math.round(n.position.x * 10) / 10, y: Math.round(n.position.y * 10) / 10 },
        reglages,
      };
    }),
    liens: usine.liens.map((l) => ({
      id: l.id,
      source: l.source,
      sourceBranchement: l.sourceHandle ?? '',
      cible: l.target,
      cibleBranchement: l.targetHandle ?? '',
      type: l.data?.type ?? 'convoyeur',
      niveau: l.data?.niveau ?? 1,
      ...(l.data?.longueur_m !== undefined ? { longueur_m: l.data.longueur_m } : {}),
    })),
    plan: {
      etages: usine.plan.etages.map((e) => ({
        id: e.id,
        nom: e.nom,
        hauteur_m: e.hauteur_m,
        ...(e.fondation !== undefined ? { fondation: e.fondation } : {}),
        ...(e.fondationsEnPlus ? { fondationsEnPlus: e.fondationsEnPlus } : {}),
      })),
      placements: usine.plan.placements.map((p) => ({
        noeud: p.noeudId,
        etage: p.etageId,
        x_m: p.x_m,
        y_m: p.y_m,
      })),
      ajouts: (usine.plan.ajouts ?? []).map((a) => ({ element: a.coutId, quantite: a.quantite })),
    },
  };
}

/** Nom de fichier pour l'export : le nom de l'usine, sans caractères interdits par Windows. */
export function nomDeFichier(nomUsine: string): string {
  const propre = [...nomUsine]
    .filter((c) => c.charCodeAt(0) >= 32 && !'<>:"/\\|?*'.includes(c))
    .join('')
    .replace(/[. ]+$/, '')
    .trim();
  return `${propre || 'usine'}.json`;
}

// --- Import ---

function estObjet(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function estNombre(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function estTexte(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

/**
 * Ramène un fichier d'une ancienne version au format actuel.
 * Version 1 → 2 : rien à convertir (la version 2 ajoute seulement les entrées et sorties d'usine).
 * Version 2 → 3 : pas de plan au sol ; `lirePlan` crée un plan vide quand le champ `plan` est absent.
 * Version 3 → 4 : la rotation des placements disparaît ; `lirePlan` ramène les positions sur la grille.
 * Version 4 → 5 : rien à convertir (les champs des matériaux sont facultatifs).
 */
function migrer(fichier: Record<string, unknown>): Record<string, unknown> {
  const plan = fichier.plan;
  if (fichier.version === 3 && estObjet(plan) && Array.isArray(plan.placements)) {
    const placements = plan.placements.map((p: unknown) => {
      if (!estObjet(p)) return p;
      const { rotation: _rotation, ...reste } = p;
      return reste;
    });
    return { ...fichier, version: VERSION_FORMAT, plan: { ...plan, placements } };
  }
  return { ...fichier, version: VERSION_FORMAT };
}

function lireNoeud(v: unknown, numero: number, erreurs: string[]): NoeudUsine | null {
  const ici = `Élément n° ${numero}`;
  if (!estObjet(v)) return erreurs.push(`${ici} : description illisible.`), null;
  const { id, element: elementId, position, reglages = {} } = v;
  if (!estTexte(id)) return erreurs.push(`${ici} : identifiant manquant.`), null;
  if (!estTexte(elementId)) return erreurs.push(`${ici} : bâtiment manquant.`), null;
  const element = trouverElement(elementId);
  if (!element) return erreurs.push(`${ici} : bâtiment inconnu « ${elementId} ».`), null;
  const ici2 = `${ici} (${element.nom})`;
  if (!estObjet(position) || !estNombre(position.x) || !estNombre(position.y)) {
    return erreurs.push(`${ici2} : position invalide.`), null;
  }
  if (!estObjet(reglages)) return erreurs.push(`${ici2} : réglages illisibles.`), null;

  const data: NoeudUsine['data'] = { elementId };
  const { recette, horloge, purete, ressource, carburant, objet, debit, typeLien } = reglages;
  if (recette !== undefined) {
    const r = estTexte(recette) ? trouverRecette(recette) : undefined;
    if (!r) return erreurs.push(`${ici2} : recette inconnue « ${String(recette)} ».`), null;
    if (r.machine !== elementId) return erreurs.push(`${ici2} : la recette « ${r.nom} » ne se fait pas dans ce bâtiment.`), null;
    data.recetteId = r.id;
  }
  if (horloge !== undefined) {
    if (!estNombre(horloge) || horloge < 0.01 || horloge > 2.5) {
      return erreurs.push(`${ici2} : horloge invalide (attendu entre 1 et 250 %).`), null;
    }
    data.horloge = horloge;
  }
  if (purete !== undefined) {
    if (purete !== 'impur' && purete !== 'normal' && purete !== 'pur') {
      return erreurs.push(`${ici2} : pureté invalide « ${String(purete)} » (impur, normal ou pur).`), null;
    }
    data.purete = purete;
  }
  if (ressource !== undefined) {
    if (!estTexte(ressource) || !ressourcesDeGisement(element.extraitFluide ?? false).some((o) => o.id === ressource)) {
      return erreurs.push(`${ici2} : ressource de gisement invalide « ${String(ressource)} ».`), null;
    }
    data.ressource = ressource;
  }
  if (carburant !== undefined) {
    if (!estTexte(carburant) || !carburantDeGenerateur(elementId, carburant)) {
      return erreurs.push(`${ici2} : carburant invalide « ${String(carburant)} ».`), null;
    }
    data.carburant = carburant;
  }
  if (typeLien !== undefined) {
    if (typeLien !== 'convoyeur' && typeLien !== 'tuyau') {
      return erreurs.push(`${ici2} : type de branchement invalide (convoyeur ou tuyau).`), null;
    }
    data.typeLien = typeLien;
  }
  if (objet !== undefined) {
    if (!estTexte(objet) || !trouverObjet(objet)) return erreurs.push(`${ici2} : objet inconnu « ${String(objet)} ».`), null;
    if (estFluide(objet) !== ((data.typeLien ?? 'convoyeur') === 'tuyau')) {
      return erreurs.push(`${ici2} : « ${nomObjet(objet)} » ne passe pas par un ${data.typeLien ?? 'convoyeur'}.`), null;
    }
    data.objet = objet;
  }
  if (debit !== undefined) {
    if (!estNombre(debit) || debit < 0) return erreurs.push(`${ici2} : débit invalide.`), null;
    data.debit = debit;
  }
  return { id, type: element.famille, position: { x: position.x, y: position.y }, data };
}

function lireLien(v: unknown, numero: number, noeuds: Map<string, NoeudUsine>, dejaLus: LienUsine[], erreurs: string[]): LienUsine | null {
  const ici = `Lien n° ${numero}`;
  if (!estObjet(v)) return erreurs.push(`${ici} : description illisible.`), null;
  const { id, source, sourceBranchement, cible, cibleBranchement, type, niveau, longueur_m } = v;
  if (!estTexte(id)) return erreurs.push(`${ici} : identifiant manquant.`), null;
  if (!estTexte(source) || !noeuds.has(source)) return erreurs.push(`${ici} : part d'un élément absent du fichier.`), null;
  if (!estTexte(cible) || !noeuds.has(cible)) return erreurs.push(`${ici} : arrive sur un élément absent du fichier.`), null;
  if (!estTexte(sourceBranchement) || !lireBranchement(sourceBranchement)) return erreurs.push(`${ici} : branchement de départ invalide.`), null;
  if (!estTexte(cibleBranchement) || !lireBranchement(cibleBranchement)) return erreurs.push(`${ici} : branchement d'arrivée invalide.`), null;
  if (type !== 'convoyeur' && type !== 'tuyau') return erreurs.push(`${ici} : type invalide (convoyeur ou tuyau).`), null;
  if (!estNombre(niveau) || !Number.isInteger(niveau) || niveau < 1 || niveau > niveauxLien(type).length) {
    return erreurs.push(`${ici} : niveau invalide (Mk.1 à Mk.${niveauxLien(type).length} pour un ${type}).`), null;
  }
  // Mêmes règles que dans l'éditeur : convoyeur avec convoyeur, sortie vers entrée, un lien par branchement.
  const connexion = { source, sourceHandle: sourceBranchement, target: cible, targetHandle: cibleBranchement };
  const orientee = orienterConnexion(connexion, dejaLus);
  if (!orientee || lireBranchement(sourceBranchement)?.type !== type) {
    return erreurs.push(`${ici} : branchement interdit (types différents, sens inversé ou branchement déjà relié).`), null;
  }
  if (longueur_m !== undefined && (!estNombre(longueur_m) || longueur_m < 0 || longueur_m > LONGUEUR_MAX_M)) {
    return erreurs.push(`${ici} : longueur invalide.`), null;
  }
  const lien = creerLien(orientee, id, niveau);
  if (longueur_m !== undefined && lien.data) lien.data.longueur_m = longueur_m;
  return lien;
}

/** Plus grande longueur (lien) ou quantité (élément ajouté) acceptée. */
const LONGUEUR_MAX_M = 100_000;

/** Plus grande hauteur d'étage acceptée, en mètres. */
const HAUTEUR_ETAGE_MAX_M = 1000;

/**
 * Lit le plan au sol ; un plan absent (fichier des versions 1 et 2) donne un plan vide.
 * Les positions sont ramenées sur la grille : fondation pour un bâtiment, demi-case pour les petits éléments.
 */
function lirePlan(v: unknown, noeuds: Map<string, NoeudUsine>, erreurs: string[]): PlanUsine {
  if (v === undefined) return planVide();
  const ici = 'Plan au sol';
  if (!estObjet(v) || !Array.isArray(v.etages) || !Array.isArray(v.placements)) {
    erreurs.push(`${ici} : description illisible.`);
    return planVide();
  }
  if (v.etages.length === 0) erreurs.push(`${ici} : il faut au moins un étage.`);

  const etages: Etage[] = [];
  v.etages.forEach((e, i) => {
    const ici2 = `${ici}, étage n° ${i + 1}`;
    if (!estObjet(e) || !estTexte(e.id)) return void erreurs.push(`${ici2} : identifiant manquant.`);
    if (etages.some((x) => x.id === e.id)) return void erreurs.push(`${ici2} : identifiant en double.`);
    if (typeof e.nom !== 'string') return void erreurs.push(`${ici2} : nom manquant.`);
    if (!estNombre(e.hauteur_m) || e.hauteur_m <= 0 || e.hauteur_m > HAUTEUR_ETAGE_MAX_M) {
      return void erreurs.push(`${ici2} : hauteur invalide.`);
    }
    const etage: Etage = { id: e.id, nom: e.nom, hauteur_m: e.hauteur_m };
    if (e.fondation !== undefined) {
      if (!estTexte(e.fondation) || coutConstruction(e.fondation)?.categorie !== 'fondation') {
        return void erreurs.push(`${ici2} : modèle de fondation inconnu « ${String(e.fondation)} ».`);
      }
      etage.fondation = e.fondation;
    }
    if (e.fondationsEnPlus !== undefined) {
      if (!estNombre(e.fondationsEnPlus) || !Number.isInteger(e.fondationsEnPlus) || e.fondationsEnPlus < 0 || e.fondationsEnPlus > LONGUEUR_MAX_M) {
        return void erreurs.push(`${ici2} : nombre de fondations en plus invalide.`);
      }
      etage.fondationsEnPlus = e.fondationsEnPlus;
    }
    etages.push(etage);
  });

  const placements: Placement[] = [];
  v.placements.forEach((p, i) => {
    const ici2 = `${ici}, élément déplacé n° ${i + 1}`;
    if (!estObjet(p)) return void erreurs.push(`${ici2} : description illisible.`);
    const { noeud, etage, x_m, y_m } = p;
    const n = estTexte(noeud) ? noeuds.get(noeud) : undefined;
    if (!estTexte(noeud) || !n) return void erreurs.push(`${ici2} : élément absent du fichier.`);
    if (placements.some((x) => x.noeudId === noeud)) return void erreurs.push(`${ici2} : élément placé deux fois.`);
    if (!estTexte(etage) || !etages.some((e) => e.id === etage)) return void erreurs.push(`${ici2} : étage inconnu.`);
    if (!estNombre(x_m) || !estNombre(y_m)) return void erreurs.push(`${ici2} : position invalide.`);
    const pas = coteGabarit(gabarit(n.type ?? 'machine'));
    placements.push({ noeudId: noeud, etageId: etage, x_m: aimanter(x_m, pas), y_m: aimanter(y_m, pas) });
  });

  const ajouts: AjoutMateriaux[] = [];
  if (v.ajouts !== undefined && !Array.isArray(v.ajouts)) erreurs.push(`${ici} : éléments ajoutés illisibles.`);
  if (Array.isArray(v.ajouts)) {
    v.ajouts.forEach((a, i) => {
      const ici2 = `${ici}, élément ajouté n° ${i + 1}`;
      if (!estObjet(a)) return void erreurs.push(`${ici2} : description illisible.`);
      if (!estTexte(a.element) || !coutConstruction(a.element)) {
        return void erreurs.push(`${ici2} : élément de construction inconnu « ${String(a.element)} ».`);
      }
      if (!estNombre(a.quantite) || a.quantite < 0 || a.quantite > LONGUEUR_MAX_M) {
        return void erreurs.push(`${ici2} : quantité invalide.`);
      }
      ajouts.push({ id: `ajout-${i + 1}`, coutId: a.element, quantite: a.quantite });
    });
  }
  return { etages, placements, ajouts };
}

/** Vérifie un contenu lu dans un fichier et le transforme en usine ; sinon, explique pourquoi en français. */
export function importerUsine(contenu: unknown): ResultatImport {
  if (!estObjet(contenu) || contenu.format !== MARQUE_FORMAT) {
    return { ok: false, erreur: "Ce fichier n'est pas une usine du planificateur Satisfactory." };
  }
  if (!estNombre(contenu.version) || !Number.isInteger(contenu.version) || contenu.version < 1) {
    return { ok: false, erreur: 'Numéro de version du fichier manquant ou invalide.' };
  }
  if (contenu.version > VERSION_FORMAT) {
    return {
      ok: false,
      erreur: `Ce fichier vient d'une version plus récente de l'outil (format ${contenu.version}, cet outil lit jusqu'au format ${VERSION_FORMAT}). Mettez l'outil à jour.`,
    };
  }
  const fichier = migrer(contenu);
  if (typeof fichier.nom !== 'string') return { ok: false, erreur: "Le nom de l'usine est manquant." };
  if (!Array.isArray(fichier.noeuds) || !Array.isArray(fichier.liens)) {
    return { ok: false, erreur: 'Le fichier ne contient pas la liste des éléments et des liens.' };
  }

  const erreurs: string[] = [];
  const noeuds = new Map<string, NoeudUsine>();
  fichier.noeuds.forEach((v, i) => {
    const n = lireNoeud(v, i + 1, erreurs);
    if (n && noeuds.has(n.id)) erreurs.push(`Élément n° ${i + 1} : identifiant en double.`);
    else if (n) noeuds.set(n.id, n);
  });
  const liens: LienUsine[] = [];
  fichier.liens.forEach((v, i) => {
    const l = lireLien(v, i + 1, noeuds, liens, erreurs);
    if (l && liens.some((x) => x.id === l.id)) erreurs.push(`Lien n° ${i + 1} : identifiant en double.`);
    else if (l) liens.push(l);
  });

  const plan = lirePlan(fichier.plan, noeuds, erreurs);

  if (erreurs.length > 0) {
    const detail = erreurs.slice(0, ERREURS_MAX).map((e) => `• ${e}`).join('\n');
    const reste = erreurs.length > ERREURS_MAX ? `\n… et ${erreurs.length - ERREURS_MAX} autre(s) erreur(s).` : '';
    return { ok: false, erreur: `Le fichier contient des erreurs :\n${detail}${reste}` };
  }
  return { ok: true, usine: { nom: fichier.nom, noeuds: [...noeuds.values()], liens, plan } };
}

/** Lit le texte d'un fichier .json et l'importe. */
export function lireFichierUsine(texte: string): ResultatImport {
  let contenu: unknown;
  try {
    contenu = JSON.parse(texte);
  } catch {
    return { ok: false, erreur: "Ce fichier n'est pas un fichier JSON lisible." };
  }
  return importerUsine(contenu);
}

// Carte des usines : entrées et sorties de chaque usine, liaisons entre usines, bilan global.
// Calculs purs, sans React ; testés dans carte.test.ts.
// Les valeurs sont théoriques (horloges réglées) : un manque dans une usine ne réduit pas
// ce qu'elle envoie aux autres.
import { trouverElement, type QuantiteMateriau } from '../data/donnees';
import type { LienUsine, NoeudUsine, PlanUsine, TypeBranchement } from '../etat/types';
import { bilanUsine, type BilanUsine } from './bilan';
import { fonctionnementNoeud } from './fonctionnement';
import { additionnerMateriaux, materiauxUsine } from './materiaux';

/** Écart en dessous duquel deux débits sont considérés égaux. */
const EPS = 1e-6;

/** Entrée ou sortie d'une usine, vue de la carte. L'identifiant est celui du nœud dans le schéma. */
export type PointUsine = { id: string; objet?: string; debit: number; type: TypeBranchement };

export type UsineCarte = {
  id: string;
  nom: string;
  /** Joueur à qui appartient l'usine, pour les usines importées (lecture seule). */
  joueur?: string;
  entrees: PointUsine[];
  sorties: PointUsine[];
  bilan: BilanUsine;
  /** Matériaux de construction de l'usine (total par objet) ; vide si on ne connaît pas ses liens et son plan. */
  materiaux: QuantiteMateriau[];
  /** Un coût compté dans `materiaux` est à vérifier en jeu. */
  materiauxAVerifier: boolean;
};

/** Liaison d'une sortie d'usine vers l'entrée d'une autre usine. */
export type Liaison = { id: string; source: string; sortie: string; cible: string; entree: string };

/**
 * Résumé d'une usine pour la carte : ses entrées et sorties (de haut en bas dans le schéma), son bilan,
 * et ses matériaux de construction si on donne ses liens et son plan au sol.
 */
export function resumeUsine(
  id: string,
  nom: string,
  noeuds: NoeudUsine[],
  joueur?: string,
  construction?: { liens: LienUsine[]; plan: PlanUsine },
): UsineCarte {
  const materiaux = construction ? materiauxUsine({ noeuds, ...construction }) : null;
  const points = (famille: 'entree_usine' | 'sortie_usine'): PointUsine[] =>
    noeuds
      .filter((n) => trouverElement(n.data.elementId)?.famille === famille)
      .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x)
      .map((n) => ({
        id: n.id,
        objet: n.data.objet,
        debit: Math.max(0, n.data.debit ?? 0),
        type: n.data.typeLien ?? 'convoyeur',
      }));
  return {
    id,
    nom,
    joueur,
    entrees: points('entree_usine'),
    sorties: points('sortie_usine'),
    bilan: bilanUsine(noeuds.map((n) => fonctionnementNoeud(n.data))),
    materiaux: materiaux?.total ?? [],
    materiauxAVerifier: materiaux?.aVerifier ?? false,
  };
}

/**
 * Vérifie une liaison : renvoie null si elle est permise, sinon la raison du refus.
 * Une sortie va vers l'entrée d'une autre usine, avec le même objet et le même type de branchement,
 * et chaque entrée ou sortie ne prend qu'une liaison.
 */
export function verifierLiaison(
  usines: UsineCarte[],
  liaisons: Liaison[],
  proposee: Omit<Liaison, 'id'>,
): string | null {
  if (proposee.source === proposee.cible) return 'Une usine ne se relie pas à elle-même.';
  const source = usines.find((u) => u.id === proposee.source);
  const cible = usines.find((u) => u.id === proposee.cible);
  const sortie = source?.sorties.find((p) => p.id === proposee.sortie);
  const entree = cible?.entrees.find((p) => p.id === proposee.entree);
  if (!sortie || !entree) return "La sortie ou l'entrée n'existe plus.";
  if (!sortie.objet || !entree.objet) return "Choisissez d'abord l'objet de la sortie et de l'entrée.";
  if (sortie.objet !== entree.objet) return 'La sortie et l’entrée ne portent pas le même objet.';
  if (sortie.type !== entree.type) return 'Un convoyeur ne se relie pas à un tuyau.';
  if (liaisons.some((l) => l.source === proposee.source && l.sortie === proposee.sortie)) {
    return 'Cette sortie est déjà reliée.';
  }
  if (liaisons.some((l) => l.cible === proposee.cible && l.entree === proposee.entree)) {
    return 'Cette entrée est déjà reliée.';
  }
  return null;
}

export type EtatLiaison = {
  liaison: Liaison;
  /** Raison pour laquelle la liaison ne compte pas (usine modifiée depuis…), ou null. */
  refus: string | null;
  objet?: string;
  /** Débit de la sortie. */
  envoye: number;
  /** Débit attendu par l'entrée. */
  attendu: number;
};

export type CauseManque = 'entree_non_reliee' | 'liaison_insuffisante' | 'manque_interne';
export type CauseSurplus = 'sortie_non_reliee' | 'liaison_excedentaire' | 'surplus_interne';

/** Un manque ou un surplus, avec l'usine où il se trouve. */
export type Constat<Cause> = { usine: string; objet: string; quantite: number; cause: Cause };

export type LigneGlobale = { objet: string; manque: number; surplus: number };

export type BilanGlobal = {
  electricite: { consommee: number; produite: number; solde: number };
  liaisons: EtatLiaison[];
  manques: Constat<CauseManque>[];
  surplus: Constat<CauseSurplus>[];
  /** Total des manques et des surplus par objet, triés par identifiant d'objet. */
  objets: LigneGlobale[];
  /** Matériaux de construction de toutes les usines, du plus grand au plus petit. */
  materiaux: QuantiteMateriau[];
  materiauxAVerifier: boolean;
};

/**
 * Bilan de toutes les usines de la carte, en tenant compte des liaisons :
 * - une entrée d'usine non reliée, ou reliée à une sortie qui envoie moins, est un manque ;
 * - une sortie d'usine non reliée, ou reliée à une entrée qui attend moins, est un surplus ;
 * - dans chaque usine, un objet consommé (ou envoyé) plus qu'il n'est produit (ou reçu) est un manque interne,
 *   et l'inverse un surplus interne.
 */
export function bilanGlobal(usines: UsineCarte[], liaisons: Liaison[]): BilanGlobal {
  const etats: EtatLiaison[] = [];
  const valides: Liaison[] = [];
  for (const liaison of liaisons) {
    const refus = verifierLiaison(usines, valides, liaison);
    const sortie = usines.find((u) => u.id === liaison.source)?.sorties.find((p) => p.id === liaison.sortie);
    const entree = usines.find((u) => u.id === liaison.cible)?.entrees.find((p) => p.id === liaison.entree);
    etats.push({ liaison, refus, objet: sortie?.objet, envoye: sortie?.debit ?? 0, attendu: entree?.debit ?? 0 });
    if (!refus) valides.push(liaison);
  }

  const manques: Constat<CauseManque>[] = [];
  const surplus: Constat<CauseSurplus>[] = [];
  const electricite = { consommee: 0, produite: 0, solde: 0 };

  for (const u of usines) {
    electricite.consommee += u.bilan.electricite.consommee;
    electricite.produite += u.bilan.electricite.produite;

    for (const e of u.entrees) {
      if (!e.objet || e.debit <= EPS) continue;
      const l = valides.find((x) => x.cible === u.id && x.entree === e.id);
      const fourni = l ? (etats.find((x) => x.liaison === l)?.envoye ?? 0) : 0;
      if (e.debit - fourni > EPS) {
        manques.push({ usine: u.id, objet: e.objet, quantite: e.debit - fourni, cause: l ? 'liaison_insuffisante' : 'entree_non_reliee' });
      }
    }
    for (const s of u.sorties) {
      if (!s.objet || s.debit <= EPS) continue;
      const l = valides.find((x) => x.source === u.id && x.sortie === s.id);
      const pris = l ? (etats.find((x) => x.liaison === l)?.attendu ?? 0) : 0;
      if (s.debit - pris > EPS) {
        surplus.push({ usine: u.id, objet: s.objet, quantite: s.debit - pris, cause: l ? 'liaison_excedentaire' : 'sortie_non_reliee' });
      }
    }
    for (const o of u.bilan.objets) {
      if (o.solde < -EPS) manques.push({ usine: u.id, objet: o.objet, quantite: -o.solde, cause: 'manque_interne' });
      if (o.solde > EPS) surplus.push({ usine: u.id, objet: o.objet, quantite: o.solde, cause: 'surplus_interne' });
    }
  }
  electricite.solde = electricite.produite - electricite.consommee;

  const totaux = new Map<string, LigneGlobale>();
  const ligne = (objet: string) => {
    let l = totaux.get(objet);
    if (!l) totaux.set(objet, (l = { objet, manque: 0, surplus: 0 }));
    return l;
  };
  for (const m of manques) ligne(m.objet).manque += m.quantite;
  for (const s of surplus) ligne(s.objet).surplus += s.quantite;

  return {
    electricite,
    liaisons: etats,
    manques,
    surplus,
    objets: [...totaux.values()].sort((a, b) => a.objet.localeCompare(b.objet)),
    materiaux: additionnerMateriaux(usines.map((u) => u.materiaux)),
    materiauxAVerifier: usines.some((u) => u.materiauxAVerifier),
  };
}

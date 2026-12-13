// Modifications du plan au sol d'une usine (fonctions pures, utilisées par le store `useUsine`).
import { HAUTEUR_ETAGE_PAR_DEFAUT_M } from '../calculs/plan';
import type { AjoutMateriaux, Etage, NoeudUsine, Placement, PlanUsine } from './types';

/** Identifiant du premier étage d'un plan neuf (ou d'un fichier d'avant le plan au sol). */
export const ID_PREMIER_ETAGE = 'etage-1';

/** Plan d'une usine neuve : un rez-de-chaussée de 4 m, tout suit le schéma. */
export function planVide(): PlanUsine {
  return { etages: [{ id: ID_PREMIER_ETAGE, nom: 'Rez-de-chaussée', hauteur_m: HAUTEUR_ETAGE_PAR_DEFAUT_M }], placements: [], ajouts: [] };
}

/** Fixe la place d'un élément déplacé à la main (un seul placement par élément). */
export function placer(plan: PlanUsine, placement: Placement): PlanUsine {
  const deja = plan.placements.some((p) => p.noeudId === placement.noeudId);
  return {
    ...plan,
    placements: deja
      ? plan.placements.map((p) => (p.noeudId === placement.noeudId ? placement : p))
      : [...plan.placements, placement],
  };
}

/** L'élément reprend sa place tirée du schéma, au premier étage. */
export function remettreCommeSchema(plan: PlanUsine, noeudId: string): PlanUsine {
  return { ...plan, placements: plan.placements.filter((p) => p.noeudId !== noeudId) };
}

/** Ajoute un étage au-dessus des autres. */
export function ajouterEtage(plan: PlanUsine, id: string): PlanUsine {
  const etage: Etage = { id, nom: `Étage ${plan.etages.length}`, hauteur_m: HAUTEUR_ETAGE_PAR_DEFAUT_M };
  return { ...plan, etages: [...plan.etages, etage] };
}

export function modifierEtage(plan: PlanUsine, id: string, modifs: Partial<Omit<Etage, 'id'>>): PlanUsine {
  return { ...plan, etages: plan.etages.map((e) => (e.id === id ? { ...e, ...modifs } : e)) };
}

/**
 * Supprime un étage : ses éléments reprennent leur place tirée du schéma, au premier étage.
 * Le dernier étage ne se supprime pas.
 */
export function supprimerEtage(plan: PlanUsine, id: string): PlanUsine {
  if (plan.etages.length <= 1) return plan;
  return {
    ...plan,
    etages: plan.etages.filter((e) => e.id !== id),
    placements: plan.placements.filter((p) => p.etageId !== id),
  };
}

/** Retire les placements des éléments qui ne sont plus dans le schéma. Renvoie le même plan s'il n'y a rien à retirer. */
export function nettoyerPlan(plan: PlanUsine, noeuds: NoeudUsine[]): PlanUsine {
  const ids = new Set(noeuds.map((n) => n.id));
  const gardes = plan.placements.filter((p) => ids.has(p.noeudId));
  return gardes.length === plan.placements.length ? plan : { ...plan, placements: gardes };
}

/** Ajoute un élément de construction à la main (pylône, poteau, ligne électrique…). */
export function ajouterAuxMateriaux(plan: PlanUsine, ajout: AjoutMateriaux): PlanUsine {
  return { ...plan, ajouts: [...(plan.ajouts ?? []), ajout] };
}

/** Change la quantité (ou la longueur) d'un élément ajouté à la main. */
export function modifierAjout(plan: PlanUsine, id: string, quantite: number): PlanUsine {
  return { ...plan, ajouts: (plan.ajouts ?? []).map((a) => (a.id === id ? { ...a, quantite } : a)) };
}

export function retirerAjout(plan: PlanUsine, id: string): PlanUsine {
  return { ...plan, ajouts: (plan.ajouts ?? []).filter((a) => a.id !== id) };
}

import type { CauseManque, CauseSurplus, UsineCarte } from '../../calculs/carte';

export const LIBELLES_CAUSES: Record<CauseManque | CauseSurplus, string> = {
  entree_non_reliee: 'entrée non reliée',
  liaison_insuffisante: 'la sortie reliée envoie moins',
  manque_interne: "l'usine consomme ou envoie plus qu'elle ne produit ou reçoit",
  sortie_non_reliee: 'sortie non reliée',
  liaison_excedentaire: "l'entrée reliée attend moins",
  surplus_interne: "produit sans être consommé ni envoyé",
};

/** Nom d'une usine, avec le joueur pour les usines importées. */
export function nomAffiche(u: Pick<UsineCarte, 'nom' | 'joueur'> | undefined): string {
  if (!u) return '?';
  return u.joueur ? `${u.nom} (${u.joueur})` : u.nom;
}

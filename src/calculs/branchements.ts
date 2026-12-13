// Répartition des objets d'une recette sur les branchements d'une machine.
import type { Flux } from './debits';

export type FluxBranchement = Flux & { fluide: boolean };

/**
 * Associe chaque objet à un branchement, dans l'ordre de la recette :
 * les solides sur les convoyeurs, les fluides sur les tuyaux.
 * Clés : identifiants de branchement (e-convoyeur-0, s-tuyau-0…).
 */
export function objetsParBranchement(
  debits: { entrees: Flux[]; sorties: Flux[] },
  estFluide: (objet: string) => boolean,
): Record<string, FluxBranchement> {
  const resultat: Record<string, FluxBranchement> = {};
  const placer = (sens: 'e' | 's', flux: Flux[]) => {
    const compteurs = { convoyeur: 0, tuyau: 0 };
    for (const f of flux) {
      const fluide = estFluide(f.objet);
      const type = fluide ? 'tuyau' : 'convoyeur';
      resultat[`${sens}-${type}-${compteurs[type]++}`] = { ...f, fluide };
    }
  };
  placer('e', debits.entrees);
  placer('s', debits.sorties);
  return resultat;
}

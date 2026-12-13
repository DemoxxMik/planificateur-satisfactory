// Copier-coller de nœuds : fonctions pures, testées dans presse-papiers.test.ts.
import type { LienUsine, NoeudUsine } from './types';

export type Copie = { noeuds: NoeudUsine[]; liens: LienUsine[] };

/** Copie les nœuds choisis avec leurs réglages, et les liens qui les relient entre eux. */
export function copier(ids: string[], noeuds: NoeudUsine[], liens: LienUsine[]): Copie {
  const choisis = new Set(ids);
  return {
    noeuds: noeuds.filter((n) => choisis.has(n.id)).map((n) => structuredClone(n)),
    liens: liens.filter((l) => choisis.has(l.source) && choisis.has(l.target)).map((l) => structuredClone(l)),
  };
}

/**
 * Prépare une copie à coller : nouveaux identifiants, position décalée,
 * nœuds collés sélectionnés (pour les déplacer tout de suite).
 */
export function preparerCollage(copie: Copie, decalage: number, nouvelId: () => string): Copie {
  const correspondance = new Map(copie.noeuds.map((n) => [n.id, nouvelId()]));
  const noeuds = copie.noeuds.map((n) => ({
    ...structuredClone(n),
    id: correspondance.get(n.id)!,
    position: { x: n.position.x + decalage, y: n.position.y + decalage },
    selected: true,
  }));
  const liens = copie.liens.map((l) => ({
    ...structuredClone(l),
    id: nouvelId(),
    source: correspondance.get(l.source)!,
    target: correspondance.get(l.target)!,
    selected: false,
  }));
  return { noeuds, liens };
}

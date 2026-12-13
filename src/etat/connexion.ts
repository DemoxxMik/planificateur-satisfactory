// Règles de connexion entre branchements, sans React : testées dans connexion.test.ts.
import type { Connection } from '@xyflow/react';
import type { LienUsine, TypeBranchement } from './types';

/**
 * Sens d'un branchement. « libre » : branchement de jonction, dont le sens
 * est fixé par le lien qu'on y raccorde.
 */
export type Sens = 'entree' | 'sortie' | 'libre';

export type Branchement = { sens: Sens; type: TypeBranchement; index: number };

// Identifiants des branchements (handles React Flow) :
//   e-convoyeur-0, s-tuyau-1 … pour les bâtiments ; j-0 à j-3 pour la jonction.
export function idBranchement(sens: Sens, type: TypeBranchement, index: number): string {
  return sens === 'libre' ? `j-${index}` : `${sens === 'entree' ? 'e' : 's'}-${type}-${index}`;
}

export function lireBranchement(id: string | null | undefined): Branchement | null {
  if (!id) return null;
  const j = /^j-(\d+)$/.exec(id);
  if (j) return { sens: 'libre', type: 'tuyau', index: Number(j[1]) };
  const m = /^([es])-(convoyeur|tuyau)-(\d+)$/.exec(id);
  if (!m) return null;
  return { sens: m[1] === 'e' ? 'entree' : 'sortie', type: m[2] as TypeBranchement, index: Number(m[3]) };
}

function estOccupe(noeud: string, branchement: string, liens: LienUsine[]): boolean {
  return liens.some(
    (l) =>
      (l.source === noeud && l.sourceHandle === branchement) ||
      (l.target === noeud && l.targetHandle === branchement),
  );
}

/**
 * Vérifie une connexion et la remet dans le bon sens (source = sortie, cible = entrée).
 * Renvoie null si elle est interdite :
 * - convoyeur avec tuyau ;
 * - entrée avec entrée, ou sortie avec sortie ;
 * - branchement déjà relié (un seul lien par branchement) ;
 * - nœud relié à lui-même.
 */
export function orienterConnexion(c: Connection, liens: LienUsine[]): Connection | null {
  if (c.source === c.target) return null;
  const a = lireBranchement(c.sourceHandle);
  const b = lireBranchement(c.targetHandle);
  if (!a || !b || a.type !== b.type) return null;
  if (estOccupe(c.source, c.sourceHandle!, liens) || estOccupe(c.target, c.targetHandle!, liens)) return null;

  const peutSortir = (s: Sens) => s !== 'entree';
  const peutEntrer = (s: Sens) => s !== 'sortie';
  if (peutSortir(a.sens) && peutEntrer(b.sens)) return c;
  if (peutSortir(b.sens) && peutEntrer(a.sens)) {
    return { source: c.target, sourceHandle: c.targetHandle, target: c.source, targetHandle: c.sourceHandle };
  }
  return null;
}

/** Type d'un lien valide (convoyeur ou tuyau), d'après son branchement de départ. */
export function typeDeConnexion(c: Connection): TypeBranchement {
  return lireBranchement(c.sourceHandle)?.type ?? 'convoyeur';
}

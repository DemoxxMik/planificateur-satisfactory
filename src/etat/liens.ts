// Construction des liens du schéma, partagée par l'éditeur et l'import de fichiers.
import { MarkerType, type Connection } from '@xyflow/react';
import { typeDeConnexion } from './connexion';
import type { LienUsine, TypeBranchement } from './types';

const COULEURS: Record<TypeBranchement, string> = {
  convoyeur: 'var(--convoyeur)',
  tuyau: 'var(--tuyau)',
};

/** Construit un lien orienté (source = sortie), coloré selon son type, au niveau donné (Mk.1…). */
export function creerLien(c: Connection, id: string, niveau: number): LienUsine {
  const type = typeDeConnexion(c);
  return {
    id,
    type: 'lien',
    source: c.source,
    sourceHandle: c.sourceHandle,
    target: c.target,
    targetHandle: c.targetHandle,
    data: { type, niveau },
    className: `lien-${type}`,
    markerEnd: { type: MarkerType.ArrowClosed, color: COULEURS[type] },
  };
}

import type { MouseEvent } from 'react';
import { useNodeId } from '@xyflow/react';
import { useUsine } from '../../etat/usine';

/**
 * Alt+clic sur un branchement : retire le lien qui y est branché,
 * au lieu de commencer un nouveau lien.
 */
export function useDebranchementAlt(branchement: string) {
  const noeudId = useNodeId();
  const debrancher = useUsine((s) => s.debrancher);
  return (e: MouseEvent) => {
    if (!e.altKey || !noeudId) return;
    // Capturé avant React Flow : empêche le début d'un nouveau lien.
    e.stopPropagation();
    e.preventDefault();
    debrancher(noeudId, branchement);
  };
}

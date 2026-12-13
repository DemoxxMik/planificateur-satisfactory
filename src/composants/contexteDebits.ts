import { createContext, useContext } from 'react';
import type { Diagnostic } from '../calculs/diagnostic';
import type { ResultatDebits, ResultatLien } from '../calculs/reseau';

/** Débits calculés pour toute l'usine, fournis par l'éditeur aux liens. */
export const ContexteDebits = createContext<ResultatDebits>({ liens: {}, stable: true });

export function useDebitLien(id: string): ResultatLien | undefined {
  return useContext(ContexteDebits).liens[id];
}

/** Avertissements des nœuds (machines arrêtées ou ralenties), fournis par l'éditeur. */
export const ContexteDiagnostics = createContext<Map<string, Diagnostic>>(new Map());

export function useDiagnostic(noeudId: string | null): Diagnostic | undefined {
  const diagnostics = useContext(ContexteDiagnostics);
  return noeudId ? diagnostics.get(noeudId) : undefined;
}

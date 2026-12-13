import { createContext, useContext } from 'react';
import type { BilanGlobal, UsineCarte } from '../../calculs/carte';

export type DonneesCarte = { usines: Map<string, UsineCarte>; bilan: BilanGlobal | null };

/** Usines et bilan global, fournis par la carte à ses nœuds. */
export const ContexteCarte = createContext<DonneesCarte>({ usines: new Map(), bilan: null });

export function useDonneesCarte(): DonneesCarte {
  return useContext(ContexteCarte);
}

// Store de la vue « Plan au sol » : étage affiché et élément sélectionné.
// Non enregistré (le plan lui-même est dans le store `useUsine`).
import { create } from 'zustand';
import { useUsine } from './usine';

export type EtatVuePlan = {
  /** Étage choisi ; null ou disparu = le premier étage (voir useEtageAffiche). */
  etage: string | null;
  selection: string | null;
  choisirEtage: (id: string) => void;
  selectionner: (noeudId: string | null) => void;
};

export const useVuePlan = create<EtatVuePlan>()((set) => ({
  etage: null,
  selection: null,
  choisirEtage: (etage) => set({ etage, selection: null }),
  selectionner: (selection) => set({ selection }),
}));

/** Étage affiché : celui choisi s'il existe encore dans l'usine ouverte, sinon le premier. */
export function useEtageAffiche(): string {
  const choisi = useVuePlan((s) => s.etage);
  const etages = useUsine((s) => s.plan.etages);
  return etages.find((e) => e.id === choisi)?.id ?? etages[0].id;
}

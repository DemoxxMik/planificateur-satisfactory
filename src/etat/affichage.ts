// Store de l'affichage : onglet ouvert (schéma de l'usine, plan au sol ou carte des usines). Non enregistré.
import { create } from 'zustand';

export type Onglet = 'schema' | 'plan' | 'carte';

export const useAffichage = create<{ onglet: Onglet; changerOnglet: (o: Onglet) => void }>()((set) => ({
  onglet: 'schema',
  changerOnglet: (onglet) => set({ onglet }),
}));

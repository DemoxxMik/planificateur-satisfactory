// Électricité des machines, extracteurs et générateurs : fonctions pures, sans React ni accès aux données.
import { bornerHorloge, type Flux } from './debits';

/** Électricité consommée, en MW. Pour une puissance fixe, min = max = moyenne. */
export type Electricite = { moyenne: number; min: number; max: number };

export const AUCUNE_ELECTRICITE: Electricite = { moyenne: 0, min: 0, max: 0 };

/** Puissance à l'horloge h : MW à 100 % × h ^ exposant. */
export function puissanceAHorloge(mw: number, exposant: number, horloge: number): number {
  return mw * bornerHorloge(horloge) ** exposant;
}

/**
 * Électricité d'une machine ou d'un extracteur à son horloge.
 * Si la recette est à puissance variable, la plage remplace la puissance fixe
 * et la moyenne affichée est (min + max) / 2.
 */
export function electriciteConsommee(
  batiment: { electricite_MW: number; exposant_horloge: number },
  horloge: number,
  variable?: { min: number; max: number },
): Electricite {
  const { exposant_horloge: exposant } = batiment;
  if (variable) {
    const min = puissanceAHorloge(variable.min, exposant, horloge);
    const max = puissanceAHorloge(variable.max, exposant, horloge);
    return { moyenne: (min + max) / 2, min, max };
  }
  const mw = puissanceAHorloge(batiment.electricite_MW, exposant, horloge);
  return { moyenne: mw, min: mw, max: mw };
}

/** Carburant d'un générateur (même forme que dans les données). */
export type CarburantGenerateur = {
  objet: string;
  par_min: number;
  complement?: Flux;
  dechet?: Flux;
};

/**
 * Ce qu'un générateur consomme (carburant, et eau si besoin), rejette (déchets)
 * et produit en MW à l'horloge h : tout est proportionnel à l'horloge.
 */
export function fonctionnementGenerateur(
  carburant: CarburantGenerateur,
  productionMW: number,
  horloge: number,
): { entrees: Flux[]; sorties: Flux[]; productionMW: number } {
  const h = bornerHorloge(horloge);
  const fois = (f: Flux): Flux => ({ objet: f.objet, par_min: f.par_min * h });
  const entrees = [fois(carburant)];
  if (carburant.complement) entrees.push(fois(carburant.complement));
  return {
    entrees,
    sorties: carburant.dechet ? [fois(carburant.dechet)] : [],
    productionMW: productionMW * h,
  };
}

// Débits des machines et des extracteurs : fonctions pures, sans React ni accès aux données.

export const HORLOGE_MIN = 0.01;
export const HORLOGE_MAX = 2.5;

export type Flux = { objet: string; par_min: number };

/** Ramène une horloge (fraction, 1 = 100 %) entre 1 % et 250 %. */
export function bornerHorloge(horloge: number): number {
  if (!Number.isFinite(horloge)) return 1;
  return Math.min(HORLOGE_MAX, Math.max(HORLOGE_MIN, horloge));
}

/** Ce qu'une machine consomme et produit par minute : débit de la recette × horloge. */
export function debitsMachine(
  recette: { entrees: Flux[]; sorties: Flux[] },
  horloge: number,
): { entrees: Flux[]; sorties: Flux[] } {
  const h = bornerHorloge(horloge);
  const fois = (f: Flux): Flux => ({ objet: f.objet, par_min: f.par_min * h });
  return { entrees: recette.entrees.map(fois), sorties: recette.sorties.map(fois) };
}

/** Débit d'un extracteur par minute : débit normal × pureté × horloge. */
export function debitExtracteur(debitNormal: number, multiplicateurPurete: number, horloge: number): number {
  return debitNormal * multiplicateurPurete * bornerHorloge(horloge);
}

/**
 * Horloge nécessaire pour obtenir un débit voulu, connaissant le débit à 100 %.
 * Bornée entre 1 % et 250 % : si le débit voulu est hors d'atteinte, on obtient le plus proche.
 */
export function horlogePourDebit(debitVoulu: number, debitA100: number): number {
  if (!(debitA100 > 0) || !Number.isFinite(debitVoulu)) return 1;
  return bornerHorloge(debitVoulu / debitA100);
}

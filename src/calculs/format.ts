// Affichage des nombres au format français (virgule décimale, espace pour les milliers).

/** Nombre au format français, avec au plus `decimales` chiffres après la virgule. */
export function formaterNombre(n: number, decimales = 2): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: decimales });
}

/** Débit par minute avec son unité : objets/min pour les solides, m³/min pour les fluides. */
export function formaterDebit(parMin: number, fluide: boolean): string {
  return `${formaterNombre(parMin)} ${fluide ? 'm³/min' : '/min'}`;
}

/** Puissance électrique en MW : « 13,4 MW ». */
export function formaterMW(mw: number): string {
  return `${formaterNombre(mw, 1)} MW`;
}

/** Horloge (fraction) en pourcentage : 0,5 → « 50 % ». */
export function formaterHorloge(horloge: number): string {
  return `${formaterNombre(horloge * 100, 4)} %`;
}

/** Lit un nombre tapé à la française ou à l'anglaise (« 33,5 » ou « 33.5 »). */
export function lireNombre(texte: string): number | null {
  const propre = texte.replace(/[\s  %]/g, '').replace(',', '.');
  if (propre === '') return null;
  const n = Number(propre);
  return Number.isFinite(n) ? n : null;
}

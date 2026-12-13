import { FAMILLES, listerElements, type Element, type Famille } from '../data/donnees';

export type GroupeElements = { familles: Famille[]; libelle: string; elements: Element[] };

/** Minuscules sans accents, pour chercher « fonderie » comme « Fonderie avancée ». */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Éléments dont le nom contient la recherche, rangés par famille puis par nom. */
export function grouperElements(recherche: string): GroupeElements[] {
  const mots = normaliser(recherche.trim()).split(/\s+/).filter(Boolean);
  const elements = listerElements().filter((e) => {
    const nom = normaliser(e.nom);
    return mots.every((m) => nom.includes(m));
  });
  return FAMILLES.map((f) => ({
    ...f,
    elements: elements.filter((e) => f.familles.includes(e.famille)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
  })).filter((g) => g.elements.length > 0);
}

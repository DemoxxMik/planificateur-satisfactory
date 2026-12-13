import { nomObjet, trouverRecette } from '../../data/donnees';
import type { NoeudUsine } from '../../etat/types';

/** Ce qui distingue deux éléments du même modèle : recette, ressource extraite, carburant, ou objet d'une entrée / sortie d'usine. */
export function detailNoeud(n: NoeudUsine): string | null {
  if (n.data.recetteId) return trouverRecette(n.data.recetteId)?.nom ?? null;
  if (n.data.ressource) return nomObjet(n.data.ressource);
  if (n.data.carburant) return nomObjet(n.data.carburant);
  if (n.data.objet) return nomObjet(n.data.objet);
  return null;
}

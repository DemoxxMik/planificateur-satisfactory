import { useMemo } from 'react';
import { resumeUsine, type UsineCarte } from '../../calculs/carte';
import { relireUsine } from '../../fichiers/stockage';
import { useBibliotheque } from '../../etat/bibliotheque';
import { useCarte } from '../../etat/carte';
import { useUsine } from '../../etat/usine';

/**
 * Toutes les usines de la carte : celles du joueur (l'usine ouverte telle qu'elle est dans l'éditeur,
 * les autres telles qu'enregistrées), puis celles des autres joueurs.
 */
export function useUsinesCarte(): UsineCarte[] {
  const enregistrees = useBibliotheque((s) => s.usines);
  const idOuverte = useUsine((s) => s.id);
  const nomOuverte = useUsine((s) => s.nom);
  const noeudsOuverte = useUsine((s) => s.noeuds);
  const liensOuverte = useUsine((s) => s.liens);
  const planOuverte = useUsine((s) => s.plan);
  const externes = useCarte((s) => s.externes);

  return useMemo(() => {
    const miennes = enregistrees.flatMap((u) => {
      if (u.id === idOuverte) {
        return [resumeUsine(u.id, nomOuverte, noeudsOuverte, undefined, { liens: liensOuverte, plan: planOuverte })];
      }
      const contenu = relireUsine(u);
      return contenu ? [resumeUsine(u.id, contenu.nom, contenu.noeuds, undefined, contenu)] : [];
    });
    const autres = externes.flatMap((u) => {
      const contenu = relireUsine(u);
      return contenu ? [resumeUsine(u.id, contenu.nom, contenu.noeuds, u.joueur, contenu)] : [];
    });
    return [...miennes, ...autres];
  }, [enregistrees, idOuverte, nomOuverte, noeudsOuverte, liensOuverte, planOuverte, externes]);
}

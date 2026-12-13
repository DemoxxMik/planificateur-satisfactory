// Au lancement : relit les usines enregistrées (dossier de l'application de bureau ou navigateur),
// ouvre la dernière, puis enregistre automatiquement après chaque modification.
import { apiBureau } from './bureau';
import { exporterUsine } from './format';
import { lireCarte, lireSauvegarde, relireUsine, type UsineEnregistree } from './stockage';
import { useCarte } from '../etat/carte';
import { NOM_PAR_DEFAUT, useBibliotheque } from '../etat/bibliotheque';
import { nouvelId, usineVide, useUsine } from '../etat/usine';

/** Délai entre la dernière modification et l'enregistrement (évite d'écrire à chaque pixel d'un déplacement). */
const DELAI_ENREGISTREMENT_MS = 400;

/**
 * Premier lancement de l'application de bureau. Ses usines ne peuvent pas être reprises
 * automatiquement du navigateur : l'application a son propre stockage, séparé de celui
 * de Chrome, Edge ou Firefox. On explique comment les faire passer par des fichiers.
 */
function messagePremierLancement(dossier: string): string {
  return (
    `Bienvenue ! Vos usines seront enregistrées automatiquement dans « ${dossier} ».\n` +
    "Pour reprendre celles faites dans le navigateur : ouvrez l'outil dans le navigateur (npm run dev), " +
    'cliquez sur Exporter pour chaque usine, puis ici sur Importer pour chaque fichier. ' +
    'Les places et liaisons de la carte des usines sont à refaire.'
  );
}

export function demarrer(): void {
  const sauvegarde = lireSauvegarde();
  const usines: UsineEnregistree[] = (sauvegarde?.usines ?? []).filter(
    (u) => typeof u?.id === 'string' && typeof u?.fichier?.nom === 'string',
  );
  const abimees = usines.filter((u) => !relireUsine(u)).length;
  useCarte.getState().charger(lireCarte(sauvegarde));

  const active = [usines.find((u) => u.id === sauvegarde?.active), ...usines].find((u) => u && relireUsine(u));
  if (active) {
    useUsine.getState().charger(active.id, relireUsine(active)!);
  } else {
    const contenu = usineVide(NOM_PAR_DEFAUT);
    const id = nouvelId();
    useUsine.getState().charger(id, contenu);
    usines.push({ id, fichier: exporterUsine(contenu) });
  }
  const bureau = apiBureau();
  useBibliotheque.setState({
    usines,
    message:
      abimees > 0
        ? `${abimees} usine(s) enregistrée(s) n'ont pas pu être relues.`
        : bureau && !sauvegarde
          ? messagePremierLancement(bureau.dossier)
          : null,
  });
  useBibliotheque.getState().synchroniser();

  let minuterie: ReturnType<typeof setTimeout> | undefined;
  const enregistrerBientot = () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => useBibliotheque.getState().synchroniser(), DELAI_ENREGISTREMENT_MS);
  };
  useUsine.subscribe(enregistrerBientot);
  useCarte.subscribe(enregistrerBientot);
  // Fermeture de l'onglet juste après une modification : on enregistre sans attendre.
  window.addEventListener('beforeunload', () => {
    clearTimeout(minuterie);
    useBibliotheque.getState().synchroniser();
  });
}

// Store de la bibliothèque : liste des usines, usine ouverte, import et export.
// L'usine ouverte se modifie dans le store `useUsine` ; elle est recopiée ici
// (fonction `synchroniser`) avant chaque sauvegarde et avant d'en ouvrir une autre.
import { create } from 'zustand';
import { exporterUsine, lireFichierUsine, nomDeFichier, type FichierUsine } from '../fichiers/format';
import { ecrireSauvegarde, nouvelleSauvegarde, relireUsine, type UsineEnregistree } from '../fichiers/stockage';
import { useCarte } from './carte';
import { nouvelId, usineVide, useUsine, type ContenuUsine } from './usine';

export type EtatBibliotheque = {
  usines: UsineEnregistree[];
  /** Message à afficher (import refusé, stockage plein…), ou null. */
  message: string | null;

  /** Recopie l'usine ouverte dans la liste et enregistre tout (dossier de l'application ou navigateur). */
  synchroniser: () => void;
  nouvelleUsine: () => void;
  ouvrir: (id: string) => void;
  /** Supprime une usine (la confirmation est demandée par l'interface). */
  supprimer: (id: string) => void;
  /** Importe le texte d'un fichier .json comme nouvelle usine, et l'ouvre. */
  importer: (texte: string) => void;
  /** Fichier de l'usine ouverte, prêt à télécharger. */
  exporterOuverte: () => { nomFichier: string; contenu: string };
  afficherMessage: (message: string) => void;
  fermerMessage: () => void;
};

export const NOM_PAR_DEFAUT = 'Nouvelle usine';

function contenuOuvert(): ContenuUsine {
  const { nom, noeuds, liens, plan } = useUsine.getState();
  return { nom, noeuds, liens, plan };
}

/** Choisit un nom libre : « Nouvelle usine », « Nouvelle usine 2 »… */
function nomLibre(base: string, usines: UsineEnregistree[]): string {
  const pris = new Set(usines.map((u) => u.fichier.nom));
  if (!pris.has(base)) return base;
  let i = 2;
  while (pris.has(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}

export const useBibliotheque = create<EtatBibliotheque>()((set, get) => {
  /** Enregistre la liste dans le navigateur ; garde le message d'erreur s'il y en a un. */
  function enregistrer(usines: UsineEnregistree[]) {
    const erreur = ecrireSauvegarde(nouvelleSauvegarde(useUsine.getState().id, usines, useCarte.getState().aEnregistrer()));
    set({ usines, ...(erreur ? { message: erreur } : {}) });
  }

  /** Liste à jour, avec l'usine ouverte recopiée. */
  function listeAJour(): UsineEnregistree[] {
    const id = useUsine.getState().id;
    const fichier: FichierUsine = exporterUsine(contenuOuvert());
    return get().usines.map((u) => (u.id === id ? { id, fichier } : u));
  }

  function ouvrirContenu(id: string, contenu: ContenuUsine) {
    useUsine.getState().charger(id, contenu);
  }

  return {
    usines: [],
    message: null,

    synchroniser: () => enregistrer(listeAJour()),

    nouvelleUsine: () => {
      const usines = listeAJour();
      const contenu = usineVide(nomLibre(NOM_PAR_DEFAUT, usines));
      const id = nouvelId();
      ouvrirContenu(id, contenu);
      enregistrer([...usines, { id, fichier: exporterUsine(contenu) }]);
    },

    ouvrir: (id) => {
      if (id === useUsine.getState().id) return;
      const usines = listeAJour();
      const cible = usines.find((u) => u.id === id);
      const contenu = cible ? relireUsine(cible) : null;
      if (!contenu) {
        set({ message: 'Cette usine est abîmée et ne peut pas être ouverte.' });
        return;
      }
      ouvrirContenu(id, contenu);
      enregistrer(usines);
    },

    supprimer: (id) => {
      const restantes = listeAJour().filter((u) => u.id !== id);
      useCarte.getState().oublierUsine(id);
      if (id === useUsine.getState().id) {
        // On ouvre une autre usine, ou une nouvelle s'il n'en reste aucune.
        const suivante = restantes.map((u) => ({ u, contenu: relireUsine(u) })).find((x) => x.contenu);
        if (suivante?.contenu) {
          ouvrirContenu(suivante.u.id, suivante.contenu);
        } else {
          const contenu = usineVide(NOM_PAR_DEFAUT);
          const nouvelle = { id: nouvelId(), fichier: exporterUsine(contenu) };
          ouvrirContenu(nouvelle.id, contenu);
          restantes.push(nouvelle);
        }
      }
      enregistrer(restantes);
    },

    importer: (texte) => {
      const r = lireFichierUsine(texte);
      if (!r.ok) {
        set({ message: `Import impossible.\n${r.erreur}` });
        return;
      }
      const usines = listeAJour();
      const contenu = { ...r.usine, nom: nomLibre(r.usine.nom || NOM_PAR_DEFAUT, usines) };
      const id = nouvelId();
      ouvrirContenu(id, contenu);
      enregistrer([...usines, { id, fichier: exporterUsine(contenu) }]);
      set({ message: null });
    },

    exporterOuverte: () => {
      const contenu = contenuOuvert();
      return { nomFichier: nomDeFichier(contenu.nom), contenu: JSON.stringify(exporterUsine(contenu), null, 2) };
    },

    afficherMessage: (message) => set({ message }),
    fermerMessage: () => set({ message: null }),
  };
});

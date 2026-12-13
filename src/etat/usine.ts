// Store de l'usine en cours : nom, nœuds et liens du schéma, plan au sol.
// La liste des usines et leur sauvegarde sont dans bibliotheque.ts.
import { create } from 'zustand';
import type { Connection, EdgeChangeset, NodeChangeset, XYPosition } from '@xyflow/react';
import { trouverElement, ressourcesDeGisement } from '../data/donnees';
import { orienterConnexion, typeDeConnexion } from './connexion';
import { creerLien } from './liens';
import {
  ajouterAuxMateriaux,
  ajouterEtage,
  modifierAjout,
  modifierEtage,
  nettoyerPlan,
  placer,
  planVide,
  remettreCommeSchema,
  retirerAjout,
  supprimerEtage,
} from './plan';
import { copier, preparerCollage, type Copie } from './presse-papiers';
import type { DonneesNoeud, Etage, LienUsine, NoeudUsine, Placement, PlanUsine, TypeBranchement } from './types';

/** Contenu d'une usine, tel que l'éditeur le manipule. */
export type ContenuUsine = { nom: string; noeuds: NoeudUsine[]; liens: LienUsine[]; plan: PlanUsine };

/** Usine sans rien dedans. */
export function usineVide(nom: string): ContenuUsine {
  return { nom, noeuds: [], liens: [], plan: planVide() };
}

export type EtatUsine = {
  /** Identifiant de l'usine ouverte (dans la bibliothèque). */
  id: string;
  nom: string;
  noeuds: NoeudUsine[];
  liens: LienUsine[];
  plan: PlanUsine;
  renommer: (nom: string) => void;
  /** Ouvre une autre usine dans l'éditeur. */
  charger: (id: string, contenu: ContenuUsine) => void;
  ajouterNoeud: (elementId: string, position: XYPosition) => void;
  modifierNoeud: (id: string, modifs: Partial<DonneesNoeud>) => void;
  appliquerChangementsNoeuds: (changements: NodeChangeset<NoeudUsine>) => void;
  appliquerChangementsLiens: (changements: EdgeChangeset<LienUsine>) => void;
  /** Ajoute un lien si la connexion est permise (voir orienterConnexion). */
  relier: (connexion: Connection) => void;
  /** Déplace un bout de lien vers un autre branchement. Renvoie false si c'est interdit. */
  reconnecter: (ancien: LienUsine, connexion: Connection) => boolean;
  supprimerLien: (id: string) => void;
  /** Change le niveau d'un lien (Mk.1…) ; les nouveaux liens de ce type prendront ce niveau. */
  changerNiveauLien: (id: string, niveau: number) => void;
  /** Longueur au sol d'un lien saisie à la main, en mètres ; undefined = longueur calculée sur le plan. */
  changerLongueurLien: (id: string, longueur_m: number | undefined) => void;
  /** Niveau donné aux nouveaux liens : le dernier choisi pour chaque type. */
  niveauxParDefaut: Record<TypeBranchement, number>;
  /** Retire le lien branché sur ce branchement, s'il y en a un. */
  debrancher: (noeudId: string, branchement: string) => void;

  /** Dernière copie (Ctrl+C), et nombre de collages depuis, pour décaler chaque collage. */
  copie: Copie | null;
  nbCollages: number;
  copierSelection: () => void;
  coller: () => void;

  /** Plan au sol : fixe la place d'un élément déplacé à la main (un seul placement par nœud). */
  placer: (placement: Placement) => void;
  /** L'élément reprend sa place tirée du schéma. */
  remettreCommeSchema: (noeudId: string) => void;
  /** Tous les éléments reprennent leur place tirée du schéma (les étages restent). */
  toutRemettreCommeSchema: () => void;
  /** Ajoute un étage au-dessus des autres et renvoie son identifiant. */
  ajouterEtage: () => string;
  modifierEtage: (id: string, modifs: Partial<Omit<Etage, 'id'>>) => void;
  supprimerEtage: (id: string) => void;
  /** Matériaux : ajoute un élément de construction à la main (pylône, poteau…), avec une quantité. */
  ajouterAuxMateriaux: (coutId: string, quantite: number) => void;
  modifierAjout: (id: string, quantite: number) => void;
  retirerAjout: (id: string) => void;
};

/** Décalage entre l'original et chaque collage successif. */
const DECALAGE_COLLAGE = 40;

export function nouvelId(): string {
  return crypto.randomUUID();
}

function donneesInitiales(elementId: string): DonneesNoeud {
  const element = trouverElement(elementId);
  if (element?.famille === 'entree_usine' || element?.famille === 'sortie_usine') {
    return { elementId, typeLien: 'convoyeur', debit: 0 };
  }
  if (!element?.avecGisement) return { elementId };
  const premiere = ressourcesDeGisement(element.extraitFluide ?? false)[0];
  return { elementId, purete: 'normal', ressource: premiere?.id };
}

export const useUsine = create<EtatUsine>()((set, get) => ({
  id: '',
  nom: 'Nouvelle usine',
  noeuds: [],
  liens: [],
  plan: planVide(),

  renommer: (nom) => set({ nom }),

  charger: (id, contenu) =>
    set({ id, nom: contenu.nom, noeuds: contenu.noeuds, liens: contenu.liens, plan: contenu.plan, nbCollages: 0 }),

  ajouterNoeud: (elementId, position) => {
    const element = trouverElement(elementId);
    if (!element) return;
    const noeud: NoeudUsine = {
      id: nouvelId(),
      type: element.famille,
      position,
      data: donneesInitiales(elementId),
    };
    set({ noeuds: [...get().noeuds, noeud] });
  },

  modifierNoeud: (id, modifs) =>
    set({ noeuds: get().noeuds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...modifs } } : n)) }),

  appliquerChangementsNoeuds: (changements) => {
    const noeuds = changements.applyTo(get().noeuds);
    // Un nœud supprimé du schéma quitte aussi le plan au sol.
    set({ noeuds, plan: nettoyerPlan(get().plan, noeuds) });
  },

  appliquerChangementsLiens: (changements) => set({ liens: changements.applyTo(get().liens) }),

  relier: (connexion) => {
    const c = orienterConnexion(connexion, get().liens);
    if (!c) return;
    set({ liens: [...get().liens, creerLien(c, nouvelId(), get().niveauxParDefaut[typeDeConnexion(c)])] });
  },

  reconnecter: (ancien, connexion) => {
    // Le lien déplacé ne compte pas comme occupant ses anciens branchements.
    const autres = get().liens.filter((l) => l.id !== ancien.id);
    const c = orienterConnexion(connexion, autres);
    if (!c) return false;
    // Le lien garde son niveau s'il reste du même type.
    const type = typeDeConnexion(c);
    const niveau = (type === ancien.data?.type ? ancien.data.niveau : undefined) ?? get().niveauxParDefaut[type];
    set({ liens: [...autres, creerLien(c, ancien.id, niveau)] });
    return true;
  },

  supprimerLien: (id) => set({ liens: get().liens.filter((l) => l.id !== id) }),

  niveauxParDefaut: { convoyeur: 1, tuyau: 1 },

  changerNiveauLien: (id, niveau) => {
    const lien = get().liens.find((l) => l.id === id);
    if (!lien?.data) return;
    const type = lien.data.type;
    set({
      liens: get().liens.map((l) => (l.id === id && l.data ? { ...l, data: { ...l.data, niveau } } : l)),
      niveauxParDefaut: { ...get().niveauxParDefaut, [type]: niveau },
    });
  },

  changerLongueurLien: (id, longueur_m) =>
    set({
      liens: get().liens.map((l) => {
        if (l.id !== id || !l.data) return l;
        const { longueur_m: _ancienne, ...reste } = l.data;
        return { ...l, data: longueur_m === undefined ? reste : { ...reste, longueur_m } };
      }),
    }),

  debrancher: (noeudId, branchement) =>
    set({
      liens: get().liens.filter(
        (l) =>
          !(l.source === noeudId && l.sourceHandle === branchement) &&
          !(l.target === noeudId && l.targetHandle === branchement),
      ),
    }),

  copie: null,
  nbCollages: 0,

  copierSelection: () => {
    const ids = get().noeuds.filter((n) => n.selected).map((n) => n.id);
    if (ids.length === 0) return;
    set({ copie: copier(ids, get().noeuds, get().liens), nbCollages: 0 });
  },

  coller: () => {
    const { copie, nbCollages } = get();
    if (!copie) return;
    const collage = preparerCollage(copie, DECALAGE_COLLAGE * (nbCollages + 1), nouvelId);
    set({
      // Seuls les nœuds collés restent sélectionnés.
      noeuds: [...get().noeuds.map((n) => (n.selected ? { ...n, selected: false } : n)), ...collage.noeuds],
      liens: [...get().liens.map((l) => (l.selected ? { ...l, selected: false } : l)), ...collage.liens],
      nbCollages: nbCollages + 1,
    });
  },

  placer: (placement) => set({ plan: placer(get().plan, placement) }),
  remettreCommeSchema: (noeudId) => set({ plan: remettreCommeSchema(get().plan, noeudId) }),
  toutRemettreCommeSchema: () => set({ plan: { ...get().plan, placements: [] } }),
  ajouterEtage: () => {
    const id = nouvelId();
    set({ plan: ajouterEtage(get().plan, id) });
    return id;
  },
  modifierEtage: (id, modifs) => set({ plan: modifierEtage(get().plan, id, modifs) }),
  supprimerEtage: (id) => set({ plan: supprimerEtage(get().plan, id) }),
  ajouterAuxMateriaux: (coutId, quantite) =>
    set({ plan: ajouterAuxMateriaux(get().plan, { id: nouvelId(), coutId, quantite }) }),
  modifierAjout: (id, quantite) => set({ plan: modifierAjout(get().plan, id, quantite) }),
  retirerAjout: (id) => set({ plan: retirerAjout(get().plan, id) }),
}));

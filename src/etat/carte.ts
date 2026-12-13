// Store de la carte des usines : place des usines, liaisons entre usines, usines des autres joueurs.
// Enregistré avec la bibliothèque (voir bibliotheque.ts et fichiers/demarrage.ts).
import { create } from 'zustand';
import type { Edge, EdgeChangeset, Node, NodeChangeset } from '@xyflow/react';
import type { Liaison } from '../calculs/carte';
import { exporterUsine, lireFichierUsine } from '../fichiers/format';
import { CARTE_VIDE, type CarteEnregistree, type UsineExterne } from '../fichiers/stockage';
import { nouvelId } from './usine';

/** Une usine sur la carte ; son contenu est lu ailleurs (bibliothèque ou usines externes). */
export type NoeudCarte = Node<Record<string, never>, 'usine'>;
/** Une liaison sur la carte : branchements « s:<id du nœud de sortie> » vers « e:<id du nœud d'entrée> ». */
export type LienCarte = Edge;

export const brancheSortie = (noeudId: string) => `s:${noeudId}`;
export const brancheEntree = (noeudId: string) => `e:${noeudId}`;
const lireBranche = (h: string | null | undefined, prefixe: 's:' | 'e:') =>
  h?.startsWith(prefixe) ? h.slice(prefixe.length) : null;

export function versLiaison(l: { id?: string; source: string; sourceHandle?: string | null; target: string; targetHandle?: string | null }): Liaison | null {
  const sortie = lireBranche(l.sourceHandle, 's:');
  const entree = lireBranche(l.targetHandle, 'e:');
  if (!sortie || !entree) return null;
  return { id: l.id ?? '', source: l.source, sortie, cible: l.target, entree };
}

function versLien(l: Liaison): LienCarte {
  return { id: l.id, source: l.source, sourceHandle: brancheSortie(l.sortie), target: l.cible, targetHandle: brancheEntree(l.entree) };
}

/** Place d'une nouvelle usine sur la carte : en grille, trois par ligne. */
function placeParDefaut(rang: number) {
  return { x: (rang % 3) * 420, y: Math.floor(rang / 3) * 340 };
}

export type EtatCarte = {
  noeuds: NoeudCarte[];
  liens: LienCarte[];
  externes: UsineExterne[];
  /** Places relues de la sauvegarde, pour les usines pas encore posées. */
  positionsConnues: CarteEnregistree['positions'];
  message: string | null;

  charger: (carte: CarteEnregistree) => void;
  /** Ce qui est enregistré dans le navigateur. */
  aEnregistrer: () => CarteEnregistree;
  /** Met sur la carte exactement ces usines (ajoute les nouvelles, retire les disparues et leurs liaisons). */
  accorder: (ids: string[]) => void;
  appliquerChangementsNoeuds: (c: NodeChangeset<NoeudCarte>) => void;
  appliquerChangementsLiens: (c: EdgeChangeset<LienCarte>) => void;
  relier: (liaison: Omit<Liaison, 'id'>) => void;
  supprimerLiaison: (id: string) => void;
  /** Importe l'usine d'un autre joueur ; la même usine du même joueur est remplacée (ses liaisons restent). */
  importerExterne: (joueur: string, texte: string) => void;
  retirerExterne: (id: string) => void;
  /** Oublie une usine supprimée de la bibliothèque. */
  oublierUsine: (id: string) => void;
  afficherMessage: (message: string | null) => void;
};

export const useCarte = create<EtatCarte>()((set, get) => ({
  noeuds: [],
  liens: [],
  externes: [],
  positionsConnues: {},
  message: null,

  charger: (carte) =>
    set({ noeuds: [], liens: carte.liaisons.map(versLien), externes: carte.externes, positionsConnues: carte.positions }),

  aEnregistrer: () => {
    const { noeuds, liens, externes, positionsConnues } = get();
    const positions = { ...positionsConnues };
    for (const n of noeuds) positions[n.id] = { x: Math.round(n.position.x), y: Math.round(n.position.y) };
    const liaisons = liens.map(versLiaison).filter((l): l is Liaison => l !== null);
    return { ...CARTE_VIDE, positions, liaisons, externes };
  },

  accorder: (ids) => {
    const { noeuds, liens, positionsConnues } = get();
    const voulus = new Set(ids);
    const presents = new Set(noeuds.map((n) => n.id));
    if (ids.length === noeuds.length && ids.every((id) => presents.has(id))) return;
    const gardes = noeuds.filter((n) => voulus.has(n.id));
    const nouveaux: NoeudCarte[] = ids
      .filter((id) => !presents.has(id))
      .map((id, i) => ({
        id,
        type: 'usine',
        position: positionsConnues[id] ?? placeParDefaut(gardes.length + i),
        data: {},
        deletable: false,
      }));
    set({
      noeuds: [...gardes, ...nouveaux],
      liens: liens.filter((l) => voulus.has(l.source) && voulus.has(l.target)),
    });
  },

  appliquerChangementsNoeuds: (c) => set({ noeuds: c.applyTo(get().noeuds) }),
  appliquerChangementsLiens: (c) => set({ liens: c.applyTo(get().liens) }),

  relier: (liaison) => set({ liens: [...get().liens, versLien({ ...liaison, id: nouvelId() })] }),

  supprimerLiaison: (id) => set({ liens: get().liens.filter((l) => l.id !== id) }),

  importerExterne: (joueur, texte) => {
    const r = lireFichierUsine(texte);
    if (!r.ok) {
      set({ message: `Import impossible.\n${r.erreur}` });
      return;
    }
    const fichier = exporterUsine(r.usine);
    const externes = get().externes;
    const meme = externes.find((u) => u.joueur === joueur && u.fichier.nom === fichier.nom);
    set({
      externes: meme
        ? externes.map((u) => (u === meme ? { ...u, fichier } : u))
        : [...externes, { id: nouvelId(), joueur, fichier }],
      message: meme ? `« ${fichier.nom} » de ${joueur} a été mise à jour.` : null,
    });
  },

  retirerExterne: (id) => {
    set({ externes: get().externes.filter((u) => u.id !== id) });
    get().oublierUsine(id);
  },

  oublierUsine: (id) => {
    const positionsConnues = { ...get().positionsConnues };
    delete positionsConnues[id];
    set({
      noeuds: get().noeuds.filter((n) => n.id !== id),
      liens: get().liens.filter((l) => l.source !== id && l.target !== id),
      positionsConnues,
    });
  },

  afficherMessage: (message) => set({ message }),
}));

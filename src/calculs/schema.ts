// Traduit le schéma de l'éditeur (nœuds et liens) en réseau pour calculerDebits.
import {
  estFluide,
  multiplicateurPurete,
  niveauLien,
  trouverElement,
  trouverRecette,
} from '../data/donnees';
import type { LienUsine, NoeudUsine } from '../etat/types';
import { objetsParBranchement } from './branchements';
import { debitExtracteur, debitsMachine, type Flux } from './debits';
import { fonctionnementNoeud } from './fonctionnement';
import { diagnostiquer, type Diagnostic } from './diagnostic';
import { calculerDebits, type Composition, type LienReseau, type NoeudReseau, type ResultatDebits } from './reseau';

/** Niveau d'un lien sans niveau choisi : Mk.1. */
export const NIVEAU_PAR_DEFAUT = 1;

/** Machine pour le moteur : besoins par objet, produits par branchement de sortie. */
function versMachine(id: string, debits: { entrees: Flux[]; sorties: Flux[] }): NoeudReseau {
  const besoins: Composition = {};
  for (const e of debits.entrees) besoins[e.objet] = (besoins[e.objet] ?? 0) + e.par_min;
  const produits = Object.entries(objetsParBranchement({ entrees: [], sorties: debits.sorties }, estFluide)).map(
    ([branchement, f]) => ({ branchement, objet: f.objet, debit: f.par_min }),
  );
  return { id, genre: 'machine', besoins, produits };
}

function versNoeudReseau(n: NoeudUsine): NoeudReseau {
  const element = trouverElement(n.data.elementId);
  const horloge = n.data.horloge ?? 1;
  if (!element) return { id: n.id, genre: 'inerte' };

  switch (element.famille) {
    case 'extracteur': {
      const objet = element.avecGisement ? n.data.ressource : element.ressourceFixe;
      if (!objet) return { id: n.id, genre: 'inerte' };
      const purete = element.avecGisement ? multiplicateurPurete(n.data.purete ?? 'normal') : 1;
      return { id: n.id, genre: 'extracteur', objet, debit: debitExtracteur(element.debitNormal ?? 0, purete, horloge), filon: true };
    }
    case 'machine': {
      const recette = n.data.recetteId ? trouverRecette(n.data.recetteId) : undefined;
      return versMachine(n.id, recette ? debitsMachine(recette, horloge) : { entrees: [], sorties: [] });
    }
    case 'generateur': {
      // Carburant choisi : le générateur fonctionne comme une machine (carburant, eau, déchets).
      const f = fonctionnementNoeud(n.data);
      if (f.entrees.length > 0) return versMachine(n.id, f);
      // Sans carburant choisi : il prend au plus le débit de chacun de ses carburants (et de leur complément).
      const accepte: Composition = {};
      for (const c of element.carburants ?? []) {
        accepte[c.objet] = Math.max(accepte[c.objet] ?? 0, c.par_min);
        if (c.complement) accepte[c.complement.objet] = Math.max(accepte[c.complement.objet] ?? 0, c.complement.par_min);
      }
      return { id: n.id, genre: 'consommateur', accepte };
    }
    case 'entree_usine': {
      // Ce que l'usine reçoit entre comme d'un extracteur.
      if (!n.data.objet) return { id: n.id, genre: 'inerte' };
      return { id: n.id, genre: 'extracteur', objet: n.data.objet, debit: Math.max(0, n.data.debit ?? 0) };
    }
    case 'sortie_usine': {
      // Ce que l'usine envoie : au plus le débit prévu, de cet objet seulement.
      const accepte: Composition = n.data.objet ? { [n.data.objet]: Math.max(0, n.data.debit ?? 0) } : {};
      return { id: n.id, genre: 'consommateur', accepte, attendu: true };
    }
    case 'repartiteur':
    case 'groupeur':
    case 'jonction':
      return { id: n.id, genre: 'passage' };
    case 'conteneur':
    case 'reservoir':
      return { id: n.id, genre: 'stockage' };
  }
}

function versLienReseau(l: LienUsine): LienReseau {
  const type = l.data?.type ?? 'convoyeur';
  return {
    id: l.id,
    source: l.source,
    sourceBranchement: l.sourceHandle ?? '',
    target: l.target,
    targetBranchement: l.targetHandle ?? '',
    capacite: niveauLien(type, l.data?.niveau ?? NIVEAU_PAR_DEFAUT).capacite,
  };
}

/** Débits de tous les liens du schéma. */
export function debitsDuSchema(noeuds: NoeudUsine[], liens: LienUsine[]): ResultatDebits {
  return calculerDebits(noeuds.map(versNoeudReseau), liens.map(versLienReseau));
}

/** Ce que les foreuses et pompes peuvent extraire, et ce que l'usine en utilise vraiment, par ressource. */
export type UtilisationGisement = { objet: string; possible: number; utilise: number };

/** Utilisation des gisements en régime établi : une foreuse ne sort que ce que l'aval consomme. */
export function utilisationGisements(noeuds: NoeudUsine[], liens: LienUsine[], debits: ResultatDebits): UtilisationGisement[] {
  const parObjet = new Map<string, UtilisationGisement>();
  for (const r of noeuds.map(versNoeudReseau)) {
    if (r.genre !== 'extracteur' || !r.filon) continue;
    const utilise = liens
      .filter((l) => l.source === r.id)
      .reduce((a, l) => a + Object.values(debits.liens[l.id]?.debit ?? {}).reduce((x, y) => x + y, 0), 0);
    const u = parObjet.get(r.objet) ?? { objet: r.objet, possible: 0, utilise: 0 };
    u.possible += r.debit;
    u.utilise += Math.min(utilise, r.debit);
    parObjet.set(r.objet, u);
  }
  return [...parObjet.values()].sort((a, b) => a.objet.localeCompare(b.objet));
}

/** Avertissements des nœuds du schéma (machines arrêtées ou ralenties, et pourquoi), d'après les débits calculés. */
export function diagnosticsDuSchema(noeuds: NoeudUsine[], liens: LienUsine[], debits: ResultatDebits): Map<string, Diagnostic> {
  return diagnostiquer(noeuds.map(versNoeudReseau), liens.map(versLienReseau), debits);
}

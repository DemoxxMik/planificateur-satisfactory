// Ce que fait chaque nœud du schéma à ses réglages : objets consommés et produits, électricité.
// Valeurs théoriques à l'horloge choisie, sans tenir compte des manques ni des sorties bloquées.
import {
  carburantDeGenerateur,
  multiplicateurPurete,
  trouverElement,
  trouverRecette,
} from '../data/donnees';
import type { DonneesNoeud } from '../etat/types';
import { debitExtracteur, debitsMachine, type Flux } from './debits';
import { AUCUNE_ELECTRICITE, electriciteConsommee, fonctionnementGenerateur, type Electricite } from './electricite';

export type Fonctionnement = {
  entrees: Flux[];
  sorties: Flux[];
  /** Objets sortis d'un gisement ou d'une pompe (extracteurs seulement). */
  extrait: Flux[];
  /** Entrée d'usine : objets reçus d'une autre usine. */
  recu: Flux[];
  /** Sortie d'usine : objets envoyés à une autre usine. */
  envoye: Flux[];
  /** Électricité consommée, en MW. */
  electricite: Electricite;
  /** Électricité produite (générateurs), en MW. */
  productionMW: number;
};

const RIEN: Fonctionnement = {
  entrees: [],
  sorties: [],
  extrait: [],
  recu: [],
  envoye: [],
  electricite: AUCUNE_ELECTRICITE,
  productionMW: 0,
};

/** Fonctionnement d'un nœud ; un nœud sans réglage complet (pas de recette, de gisement ou de carburant) ne fait rien. */
export function fonctionnementNoeud(data: DonneesNoeud): Fonctionnement {
  const element = trouverElement(data.elementId);
  if (!element) return RIEN;
  const horloge = data.horloge ?? 1;
  const electricite = { electricite_MW: element.electricite_MW ?? 0, exposant_horloge: element.exposant_horloge ?? 1 };

  switch (element.famille) {
    case 'machine': {
      const recette = data.recetteId ? trouverRecette(data.recetteId) : undefined;
      if (!recette) return RIEN;
      const { entrees, sorties } = debitsMachine(recette, horloge);
      return {
        ...RIEN,
        entrees,
        sorties,
        electricite: electriciteConsommee(electricite, horloge, recette.electricite_variable_MW),
      };
    }
    case 'extracteur': {
      const objet = element.avecGisement ? data.ressource : element.ressourceFixe;
      if (!objet) return RIEN;
      const purete = element.avecGisement ? multiplicateurPurete(data.purete ?? 'normal') : 1;
      const extrait = [{ objet, par_min: debitExtracteur(element.debitNormal ?? 0, purete, horloge) }];
      return { ...RIEN, sorties: extrait, extrait, electricite: electriciteConsommee(electricite, horloge) };
    }
    case 'generateur': {
      const carburant = carburantDeGenerateur(data.elementId, data.carburant);
      if (!carburant) return RIEN;
      return { ...RIEN, ...fonctionnementGenerateur(carburant, element.production_MW ?? 0, horloge) };
    }
    case 'entree_usine':
    case 'sortie_usine': {
      if (!data.objet) return RIEN;
      const flux = [{ objet: data.objet, par_min: Math.max(0, data.debit ?? 0) }];
      return element.famille === 'entree_usine' ? { ...RIEN, recu: flux } : { ...RIEN, envoye: flux };
    }
    default:
      return RIEN;
  }
}

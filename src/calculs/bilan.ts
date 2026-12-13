// Bilan d'une usine : totaux d'électricité et d'objets. Fonction pure, sans React.
import type { Flux } from './debits';
import type { Fonctionnement } from './fonctionnement';

/**
 * Bilan d'un objet par minute. Solde = produit + reçu − consommé − envoyé :
 * négatif, l'usine en manque ; positif, elle en a de trop.
 */
export type LigneObjet = {
  objet: string;
  consomme: number;
  produit: number;
  /** Reçu par les entrées d'usine. */
  recu: number;
  /** Envoyé par les sorties d'usine. */
  envoye: number;
  solde: number;
};

export type BilanUsine = {
  electricite: {
    /** Consommation moyenne (machines à puissance variable : moyenne de la plage). */
    consommee: number;
    consommeeMin: number;
    consommeeMax: number;
    produite: number;
    /** Produite − consommée (moyenne) ; négatif = il manque de l'électricité. */
    solde: number;
  };
  /** Ressources brutes sorties des gisements et des pompes, par objet. */
  extrait: Flux[];
  /** Par objet : consommé, produit (extraction comprise), reçu, envoyé et solde. */
  objets: LigneObjet[];
};

function ajouter(total: Map<string, number>, flux: Flux[]) {
  for (const f of flux) total.set(f.objet, (total.get(f.objet) ?? 0) + f.par_min);
}

/** Additionne le fonctionnement de tous les nœuds de l'usine. Objets triés par identifiant. */
export function bilanUsine(fonctionnements: Fonctionnement[]): BilanUsine {
  const electricite = { consommee: 0, consommeeMin: 0, consommeeMax: 0, produite: 0, solde: 0 };
  const consomme = new Map<string, number>();
  const produit = new Map<string, number>();
  const extrait = new Map<string, number>();
  const recu = new Map<string, number>();
  const envoye = new Map<string, number>();

  for (const f of fonctionnements) {
    electricite.consommee += f.electricite.moyenne;
    electricite.consommeeMin += f.electricite.min;
    electricite.consommeeMax += f.electricite.max;
    electricite.produite += f.productionMW;
    ajouter(consomme, f.entrees);
    ajouter(produit, f.sorties);
    ajouter(extrait, f.extrait);
    ajouter(recu, f.recu);
    ajouter(envoye, f.envoye);
  }
  electricite.solde = electricite.produite - electricite.consommee;

  const ids = [...new Set([...consomme.keys(), ...produit.keys(), ...recu.keys(), ...envoye.keys()])].sort();
  return {
    electricite,
    extrait: [...extrait].sort(([a], [b]) => a.localeCompare(b)).map(([objet, par_min]) => ({ objet, par_min })),
    objets: ids.map((objet) => {
      const c = consomme.get(objet) ?? 0;
      const p = produit.get(objet) ?? 0;
      const r = recu.get(objet) ?? 0;
      const e = envoye.get(objet) ?? 0;
      return { objet, consomme: c, produit: p, recu: r, envoye: e, solde: p + r - c - e };
    }),
  };
}

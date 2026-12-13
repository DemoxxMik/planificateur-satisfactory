// Calcul des débits sur les liens d'une usine : fonction pure, sans React ni accès aux données.
//
// Principe : chaque lien porte trois valeurs, recalculées jusqu'à stabilité :
//  - le débit réel, objet par objet, posé par le nœud amont ;
//  - l'offre : ce que l'amont enverrait si ce lien était sans limite ;
//  - l'acceptation : ce que l'aval prendrait si ce lien était sans limite.
// Chaque nœud lit ses entrées (débits réels) et les acceptations de ses sorties,
// puis fixe les débits de ses sorties et les acceptations de ses entrées.
// On répète sur tous les nœuds (boucles comprises) jusqu'à ce que plus rien ne bouge,
// avec un nombre de tours limité.

/** Débit par objet (objets/min ou m³/min). */
export type Composition = Record<string, number>;

export type NoeudReseau =
  /** Extracteur, entrée d'usine. `filon` : vraie foreuse ou pompe (ce qu'elle n'extrait pas reste sur le gisement). */
  | { id: string; genre: 'extracteur'; objet: string; debit: number; filon?: boolean }
  | {
      id: string;
      genre: 'machine';
      /** Consommation par objet à l'horloge choisie. */
      besoins: Composition;
      /** Production par branchement de sortie, à l'horloge choisie. */
      produits: { branchement: string; objet: string; debit: number }[];
    }
  /** Répartiteur, groupeur, jonction : parts égales en sortie, entrées servies à parts égales. */
  | { id: string; genre: 'passage' }
  /** Conteneur, réservoir : prend tout en entrée, laisse passer en sortie ce qu'il reçoit. */
  | { id: string; genre: 'stockage' }
  /**
   * Générateur sans carburant choisi, sortie d'usine : prend au plus son débit de chaque objet.
   * `attendu` : signaler s'il reçoit moins que `accepte` (sortie d'usine) ; sans effet sur le calcul.
   */
  | { id: string; genre: 'consommateur'; accepte: Composition; attendu?: boolean }
  | { id: string; genre: 'inerte' };

export type LienReseau = {
  id: string;
  source: string;
  sourceBranchement: string;
  target: string;
  targetBranchement: string;
  capacite: number;
};

export type ResultatLien = {
  /** Débit réel par objet. */
  debit: Composition;
  total: number;
  capacite: number;
  /** Ce que l'amont enverrait sans la limite de ce lien. */
  offre: number;
  /** Ce que l'aval prendrait sans la limite de ce lien (Infinity : sans limite). */
  demande: number;
  /** Le lien limite le débit : l'offre et la demande dépassent sa capacité. */
  sature: boolean;
};

export type ResultatDebits = {
  liens: Record<string, ResultatLien>;
  /** Faux si le calcul n'a pas fini de se stabiliser (boucle instable) : résultat approché. */
  stable: boolean;
};

const EPS = 1e-9;
const TOURS_MAX = 500;
const PASSES_MAX = 20;

type Acceptation = { parObjet: Composition; autres: number };
type EtatLien = { lien: LienReseau; debit: Composition; offre: number; acceptation: Acceptation };

const SANS_LIMITE: Acceptation = { parObjet: {}, autres: Infinity };
const RIEN: Acceptation = { parObjet: {}, autres: 0 };

function somme(c: Composition): number {
  return Object.values(c).reduce((a, b) => a + b, 0);
}

function accepte(a: Acceptation, objet: string): number {
  return a.parObjet[objet] ?? a.autres;
}

function acceptationMax(a: Acceptation): number {
  return Math.max(a.autres, ...Object.values(a.parObjet));
}

/**
 * Partage une quantité à parts égales entre des destinataires limités :
 * ce qu'un destinataire ne peut pas prendre va aux autres (comme un répartiteur).
 */
export function partagerEquitablement(quantite: number, limites: number[]): number[] {
  const parts = limites.map(() => 0);
  let reste = quantite;
  let actifs = limites.map((_, i) => i).filter((i) => limites[i] > EPS);
  while (reste > EPS && actifs.length > 0) {
    const part = reste / actifs.length;
    const pleins = actifs.filter((i) => limites[i] - parts[i] <= part + EPS);
    if (pleins.length === 0) {
      for (const i of actifs) parts[i] += part;
      break;
    }
    for (const i of pleins) {
      reste -= limites[i] - parts[i];
      parts[i] = limites[i];
    }
    actifs = actifs.filter((i) => !pleins.includes(i));
  }
  return parts;
}

/** Ramène un débit à ce que le lien accepte et peut porter (réduction proportionnelle). */
function limiterAuLien(voulu: Composition, l: EtatLien): Composition {
  const res: Composition = {};
  for (const [objet, q] of Object.entries(voulu)) {
    const v = Math.min(q, accepte(l.acceptation, objet));
    if (v > EPS) res[objet] = v;
  }
  const total = somme(res);
  if (total > l.lien.capacite) {
    const k = l.lien.capacite / total;
    for (const o of Object.keys(res)) res[o] *= k;
  }
  return res;
}

function additionner(liens: EtatLien[]): Composition {
  const res: Composition = {};
  for (const l of liens) for (const [o, q] of Object.entries(l.debit)) res[o] = (res[o] ?? 0) + q;
  return res;
}

/** Répartit ce qui arrive entre les sorties, à parts égales, objet par objet. */
function repartir(arrivee: Composition, sorties: EtatLien[]): Composition[] {
  const debits: Composition[] = sorties.map(() => ({}));
  const placeRestante = sorties.map((s) => s.lien.capacite);
  for (const [objet, q] of Object.entries(arrivee)) {
    const limites = sorties.map((s, i) => Math.min(placeRestante[i], accepte(s.acceptation, objet)));
    partagerEquitablement(q, limites).forEach((part, i) => {
      if (part > EPS) {
        debits[i][objet] = part;
        placeRestante[i] -= part;
      }
    });
  }
  return debits;
}

/**
 * Offre de chaque sortie : sa part si elle n'avait pas de limite propre.
 * `total` : ce que les entrées voudraient envoyer (et non ce qui arrive vraiment).
 */
function offresDeRepartition(total: number, arrivee: Composition, sorties: EtatLien[]): number[] {
  const objets = Object.keys(arrivee);
  const limites = sorties.map((s) =>
    Math.min(s.lien.capacite, objets.length ? Math.max(...objets.map((o) => accepte(s.acceptation, o))) : 0),
  );
  return sorties.map((_, i) => partagerEquitablement(total, limites.map((v, j) => (j === i ? Infinity : v)))[i]);
}

type Etat = {
  entrees: Map<string, EtatLien[]>;
  sorties: Map<string, EtatLien[]>;
  /** Machine → objet → fraction maximale acceptée, d'après ses autres entrées (passe précédente). */
  limitesCroisees: Map<string, Composition>;
  /** Voir OptionsCalcul. */
  sortiesLibres: boolean;
};

export type OptionsCalcul = {
  /**
   * Les machines tournent comme si leurs sorties n'étaient jamais bloquées, et prennent chaque ingrédient en entier
   * même s'il en manque un autre. Sert aux avertissements : ce qui pourrait arriver à chaque machine.
   */
  sortiesLibres?: boolean;
  /** Ne pas chercher les liens qui brident sans que l'aval le montre (évite de relancer le calcul en boucle). */
  sansRecherche?: boolean;
};

/** Nombre maximal de liens pleins testés un par un (voir calculerDebits). */
const LIENS_TESTES_MAX = 20;

/** Écart entre deux nombres, Infinity compris (deux Infinity : pas d'écart). */
function difference(a: number, b: number): number {
  if (a === b) return 0;
  return Math.abs(Math.min(a, 1e12) - Math.min(b, 1e12));
}

function changer(l: EtatLien, debit: Composition, offre: number): number {
  let ecart = difference(offre, l.offre);
  for (const o of new Set([...Object.keys(debit), ...Object.keys(l.debit)])) {
    ecart += difference(debit[o] ?? 0, l.debit[o] ?? 0);
  }
  l.debit = debit;
  l.offre = offre;
  return ecart;
}

function changerAcceptation(l: EtatLien, a: Acceptation): number {
  const avant = l.acceptation;
  l.acceptation = a;
  const objets = new Set([...Object.keys(avant.parObjet), ...Object.keys(a.parObjet)]);
  let ecart = difference(avant.autres, a.autres);
  for (const o of objets) ecart += difference(accepte(avant, o), accepte(a, o));
  return ecart;
}

/** Applique la règle d'un nœud ; renvoie l'ampleur du changement. */
function traiterNoeud(n: NoeudReseau, etat: Etat): number {
  const ent = etat.entrees.get(n.id) ?? [];
  const sor = etat.sorties.get(n.id) ?? [];
  let ecart = 0;

  switch (n.genre) {
    case 'extracteur': {
      for (const s of sor) ecart += changer(s, limiterAuLien({ [n.objet]: n.debit }, s), n.debit);
      break;
    }

    case 'machine': {
      const arrivee = additionner(ent);
      const objetsBesoin = Object.keys(n.besoins).filter((o) => n.besoins[o] > EPS);
      // Fraction de la recette permise par les entrées.
      const rEntrees = Math.min(1, ...objetsBesoin.map((o) => (arrivee[o] ?? 0) / n.besoins[o]));
      // Fraction permise par chaque sortie (une sortie non branchée arrête la machine, comme en jeu).
      const evacuation = n.produits.map((p) => {
        const s = sor.find((x) => x.lien.sourceBranchement === p.branchement);
        if (!s || p.debit <= EPS) return { p, s, r: s ? Infinity : 0 };
        return { p, s, r: Math.min(s.lien.capacite, accepte(s.acceptation, p.objet)) / p.debit };
      });
      const rSorties = etat.sortiesLibres ? 1 : Math.min(1, ...evacuation.map((e) => e.r));
      const r = Math.min(rEntrees, rSorties);

      for (const s of sor) {
        const e = evacuation.find((x) => x.s === s);
        if (!e) {
          ecart += changer(s, {}, 0);
          continue;
        }
        // Offre : sans tenir compte de ce lien-ci.
        const rAutres = Math.min(1, ...evacuation.filter((x) => x !== e).map((x) => x.r));
        ecart += changer(s, limiterAuLien({ [e.p.objet]: e.p.debit * r }, s), e.p.debit * Math.min(rEntrees, rAutres));
      }

      const croisees = etat.limitesCroisees.get(n.id) ?? {};
      for (const l of ent) {
        const parObjet: Composition = {};
        for (const o of objetsBesoin) {
          const limite = n.besoins[o] * Math.min(rSorties, croisees[o] ?? 1);
          const parLesAutres = ent.filter((k) => k !== l).reduce((a, k) => a + (k.debit[o] ?? 0), 0);
          parObjet[o] = Math.max(0, limite - parLesAutres);
        }
        ecart += changerAcceptation(l, { parObjet, autres: 0 });
      }
      break;
    }

    case 'passage':
    case 'stockage': {
      const arrivee = additionner(ent);
      const debits = repartir(arrivee, sor);
      const voulu = ent.reduce((a, l) => a + Math.min(l.offre, l.lien.capacite), 0);
      const offres = offresDeRepartition(voulu, arrivee, sor);
      sor.forEach((s, i) => (ecart += changer(s, limiterAuLien(debits[i], s), offres[i])));

      if (n.genre === 'stockage') {
        // Pas de simulation du remplissage : un stockage prend tout ce qui arrive.
        for (const l of ent) ecart += changerAcceptation(l, SANS_LIMITE);
        break;
      }

      // Ce que les sorties peuvent prendre au total, partagé à parts égales entre les entrées.
      // Chaque entrée reçoit sa part comme si elle-même n'avait pas de limite : sa propre offre n'entre pas
      // en compte. Sinon une entrée qui n'envoie encore rien (machine pas encore démarrée) n'aurait le droit
      // de rien envoyer, la machine ne démarrerait jamais et tout resterait à 0 selon l'ordre des nœuds.
      const placeSorties = sor.reduce((a, s) => a + Math.min(s.lien.capacite, acceptationMax(s.acceptation)), 0);
      const objetsConnus = new Set(sor.flatMap((s) => Object.keys(s.acceptation.parObjet)));
      ent.forEach((l, i) => {
        const demandes = ent.map((k, j) => (j === i ? Infinity : Math.min(k.offre, k.lien.capacite)));
        const part = partagerEquitablement(placeSorties, demandes)[i];
        const parObjet: Composition = {};
        for (const o of objetsConnus) {
          parObjet[o] = Math.min(part, sor.reduce((a, s) => a + Math.min(s.lien.capacite, accepte(s.acceptation, o)), 0));
        }
        const autres = Math.min(part, sor.reduce((a, s) => a + Math.min(s.lien.capacite, s.acceptation.autres), 0));
        ecart += changerAcceptation(l, { parObjet, autres });
      });
      break;
    }

    case 'consommateur': {
      for (const l of ent) {
        const parObjet: Composition = {};
        for (const [o, q] of Object.entries(n.accepte)) {
          const parLesAutres = ent.filter((k) => k !== l).reduce((a, k) => a + (k.debit[o] ?? 0), 0);
          parObjet[o] = Math.max(0, q - parLesAutres);
        }
        ecart += changerAcceptation(l, { parObjet, autres: 0 });
      }
      for (const s of sor) ecart += changer(s, {}, 0);
      break;
    }

    case 'inerte': {
      for (const l of ent) ecart += changerAcceptation(l, RIEN);
      for (const s of sor) ecart += changer(s, {}, 0);
      break;
    }
  }
  return ecart;
}

/** Fait tourner les règles des nœuds jusqu'à stabilité. Renvoie vrai si stable. */
function stabiliser(noeuds: NoeudReseau[], etat: Etat): boolean {
  for (let tour = 0; tour < TOURS_MAX; tour++) {
    let ecart = 0;
    for (const n of noeuds) ecart += traiterNoeud(n, etat);
    if (ecart < 1e-7) return true;
  }
  return false;
}

/**
 * Pour chaque machine, la part de chaque objet qu'elle peut vraiment consommer
 * d'après ce qui arrive sur ses autres entrées (ex. une assembleuse qui manque de vis
 * ne prend pas toutes ses plaques : le surplus reste disponible pour les autres branches).
 */
function limitesCroisees(noeuds: NoeudReseau[], etat: Etat): Map<string, Composition> {
  const res = new Map<string, Composition>();
  for (const n of noeuds) {
    if (n.genre !== 'machine') continue;
    const arrivee = additionner(etat.entrees.get(n.id) ?? []);
    const objets = Object.keys(n.besoins).filter((o) => n.besoins[o] > EPS);
    const fraction = (o: string) => Math.min(1, (arrivee[o] ?? 0) / n.besoins[o]);
    const limites: Composition = {};
    for (const o of objets) limites[o] = Math.min(1, ...objets.filter((x) => x !== o).map(fraction));
    res.set(n.id, limites);
  }
  return res;
}

function memesLimites(a: Map<string, Composition>, b: Map<string, Composition>): boolean {
  for (const [id, la] of a) {
    const lb = b.get(id) ?? {};
    for (const [o, v] of Object.entries(la)) if (Math.abs(v - (lb[o] ?? 1)) > 1e-9) return false;
  }
  return true;
}

/** Débit de chaque lien d'une usine. */
export function calculerDebits(noeuds: NoeudReseau[], liens: LienReseau[], options: OptionsCalcul = {}): ResultatDebits {
  const ids = new Set(noeuds.map((n) => n.id));
  const etats: EtatLien[] = liens
    .filter((l) => ids.has(l.source) && ids.has(l.target))
    .map((lien) => ({ lien, debit: {}, offre: 0, acceptation: SANS_LIMITE }));

  const sortiesLibres = options.sortiesLibres ?? false;
  const etat: Etat = { entrees: new Map(), sorties: new Map(), limitesCroisees: new Map(), sortiesLibres };
  for (const l of etats) {
    etat.sorties.set(l.lien.source, [...(etat.sorties.get(l.lien.source) ?? []), l]);
    etat.entrees.set(l.lien.target, [...(etat.entrees.get(l.lien.target) ?? []), l]);
  }

  let stable = true;
  for (let passe = 0; passe < PASSES_MAX; passe++) {
    stable = stabiliser(noeuds, etat);
    if (sortiesLibres) break;
    const nouvelles = limitesCroisees(noeuds, etat);
    if (passe > 0 && memesLimites(nouvelles, etat.limitesCroisees)) break;
    etat.limitesCroisees = nouvelles;
  }

  const resultat: Record<string, ResultatLien> = {};
  for (const l of etats) {
    const total = somme(l.debit);
    const demande = acceptationMax(l.acceptation);
    resultat[l.lien.id] = {
      debit: l.debit,
      total,
      capacite: l.lien.capacite,
      offre: l.offre,
      demande,
      sature: Math.min(l.offre, demande) > l.lien.capacite + 1e-6,
    };
  }

  // Un lien plein, dont l'amont voudrait envoyer plus, peut brider toute l'usine sans que l'aval le montre :
  // les machines plus loin se calent sur ce qui arrive (ex. une assembleuse qui manque de plaques prend moins de vis).
  // On relance le calcul avec ce lien sans limite : s'il passe alors plus, c'est bien lui qui bride.
  if (!options.sansRecherche && !sortiesLibres) {
    const pleins = etats
      .filter((l) => {
        const r = resultat[l.lien.id];
        return !r.sature && r.offre > l.lien.capacite + 1e-6 && r.total >= l.lien.capacite - 1e-6;
      })
      .slice(0, LIENS_TESTES_MAX);
    for (const l of pleins) {
      const elargis = liens.map((x) => (x.id === l.lien.id ? { ...x, capacite: Infinity } : x));
      const sansLimite = calculerDebits(noeuds, elargis, { sansRecherche: true }).liens[l.lien.id];
      if (sansLimite && sansLimite.total > l.lien.capacite + 1e-6) resultat[l.lien.id].sature = true;
    }
  }
  return { liens: resultat, stable };
}

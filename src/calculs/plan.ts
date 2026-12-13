// Plan au sol : chaque bâtiment occupe une fondation (8 m × 8 m), les répartiteurs, groupeurs et jonctions
// une demi-case (4 m × 4 m). Les entrées / sorties d'usine sont des repères qui ne comptent pas de fondation.
// La place de chaque élément vient de sa position dans le schéma (base) tant qu'il n'a pas été déplacé
// à la main sur le plan. Repère : x vers la droite, y vers le bas, en mètres.
import { trouverElement, type Famille } from '../data/donnees';
import type { Etage, NoeudUsine, PlanUsine } from '../etat/types';

/** Côté d'une fondation, en mètres. */
export const COTE_FONDATION_M = 8;
/** Côté d'une demi-case (répartiteur, groupeur, jonction, repère d'entrée / sortie), en mètres. */
export const COTE_DEMI_CASE_M = 4;
/** Hauteur d'un nouvel étage, en mètres. */
export const HAUTEUR_ETAGE_PAR_DEFAUT_M = 4;

/** Place prise sur le plan : une fondation, une demi-case, ou un simple repère (entrée / sortie d'usine). */
export type Gabarit = 'case' | 'demi-case' | 'repere';

/** Rectangle occupé au sol : `largeur` le long de x, `longueur` le long de y, coin (x, y) en haut à gauche. */
export type Emprise = { x: number; y: number; largeur: number; longueur: number };

/** Un élément du schéma sur le plan, prêt à dessiner. */
export type ElementPlan = {
  noeudId: string;
  famille: Famille;
  nom: string;
  gabarit: Gabarit;
  etageId: string;
  emprise: Emprise;
  /** Déplacé à la main sur le plan (sinon, il suit sa position dans le schéma). */
  aLaMain: boolean;
};

/** Deux éléments du même étage qui se chevauchent. */
export type Chevauchement = { etageId: string; a: string; b: string };

/** Fondations d'un étage : celles sous les bâtiments, et le rectangle de fondations qui contient tout. */
export type FondationsEtage = {
  etageId: string;
  /** Nombre de fondations sous au moins un bâtiment (les repères ne comptent pas). */
  occupees: number;
  /** Rectangle de fondations qui couvre tous les bâtiments de l'étage (null si l'étage est vide), en fondations. */
  rectangle: { x: number; y: number; colonnes: number; rangees: number } | null;
};

/** Écart (en pixels du schéma) au-delà duquel deux éléments sont dans deux colonnes, ou deux rangées, différentes. */
const ECART_COLONNE_PX = 120;
const ECART_RANGEE_PX = 90;
/** Distance maximale (en pas de grille) à laquelle on cherche une place libre. */
const RECHERCHE_MAX = 60;
/** Tolérance pour comparer des positions en mètres (deux éléments qui se touchent ne se chevauchent pas). */
const EPSILON = 1e-6;

export function gabarit(famille: Famille): Gabarit {
  if (famille === 'entree_usine' || famille === 'sortie_usine') return 'repere';
  if (famille === 'repartiteur' || famille === 'groupeur' || famille === 'jonction') return 'demi-case';
  return 'case';
}

export function coteGabarit(g: Gabarit): number {
  return g === 'case' ? COTE_FONDATION_M : COTE_DEMI_CASE_M;
}

/** Ramène une coordonnée sur la grille au pas donné (sans « -0 »). */
export function aimanter(valeur: number, pas: number): number {
  return Math.round(valeur / pas) * pas + 0;
}

/** Coin d'un élément de ce gabarit centré au plus près d'un point : un bâtiment reste sur une fondation. */
export function coinAimante(g: Gabarit, centre: { x: number; y: number }): { x: number; y: number } {
  const cote = coteGabarit(g);
  return { x: aimanter(centre.x - cote / 2, cote), y: aimanter(centre.y - cote / 2, cote) };
}

/** Vrai si deux emprises se recouvrent (se toucher par un bord ne compte pas). */
export function seChevauchent(a: Emprise, b: Emprise): boolean {
  return (
    a.x < b.x + b.largeur - EPSILON &&
    b.x < a.x + a.largeur - EPSILON &&
    a.y < b.y + b.longueur - EPSILON &&
    b.y < a.y + a.longueur - EPSILON
  );
}

/** Range des valeurs en groupes : un nouveau groupe commence quand on s'éloigne de plus de `ecart` du début du groupe. */
function grouper(valeurs: { id: string; v: number }[], ecart: number): Map<string, number> {
  const groupes = new Map<string, number>();
  let groupe = -1;
  let debut = -Infinity;
  for (const { id, v } of [...valeurs].sort((a, b) => a.v - b.v)) {
    if (v - debut > ecart) {
      groupe++;
      debut = v;
    }
    groupes.set(id, groupe);
  }
  return groupes;
}

/** Arrondit au multiple supérieur. */
const auMultiple = (v: number, pas: number) => Math.ceil(v / pas - EPSILON) * pas + 0;

/**
 * Base du plan tirée du schéma : les éléments sont rangés en colonnes et en rangées dans l'ordre du schéma,
 * sans les vides entre eux. Une colonne (ou une rangée) qui contient un bâtiment fait une fondation et commence
 * sur une fondation ; une colonne de répartiteurs, groupeurs ou repères ne fait qu'une demi-case.
 * Renvoie le coin de chaque élément, en mètres.
 */
export function baseDepuisSchema(noeuds: NoeudUsine[]): Map<string, { x: number; y: number }> {
  const colonnes = grouper(noeuds.map((n) => ({ id: n.id, v: n.position.x })), ECART_COLONNE_PX);
  const rangees = grouper(noeuds.map((n) => ({ id: n.id, v: n.position.y })), ECART_RANGEE_PX);

  /** Position de départ de chaque groupe, en mètres. */
  function departs(groupes: Map<string, number>): number[] {
    const avecBatiment: boolean[] = [];
    for (const n of noeuds) {
      const g = groupes.get(n.id) ?? 0;
      avecBatiment[g] = (avecBatiment[g] ?? false) || gabarit(trouverElement(n.data.elementId)?.famille ?? n.type ?? 'machine') === 'case';
    }
    const resultat: number[] = [];
    let position = 0;
    for (let g = 0; g < avecBatiment.length; g++) {
      if (avecBatiment[g]) position = auMultiple(position, COTE_FONDATION_M);
      resultat[g] = position;
      position += avecBatiment[g] ? COTE_FONDATION_M : COTE_DEMI_CASE_M;
    }
    return resultat;
  }

  const xs = departs(colonnes);
  const ys = departs(rangees);
  return new Map(noeuds.map((n) => [n.id, { x: xs[colonnes.get(n.id) ?? 0], y: ys[rangees.get(n.id) ?? 0] }]));
}

/** Première place libre au plus près du coin voulu, au pas du gabarit (le coin lui-même s'il est libre). */
function placeLibre(voulu: Emprise, pas: number, occupees: Emprise[]): Emprise {
  const libre = (e: Emprise) => !occupees.some((o) => seChevauchent(e, o));
  if (libre(voulu)) return voulu;
  for (let r = 1; r <= RECHERCHE_MAX; r++) {
    const candidats: { dx: number; dy: number }[] = [];
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) candidats.push({ dx, dy });
    }
    candidats.sort((a, b) => a.dx ** 2 + a.dy ** 2 - (b.dx ** 2 + b.dy ** 2));
    for (const { dx, dy } of candidats) {
      const e = { ...voulu, x: voulu.x + dx * pas, y: voulu.y + dy * pas };
      if (libre(e)) return e;
    }
  }
  return voulu;
}

/**
 * Place de chaque élément du schéma sur le plan.
 * Les éléments déplacés à la main gardent leur place. Les autres suivent la base tirée du schéma,
 * sur le premier étage, décalés vers la place libre la plus proche si la leur est prise.
 */
export function disposerPlan(noeuds: NoeudUsine[], plan: PlanUsine): ElementPlan[] {
  const premierEtage = plan.etages[0]?.id ?? '';
  const aLaMain = new Map(plan.placements.map((p) => [p.noeudId, p]));
  const base = baseDepuisSchema(noeuds);
  const occupees = new Map<string, Emprise[]>();
  const occuper = (etageId: string, e: Emprise) => occupees.set(etageId, [...(occupees.get(etageId) ?? []), e]);

  const decrire = (n: NoeudUsine) => {
    const element = trouverElement(n.data.elementId);
    const famille = element?.famille ?? n.type ?? 'machine';
    return { famille, nom: element?.nom ?? n.data.elementId, gabarit: gabarit(famille) };
  };

  const resultat: ElementPlan[] = [];
  // D'abord ceux déplacés à la main, qui ne bougent pas.
  for (const n of noeuds) {
    const p = aLaMain.get(n.id);
    if (!p) continue;
    const d = decrire(n);
    const cote = coteGabarit(d.gabarit);
    const emprise = { x: p.x_m, y: p.y_m, largeur: cote, longueur: cote };
    occuper(p.etageId, emprise);
    resultat.push({ noeudId: n.id, ...d, etageId: p.etageId, emprise, aLaMain: true });
  }
  // Puis les autres, dans l'ordre du schéma (de haut en bas, de gauche à droite).
  const suivants = noeuds
    .filter((n) => !aLaMain.has(n.id))
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  for (const n of suivants) {
    const d = decrire(n);
    const cote = coteGabarit(d.gabarit);
    const coin = base.get(n.id) ?? { x: 0, y: 0 };
    const emprise = placeLibre({ ...coin, largeur: cote, longueur: cote }, cote, occupees.get(premierEtage) ?? []);
    occuper(premierEtage, emprise);
    resultat.push({ noeudId: n.id, ...d, etageId: premierEtage, emprise, aLaMain: false });
  }
  return resultat;
}

/** Paires d'éléments du même étage qui se chevauchent (les repères d'entrée / sortie ne comptent pas). */
export function chevauchements(elements: ElementPlan[]): Chevauchement[] {
  const comptes = elements.filter((e) => e.gabarit !== 'repere');
  const resultat: Chevauchement[] = [];
  for (let i = 0; i < comptes.length; i++) {
    for (let j = i + 1; j < comptes.length; j++) {
      const a = comptes[i];
      const b = comptes[j];
      if (a.etageId === b.etageId && seChevauchent(a.emprise, b.emprise)) {
        resultat.push({ etageId: a.etageId, a: a.noeudId, b: b.noeudId });
      }
    }
  }
  return resultat;
}

/** Fondations de chaque étage, dans l'ordre des étages. */
export function fondations(elements: ElementPlan[], etages: Etage[]): FondationsEtage[] {
  return etages.map((etage) => {
    const cases = new Set<string>();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const el of elements) {
      if (el.etageId !== etage.id || el.gabarit === 'repere') continue;
      const e = el.emprise;
      const cx0 = Math.floor(e.x / COTE_FONDATION_M + EPSILON);
      const cy0 = Math.floor(e.y / COTE_FONDATION_M + EPSILON);
      const cx1 = Math.ceil((e.x + e.largeur) / COTE_FONDATION_M - EPSILON);
      const cy1 = Math.ceil((e.y + e.longueur) / COTE_FONDATION_M - EPSILON);
      for (let cx = cx0; cx < cx1; cx++) for (let cy = cy0; cy < cy1; cy++) cases.add(`${cx};${cy}`);
      x0 = Math.min(x0, cx0);
      y0 = Math.min(y0, cy0);
      x1 = Math.max(x1, cx1);
      y1 = Math.max(y1, cy1);
    }
    return {
      etageId: etage.id,
      occupees: cases.size,
      rectangle: cases.size > 0 ? { x: x0, y: y0, colonnes: x1 - x0, rangees: y1 - y0 } : null,
    };
  });
}

/** Altitude du sol de chaque étage (rangés du bas vers le haut), en mètres : le premier est à 0. */
export function altitudes(etages: Etage[]): number[] {
  let altitude = 0;
  return etages.map((e) => {
    const ici = altitude;
    altitude += e.hauteur_m;
    return ici;
  });
}

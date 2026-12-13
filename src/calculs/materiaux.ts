// Matériaux de construction d'une usine : bâtiments du schéma, convoyeurs et tuyaux (à la longueur),
// fondations du plan au sol, et éléments ajoutés à la main (pylônes, poteaux, pompes…).
// Calculs purs, sans React ; testés dans materiaux.test.ts.
import {
  coutConstruction,
  coutElement,
  coutLien,
  FONDATION_PAR_DEFAUT,
  nomObjet,
  type CategorieCout,
  type CoutConstruction,
  type QuantiteMateriau,
} from '../data/donnees';
import type { Etage, LienUsine, NoeudUsine, PlanUsine } from '../etat/types';
import { formaterNombre } from './format';
import { altitudes, disposerPlan, fondations, type ElementPlan } from './plan';

/** Longueur maximale d'un convoyeur posé d'un seul tenant : au-delà, on compte plusieurs tronçons. */
export const TRONCON_CONVOYEUR_MAX_M = 56;

const EPSILON = 1e-9;

export type CategorieMateriaux = 'batiments' | 'convoyeurs' | 'tuyaux' | 'logistique' | 'electricite' | 'fondations';

/** Catégories de la liste, dans l'ordre d'affichage. */
export const CATEGORIES_MATERIAUX: { categorie: CategorieMateriaux; libelle: string }[] = [
  { categorie: 'batiments', libelle: 'Bâtiments' },
  { categorie: 'convoyeurs', libelle: 'Convoyeurs' },
  { categorie: 'tuyaux', libelle: 'Tuyaux' },
  { categorie: 'logistique', libelle: 'Logistique' },
  { categorie: 'electricite', libelle: 'Électricité' },
  { categorie: 'fondations', libelle: 'Fondations' },
];

const CATEGORIE_DU_COUT: Record<CategorieCout, CategorieMateriaux> = {
  batiment: 'batiments',
  convoyeur: 'convoyeurs',
  convoyeur_vertical: 'convoyeurs',
  tuyau: 'tuyaux',
  logistique: 'logistique',
  electricite: 'electricite',
  fondation: 'fondations',
};

/** Un élément de construction compté dans la liste, avec ce qu'il coûte au total. */
export type PosteMateriaux = {
  coutId: string;
  nom: string;
  /** Élément payé à l'unité : nombre posé. */
  nombre: number;
  /** Élément payé à la longueur : longueur totale, en mètres. */
  longueur_m: number;
  materiaux: QuantiteMateriau[];
  /** La règle de coût de cet élément est à vérifier en jeu. */
  aVerifier: boolean;
};

export type CategorieListe = { categorie: CategorieMateriaux; postes: PosteMateriaux[]; total: QuantiteMateriau[] };

export type ListeMateriaux = {
  /** Total par objet, du plus grand au plus petit. */
  total: QuantiteMateriau[];
  /** Détail par catégorie, dans l'ordre de CATEGORIES_MATERIAUX (catégories vides comprises). */
  categories: CategorieListe[];
  /** Liens dont la longueur au sol est inconnue : non comptés. */
  liensSansLongueur: string[];
  /** Au moins un élément compté a une règle de coût à vérifier en jeu. */
  aVerifier: boolean;
};

/** Longueur d'un lien : partie au sol (saisie ou calculée) et partie verticale entre deux étages. */
export type LongueurLien = {
  /** Calculée sur le plan au sol, d'un centre à l'autre en équerre ; null si un bout n'est pas sur le plan. */
  calculee_m: number | null;
  /** Saisie à la main (remplace la longueur calculée). */
  saisie_m?: number;
  /** Longueur au sol comptée : la saisie, sinon la calculée ; null si aucune des deux. */
  sol_m: number | null;
  /** Hauteur entre les étages des deux bouts (0 sur un même étage). */
  verticale_m: number;
};

/** Nombre de fois qu'il faut payer le coût d'un élément payé à la longueur (convoyeur : par tronçon de 56 m au plus). */
export function unitesALaLongueur(cout: CoutConstruction, longueur_m: number): number {
  if (longueur_m <= 0) return 0;
  const pas = cout.metres_par_cout ?? 1;
  const parTroncon = (l: number) => Math.ceil(l / pas - EPSILON);
  if (cout.categorie !== 'convoyeur') return parTroncon(longueur_m);
  const entiers = Math.floor(longueur_m / TRONCON_CONVOYEUR_MAX_M + EPSILON);
  const reste = longueur_m - entiers * TRONCON_CONVOYEUR_MAX_M;
  return entiers * parTroncon(TRONCON_CONVOYEUR_MAX_M) + (reste > EPSILON ? parTroncon(reste) : 0);
}

const centre = (e: ElementPlan) => ({ x: e.emprise.x + e.emprise.largeur / 2, y: e.emprise.y + e.emprise.longueur / 2 });

/** Longueur de chaque lien, d'après la place de ses deux bouts sur le plan au sol. */
export function longueursLiens(liens: LienUsine[], elements: ElementPlan[], etages: Etage[]): Map<string, LongueurLien> {
  const parNoeud = new Map(elements.map((e) => [e.noeudId, e]));
  const alt = new Map(altitudes(etages).map((a, i) => [etages[i].id, a]));
  return new Map(
    liens.map((l) => {
      const a = parNoeud.get(l.source);
      const b = parNoeud.get(l.target);
      let calculee_m: number | null = null;
      let verticale_m = 0;
      if (a && b) {
        const ca = centre(a);
        const cb = centre(b);
        calculee_m = Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y);
        verticale_m = Math.abs((alt.get(a.etageId) ?? 0) - (alt.get(b.etageId) ?? 0));
      }
      const saisie_m = l.data?.longueur_m;
      return [l.id, { calculee_m, saisie_m, sol_m: saisie_m ?? calculee_m, verticale_m }];
    }),
  );
}

/** Additionne des listes de matériaux ; résultat trié du plus grand au plus petit. */
export function additionnerMateriaux(listes: QuantiteMateriau[][]): QuantiteMateriau[] {
  const somme = new Map<string, number>();
  for (const liste of listes) for (const m of liste) somme.set(m.objet, (somme.get(m.objet) ?? 0) + m.quantite);
  return [...somme.entries()]
    .filter(([, q]) => q > 0)
    .map(([objet, quantite]) => ({ objet, quantite }))
    .sort((a, b) => b.quantite - a.quantite || a.objet.localeCompare(b.objet));
}

/** Compte les éléments de construction, poste par poste. */
class Compteur {
  private postes = new Map<string, { cout: CoutConstruction; nombre: number; longueur_m: number; unites: number }>();

  /** Éléments payés à l'unité. */
  elements(cout: CoutConstruction | undefined, nombre: number): void {
    if (!cout || nombre <= 0) return;
    if (cout.unite === 'par_longueur') return this.longueur(cout, nombre);
    const p = this.poste(cout);
    p.nombre += nombre;
    p.unites += nombre;
  }

  /** Un tronçon payé à la longueur (l'arrondi se fait pour chaque tronçon). */
  longueur(cout: CoutConstruction | undefined, longueur_m: number): void {
    if (!cout || longueur_m <= 0) return;
    if (cout.unite === 'par_element') return this.elements(cout, 1);
    const p = this.poste(cout);
    p.longueur_m += longueur_m;
    p.unites += unitesALaLongueur(cout, longueur_m);
  }

  private poste(cout: CoutConstruction) {
    let p = this.postes.get(cout.id);
    if (!p) this.postes.set(cout.id, (p = { cout, nombre: 0, longueur_m: 0, unites: 0 }));
    return p;
  }

  liste(liensSansLongueur: string[]): ListeMateriaux {
    const categories: CategorieListe[] = CATEGORIES_MATERIAUX.map(({ categorie }) => {
      const postes: PosteMateriaux[] = [...this.postes.values()]
        .filter((p) => CATEGORIE_DU_COUT[p.cout.categorie] === categorie)
        .map((p) => ({
          coutId: p.cout.id,
          nom: p.cout.nom,
          nombre: p.nombre,
          longueur_m: p.longueur_m,
          materiaux: p.cout.materiaux.map((m) => ({ objet: m.objet, quantite: m.quantite * p.unites })),
          aVerifier: p.cout.a_verifier ?? false,
        }))
        .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
      return { categorie, postes, total: additionnerMateriaux(postes.map((p) => p.materiaux)) };
    });
    return {
      total: additionnerMateriaux(categories.map((c) => c.total)),
      categories,
      liensSansLongueur,
      aVerifier: categories.some((c) => c.postes.some((p) => p.aVerifier)),
    };
  }
}

/** Ce qu'il faut pour construire une usine : son schéma, son plan au sol et ses ajouts à la main. */
export type UsineAConstruire = { noeuds: NoeudUsine[]; liens: LienUsine[]; plan: PlanUsine };

/**
 * Liste des matériaux de construction d'une usine.
 * - Bâtiments : un coût par nœud du schéma (les entrées / sorties d'usine ne coûtent rien).
 * - Liens : longueur au sol (saisie, sinon calculée sur le plan), plus un convoyeur vertical ou un tuyau de la hauteur
 *   entre les étages si les deux bouts ne sont pas au même étage, au même niveau Mk que le lien.
 * - Fondations : cases occupées de chaque étage plus celles ajoutées à la main, au modèle choisi pour l'étage.
 * - Éléments ajoutés à la main.
 * `elements` : place des éléments sur le plan, si elle est déjà calculée (sinon, calculée ici).
 */
export function materiauxUsine(usine: UsineAConstruire, elements?: ElementPlan[]): ListeMateriaux {
  const { noeuds, liens, plan } = usine;
  const places = elements ?? disposerPlan(noeuds, plan);
  const compteur = new Compteur();

  for (const n of noeuds) compteur.elements(coutElement(n.data.elementId), 1);

  const longueurs = longueursLiens(liens, places, plan.etages);
  const sansLongueur: string[] = [];
  for (const l of liens) {
    const type = l.data?.type ?? 'convoyeur';
    const niveau = l.data?.niveau ?? 1;
    const lg = longueurs.get(l.id);
    if (lg?.sol_m == null) sansLongueur.push(l.id);
    else compteur.longueur(coutLien(type, niveau, false), lg.sol_m);
    if (lg && lg.verticale_m > 0) compteur.longueur(coutLien(type, niveau, true), lg.verticale_m);
  }

  const parEtage = fondations(places, plan.etages);
  plan.etages.forEach((etage, i) => {
    const nombre = (parEtage[i]?.occupees ?? 0) + Math.max(0, Math.round(etage.fondationsEnPlus ?? 0));
    compteur.elements(coutConstruction(etage.fondation ?? FONDATION_PAR_DEFAUT), nombre);
  });

  for (const a of plan.ajouts ?? []) {
    const cout = coutConstruction(a.coutId);
    if (cout?.unite === 'par_longueur') compteur.longueur(cout, a.quantite);
    else compteur.elements(cout, Math.round(a.quantite));
  }

  return compteur.liste(sansLongueur);
}

/** Liste des matériaux en texte, à copier (une ligne par objet). */
export function materiauxEnTexte(liste: ListeMateriaux, titre: string): string {
  const lignes = [`Matériaux de construction — ${titre}`];
  if (liste.total.length === 0) lignes.push('(rien)');
  for (const m of liste.total) lignes.push(`${formaterNombre(m.quantite, 0)} × ${nomObjet(m.objet)}`);
  if (liste.liensSansLongueur.length > 0) {
    lignes.push('', `${liste.liensSansLongueur.length} lien(s) sans longueur, non comptés.`);
  }
  if (liste.aVerifier) lignes.push('', 'Coût des convoyeurs et tuyaux à la longueur : à vérifier en jeu.');
  return lignes.join('\n');
}

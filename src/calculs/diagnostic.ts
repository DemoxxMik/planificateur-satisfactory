// Avertissements sur les nœuds du schéma : pourquoi une machine est arrêtée ou ralentie.
// Fonction pure, sans React ; testée dans diagnostic.test.ts.
//
// Trois sources :
//  - les débits réels calculés par le moteur (reseau.ts) : ce que la machine fait vraiment ;
//  - le même moteur, machines aux sorties libres : ce qui pourrait arriver à chaque machine si rien n'était bloqué
//    en aval. Il distingue « il ne reçoit pas assez » (la cause est en amont) de « sa sortie est bloquée » (en aval) ;
//  - `potentiels` : les objets proposés sur chaque lien, même ceux dont personne ne veut, pour signaler
//    un objet qui arrive sur une machine dont la recette ne le prend pas.
import { calculerDebits, partagerEquitablement, type Composition, type LienReseau, type NoeudReseau, type ResultatDebits } from './reseau';

const EPS = 1e-6;
const TOURS_MAX = 200;

/** Une raison d'avertir, à mettre en mots par l'interface. Débits par minute. */
export type MotifDiagnostic =
  /** Un ingrédient de la recette n'arrive pas en quantité suffisante, même sans blocage en aval. */
  | { genre: 'manque'; objet: string; disponible: number; besoin: number }
  /** Un objet arrive sur une entrée alors qu'il n'est pas dans la recette : la machine le refuse. */
  | { genre: 'hors_recette'; objet: string }
  /** Une sortie n'est reliée à rien : la machine s'arrête (comme en jeu). `objet` absent : répartiteur, groupeur. */
  | { genre: 'sortie_non_branchee'; objet?: string }
  /** L'aval ne prend pas tout ce que le nœud produirait. */
  | { genre: 'sortie_bloquee'; objet: string; envoye: number; voulu: number }
  /**
   * Foreuse, pompe ou entrée d'usine dont l'usine n'utilise qu'une partie (régime établi : une foreuse ne sort
   * que ce que l'aval consomme). `filon` : ce qui n'est pas extrait reste sur le gisement.
   */
  | { genre: 'extraction_partielle'; objet: string; possible: number; utilise: number; filon: boolean }
  /** Le convoyeur (ou tuyau) de sortie est trop petit pour ce que le nœud produirait. */
  | { genre: 'lien_trop_petit'; objet: string; capacite: number; voulu: number }
  /** Les entrées pourraient suffire, mais l'amont partage son débit avec d'autres branches. */
  | { genre: 'approvisionnement_partage' }
  /** Sortie d'usine qui reçoit moins que le débit prévu. */
  | { genre: 'recoit_moins'; objet: string; recu: number; attendu: number };

export type NiveauDiagnostic = 'arret' | 'ralenti' | 'info';

export type Diagnostic = {
  niveau: NiveauDiagnostic;
  /** Fraction de la marche normale atteinte (0 = arrêté, 1 = à plein). */
  marche: number;
  motifs: MotifDiagnostic[];
};

function somme(c: Composition): number {
  return Object.values(c).reduce((a, b) => a + b, 0);
}

function ajouter(cible: Composition, c: Composition, k = 1) {
  for (const [o, q] of Object.entries(c)) cible[o] = (cible[o] ?? 0) + q * k;
}

/** Ramène une composition à la capacité d'un lien (réduction proportionnelle). */
function plafonner(c: Composition, capacite: number): Composition {
  const total = somme(c);
  if (total <= capacite) return c;
  const res: Composition = {};
  ajouter(res, c, capacite / total);
  return res;
}

/** Fraction de la recette permise par ce qui arrive (1 si la machine ne consomme rien). */
function fractionEntrees(besoins: Composition, arrivee: Composition): number {
  const objets = Object.keys(besoins).filter((o) => besoins[o] > EPS);
  return Math.min(1, ...objets.map((o) => (arrivee[o] ?? 0) / besoins[o]));
}

/** Ce qu'un lien pourrait emmener, par objet (`autres` : tout autre objet), si rien n'était bloqué plus loin. */
type Besoin = { parObjet: Composition; autres: number };
const AUCUN: Besoin = { parObjet: {}, autres: 0 };
const besoinDe = (b: Besoin, objet: string) => b.parObjet[objet] ?? b.autres;

/**
 * Ce que l'aval de chaque lien pourrait prendre, en remontant depuis les machines (leurs besoins à plein),
 * les conteneurs (tout) et les sorties d'usine, à travers les répartiteurs et groupeurs, chaque lien limité
 * à sa capacité. Ne tient pas compte de ce que les machines peuvent faire de leur production.
 */
function besoinsLiens(noeuds: NoeudReseau[], liens: LienReseau[], sorties: Map<string, LienReseau[]>): Map<string, Besoin> {
  const parId = new Map(noeuds.map((n) => [n.id, n]));
  const besoins = new Map<string, Besoin>();
  const fixe = (n: NoeudReseau | undefined): Besoin | null => {
    if (!n) return AUCUN;
    if (n.genre === 'machine') return { parObjet: { ...n.besoins }, autres: 0 };
    if (n.genre === 'consommateur') return { parObjet: { ...n.accepte }, autres: 0 };
    if (n.genre === 'stockage') return { parObjet: {}, autres: Infinity };
    if (n.genre === 'passage') return null;
    return AUCUN;
  };
  for (const l of liens) besoins.set(l.id, fixe(parId.get(l.target)) ?? AUCUN);

  // Répartiteurs et groupeurs : leur entrée peut prendre ce que leurs sorties prennent (boucles comprises).
  for (let tour = 0; tour < TOURS_MAX; tour++) {
    let ecart = 0;
    for (const l of liens) {
      if (parId.get(l.target)?.genre !== 'passage') continue;
      const sor = sorties.get(l.target) ?? [];
      const objets = new Set(sor.flatMap((s) => Object.keys(besoins.get(s.id)?.parObjet ?? {})));
      const b: Besoin = {
        parObjet: {},
        autres: sor.reduce((a, s) => a + Math.min(s.capacite, besoins.get(s.id)?.autres ?? 0), 0),
      };
      for (const o of objets) b.parObjet[o] = sor.reduce((a, s) => a + Math.min(s.capacite, besoinDe(besoins.get(s.id) ?? AUCUN, o)), 0);
      const ancien = besoins.get(l.id) ?? AUCUN;
      for (const o of new Set([...objets, ...Object.keys(ancien.parObjet)])) {
        ecart += Math.abs(Math.min(besoinDe(b, o), 1e12) - Math.min(besoinDe(ancien, o), 1e12));
      }
      ecart += Math.abs(Math.min(b.autres, 1e12) - Math.min(ancien.autres, 1e12));
      besoins.set(l.id, b);
    }
    if (ecart < 1e-9) break;
  }
  return besoins;
}

/**
 * Ce qui pourrait passer sur chaque lien si rien n'était bloqué en aval : chaque machine tourne autant que ses
 * entrées le permettent ; un répartiteur partage à parts égales entre les sorties qui en veulent, le surplus d'une
 * sortie allant aux autres (comme en jeu) ; chaque lien est limité à sa capacité. Un objet dont aucune sortie ne
 * veut est quand même partagé à parts égales, pour pouvoir signaler qu'il arrive au mauvais endroit.
 */
export function potentiels(noeuds: NoeudReseau[], liens: LienReseau[]): Map<string, Composition> {
  const pot = new Map<string, Composition>(liens.map((l) => [l.id, {}]));
  const entrees = new Map<string, LienReseau[]>();
  const sorties = new Map<string, LienReseau[]>();
  for (const l of liens) {
    entrees.set(l.target, [...(entrees.get(l.target) ?? []), l]);
    sorties.set(l.source, [...(sorties.get(l.source) ?? []), l]);
  }
  const besoins = besoinsLiens(noeuds, liens, sorties);
  const arrivee = (id: string) => {
    const c: Composition = {};
    for (const l of entrees.get(id) ?? []) ajouter(c, pot.get(l.id) ?? {});
    return c;
  };
  const poser = (l: LienReseau, nouveau: Composition) => {
    const ancien = pot.get(l.id) ?? {};
    let ecart = 0;
    for (const o of new Set([...Object.keys(nouveau), ...Object.keys(ancien)])) ecart += Math.abs((nouveau[o] ?? 0) - (ancien[o] ?? 0));
    pot.set(l.id, nouveau);
    return ecart;
  };

  for (let tour = 0; tour < TOURS_MAX; tour++) {
    let ecart = 0;
    for (const n of noeuds) {
      const sor = sorties.get(n.id) ?? [];
      switch (n.genre) {
        case 'extracteur':
          for (const s of sor) ecart += poser(s, plafonner({ [n.objet]: n.debit }, s.capacite));
          break;
        case 'machine': {
          const r = fractionEntrees(n.besoins, arrivee(n.id));
          for (const s of sor) {
            const p = n.produits.find((x) => x.branchement === s.sourceBranchement);
            ecart += poser(s, p ? plafonner({ [p.objet]: p.debit * r }, s.capacite) : {});
          }
          break;
        }
        case 'passage':
        case 'stockage': {
          const a = arrivee(n.id);
          const parts: Composition[] = sor.map(() => ({}));
          const place = sor.map((s) => s.capacite);
          for (const [objet, q] of Object.entries(a)) {
            const limites = sor.map((s, i) => Math.min(place[i], besoinDe(besoins.get(s.id) ?? AUCUN, objet)));
            if (limites.every((x) => x <= EPS)) {
              // Personne n'en veut : partagé quand même, pour le signaler (sans prendre de place).
              sor.forEach((_, i) => (parts[i][objet] = q / sor.length));
              continue;
            }
            partagerEquitablement(q, limites).forEach((part, i) => {
              if (part <= EPS) return;
              parts[i][objet] = part;
              place[i] -= part;
            });
          }
          sor.forEach((s, i) => (ecart += poser(s, parts[i])));
          break;
        }
        default:
          for (const s of sor) ecart += poser(s, {});
      }
    }
    if (ecart < 1e-9) break;
  }
  return pot;
}

/** Avertissements de chaque nœud qui ne tourne pas normalement (les autres n'apparaissent pas). */
export function diagnostiquer(noeuds: NoeudReseau[], liens: LienReseau[], debits: ResultatDebits): Map<string, Diagnostic> {
  const proposes = potentiels(noeuds, liens);
  const libres = calculerDebits(noeuds, liens, { sortiesLibres: true });
  const entrees = new Map<string, LienReseau[]>();
  const sorties = new Map<string, LienReseau[]>();
  for (const l of liens) {
    if (!debits.liens[l.id]) continue;
    entrees.set(l.target, [...(entrees.get(l.target) ?? []), l]);
    sorties.set(l.source, [...(sorties.get(l.source) ?? []), l]);
  }
  const reel = (l: LienReseau) => debits.liens[l.id]?.debit ?? {};
  const totalReel = (ls: LienReseau[]) => ls.reduce((a, l) => a + somme(reel(l)), 0);
  /** Ce que l'aval de ce lien prendrait au plus, convoyeur compris. */
  const placeAval = (l: LienReseau) => Math.min(l.capacite, debits.liens[l.id]?.demande ?? Infinity);

  const resultat = new Map<string, Diagnostic>();
  const noter = (id: string, marche: number, motifs: MotifDiagnostic[], seulementInfo = false) => {
    const niveau: NiveauDiagnostic = seulementInfo ? 'info' : marche < EPS ? 'arret' : marche < 1 - EPS ? 'ralenti' : 'info';
    if (niveau === 'info' && motifs.length === 0) return;
    resultat.set(id, { niveau, marche: Math.max(0, Math.min(1, marche)), motifs });
  };

  for (const n of noeuds) {
    const ent = entrees.get(n.id) ?? [];
    const sor = sorties.get(n.id) ?? [];

    switch (n.genre) {
      case 'extracteur': {
        if (n.debit <= EPS) break;
        if (sor.length === 0) {
          noter(n.id, 0, [{ genre: 'sortie_non_branchee', objet: n.objet }]);
          break;
        }
        const envoye = totalReel(sor);
        if (envoye >= n.debit - EPS) break;
        const capacite = sor.reduce((x, l) => x + l.capacite, 0);
        if (capacite < n.debit - EPS && envoye >= capacite - EPS) {
          noter(n.id, envoye / n.debit, [{ genre: 'lien_trop_petit', objet: n.objet, capacite, voulu: n.debit }]);
          break;
        }
        // L'usine n'en utilise qu'une partie : simple information (rien n'utilisé du tout : à l'arrêt).
        noter(
          n.id,
          envoye / n.debit,
          [{ genre: 'extraction_partielle', objet: n.objet, possible: n.debit, utilise: envoye, filon: n.filon ?? false }],
          envoye > EPS,
        );
        break;
      }

      case 'machine': {
        const produits = n.produits.filter((p) => p.debit > EPS);
        if (produits.length === 0) break; // Pas de recette : rien à dire.
        const possible: Composition = {};
        for (const l of ent) ajouter(possible, libres.liens[l.id]?.debit ?? {});
        const propose: Composition = {};
        for (const l of ent) ajouter(propose, proposes.get(l.id) ?? {});
        const motifs: MotifDiagnostic[] = [];

        // En amont : ingrédients qui manquent, objets refusés.
        for (const [objet, besoin] of Object.entries(n.besoins)) {
          if (besoin > EPS && (possible[objet] ?? 0) < besoin - EPS) {
            motifs.push({ genre: 'manque', objet, disponible: possible[objet] ?? 0, besoin });
          }
        }
        for (const [objet, q] of Object.entries(propose)) {
          if (q > EPS && !(objet in n.besoins)) motifs.push({ genre: 'hors_recette', objet });
        }
        const rPossible = fractionEntrees(n.besoins, possible);

        // Ce que la machine fait vraiment : la plus faible de ses sorties.
        let marche = 1;
        const nonBranchees: MotifDiagnostic[] = [];
        const bloquees: MotifDiagnostic[] = [];
        for (const p of produits) {
          const s = sor.find((l) => l.sourceBranchement === p.branchement);
          if (!s) {
            marche = 0;
            nonBranchees.push({ genre: 'sortie_non_branchee', objet: p.objet });
            continue;
          }
          const envoye = reel(s)[p.objet] ?? 0;
          marche = Math.min(marche, envoye / p.debit);
          const voulu = p.debit * rPossible;
          if (s.capacite < voulu - EPS && placeAval(s) >= s.capacite - EPS) {
            bloquees.push({ genre: 'lien_trop_petit', objet: p.objet, capacite: s.capacite, voulu });
          } else if (placeAval(s) < voulu - EPS) {
            bloquees.push({ genre: 'sortie_bloquee', objet: p.objet, envoye, voulu });
          }
        }
        motifs.push(...nonBranchees);
        if (nonBranchees.length === 0) motifs.push(...bloquees);
        // Ni manque ni sortie bloquée, et pourtant moins que possible : l'amont partage son débit.
        if (marche < rPossible - EPS && nonBranchees.length === 0 && bloquees.length === 0) {
          motifs.push({ genre: 'approvisionnement_partage' });
        }
        noter(n.id, marche, motifs);
        break;
      }

      case 'passage': {
        // Répartiteur, groupeur ou jonction qui reçoit mais ne peut rien envoyer.
        if (ent.length > 0 && sor.length === 0) noter(n.id, 0, [{ genre: 'sortie_non_branchee' }]);
        break;
      }

      case 'consommateur': {
        if (!n.attendu) break;
        for (const [objet, attendu] of Object.entries(n.accepte)) {
          if (attendu <= EPS) continue;
          const recu = ent.reduce((a, l) => a + (reel(l)[objet] ?? 0), 0);
          if (recu < attendu - EPS) noter(n.id, recu / attendu, [{ genre: 'recoit_moins', objet, recu, attendu }]);
        }
        break;
      }
    }
  }
  return resultat;
}

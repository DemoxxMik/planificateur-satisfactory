import { describe, expect, it } from 'vitest';
import { coutConstruction, type CoutConstruction } from '../data/donnees';
import type { LienUsine, NoeudUsine, PlanUsine } from '../etat/types';
import {
  additionnerMateriaux,
  longueursLiens,
  materiauxEnTexte,
  materiauxUsine,
  unitesALaLongueur,
  type CategorieMateriaux,
  type ListeMateriaux,
} from './materiaux';
import { disposerPlan } from './plan';

const FOREUSE = 'Build_MinerMk1_C';
const FONDERIE = 'Build_SmelterMk1_C';
const CONSTRUCTEUR = 'Build_ConstructorMk1_C';
const PLAQUE = 'Desc_IronPlate_C';
const BETON = 'Desc_Cement_C';

const noeud = (id: string, elementId: string, x: number, y = 0): NoeudUsine => ({
  id,
  type: elementId === FOREUSE ? 'extracteur' : 'machine',
  position: { x, y },
  data: { elementId },
});

const lien = (id: string, source: string, target: string, donnees: Partial<NonNullable<LienUsine['data']>> = {}): LienUsine => ({
  id,
  source,
  target,
  data: { type: 'convoyeur', niveau: 1, ...donnees },
});

const RDC = { id: 'rdc', nom: 'RDC', hauteur_m: 4 };
const E1 = { id: 'e1', nom: 'Étage 1', hauteur_m: 4 };
const plan = (modifs: Partial<PlanUsine> = {}): PlanUsine => ({ etages: [RDC], placements: [], ...modifs });

const quantite = (liste: { objet: string; quantite: number }[], objet: string) =>
  liste.find((m) => m.objet === objet)?.quantite ?? 0;
const categorie = (l: ListeMateriaux, c: CategorieMateriaux) => l.categories.find((x) => x.categorie === c)!;

describe('coût à la longueur', () => {
  it('convoyeur Mk.1 de 20 m : 10 plaques de fer (1 par 2 m)', () => {
    const usine = {
      noeuds: [noeud('a', CONSTRUCTEUR, 0), noeud('b', CONSTRUCTEUR, 200)],
      liens: [lien('l', 'a', 'b', { longueur_m: 20 })],
      plan: plan(),
    };
    const convoyeurs = categorie(materiauxUsine(usine), 'convoyeurs');
    expect(convoyeurs.postes).toHaveLength(1);
    expect(convoyeurs.postes[0].longueur_m).toBe(20);
    expect(convoyeurs.postes[0].aVerifier).toBe(true);
    expect(convoyeurs.total).toEqual([{ objet: PLAQUE, quantite: 10 }]);
  });

  it('arrondit au tronçon supérieur, par tronçon de 56 m au plus pour un convoyeur', () => {
    const mk1 = coutConstruction('Build_ConveyorBeltMk1_C')!;
    expect(unitesALaLongueur(mk1, 21)).toBe(11);
    expect(unitesALaLongueur(mk1, 0)).toBe(0);
    // Avec 5 m par coût, l'effet des tronçons se voit : 56 m → 12, puis 4 m → 1.
    const fictif: CoutConstruction = { ...mk1, metres_par_cout: 5 };
    expect(unitesALaLongueur(fictif, 60)).toBe(13);
    expect(unitesALaLongueur({ ...fictif, categorie: 'tuyau' }, 60)).toBe(12);
    // Ligne électrique : 1 câble par 25 m.
    expect(unitesALaLongueur(coutConstruction('Build_PowerLine_C')!, 30)).toBe(2);
  });
});

describe('longueur des liens', () => {
  it('se calcule sur le plan, d’un centre à l’autre en équerre, et la saisie la remplace', () => {
    const noeuds = [noeud('a', CONSTRUCTEUR, 0, 0), noeud('b', CONSTRUCTEUR, 200, 200)];
    const p = plan();
    const elements = disposerPlan(noeuds, p);
    const lg = longueursLiens([lien('l', 'a', 'b'), lien('m', 'a', 'b', { longueur_m: 3 })], elements, p.etages);
    expect(lg.get('l')).toEqual({ calculee_m: 16, saisie_m: undefined, sol_m: 16, verticale_m: 0 });
    expect(lg.get('m')?.sol_m).toBe(3);
  });

  it('un lien dont un bout manque n’est pas compté, et il est signalé', () => {
    const l = materiauxUsine({ noeuds: [noeud('a', CONSTRUCTEUR, 0)], liens: [lien('l', 'a', 'absent')], plan: plan() });
    expect(l.liensSansLongueur).toEqual(['l']);
    expect(categorie(l, 'convoyeurs').postes).toHaveLength(0);
  });
});

describe('fondations et étages', () => {
  // La foreuse reste au rez-de-chaussée ; le constructeur monte à l'étage, juste au-dessus.
  const usine = {
    noeuds: [noeud('f', FOREUSE, 0), noeud('c', CONSTRUCTEUR, 200)],
    liens: [lien('l', 'f', 'c')],
    plan: plan({
      etages: [RDC, { ...E1, fondation: 'Build_Foundation_8x4_01_C', fondationsEnPlus: 3 }],
      placements: [{ noeudId: 'c', etageId: 'e1', x_m: 0, y_m: 0 }],
    }),
  };
  const l = materiauxUsine(usine);

  it('compte les cases occupées de chaque étage, au modèle choisi, plus celles ajoutées à la main', () => {
    const f = categorie(l, 'fondations');
    expect(f.postes.map((p) => [p.coutId, p.nombre])).toEqual([
      ['Build_Foundation_8x1_01_C', 1],
      ['Build_Foundation_8x4_01_C', 4],
    ]);
    expect(f.total).toEqual([{ objet: BETON, quantite: 25 }]);
  });

  it('ajoute un convoyeur vertical de la hauteur entre les étages, au même niveau', () => {
    const c = categorie(l, 'convoyeurs');
    // Les deux bouts sont l'un au-dessus de l'autre : pas de convoyeur au sol, 4 m de convoyeur vertical Mk.1.
    expect(c.postes.map((p) => [p.coutId, p.longueur_m])).toEqual([['Build_ConveyorLiftMk1_C', 4]]);
    expect(c.total).toEqual([{ objet: PLAQUE, quantite: 4 }]);
  });
});

describe('petite usine complète', () => {
  // Foreuse → fonderie → constructeur, en ligne : 8 m de convoyeur entre chaque.
  const usine = {
    noeuds: [noeud('f', FOREUSE, 0), noeud('s', FONDERIE, 200), noeud('c', CONSTRUCTEUR, 400), {
      id: 'sortie', type: 'sortie_usine' as const, position: { x: 600, y: 0 }, data: { elementId: 'Sortie_Usine' },
    }],
    liens: [lien('l1', 'f', 's'), lien('l2', 's', 'c')],
    plan: plan({
      ajouts: [
        { id: 'a1', coutId: 'Build_ConveyorPole_C', quantite: 2 },
        { id: 'a2', coutId: 'Build_PowerLine_C', quantite: 30 },
        { id: 'a3', coutId: 'Build_PowerPoleMk1_C', quantite: 1 },
      ],
    }),
  };
  const l = materiauxUsine(usine);

  it('donne le total par objet, du plus grand au plus petit', () => {
    expect(l.total).toEqual([
      { objet: BETON, quantite: 28 },
      { objet: PLAQUE, quantite: 20 },
      { objet: 'Desc_Wire_C', quantite: 11 },
      { objet: 'Desc_Cable_C', quantite: 10 },
      { objet: 'Desc_IronRod_C', quantite: 8 },
      { objet: 'Desc_IronPlateReinforced_C', quantite: 2 },
      { objet: 'BP_ItemDescriptorPortableMiner_C', quantite: 1 },
    ]);
    expect(l.aVerifier).toBe(true);
    expect(l.liensSansLongueur).toEqual([]);
  });

  it('détaille par catégorie (la sortie d’usine ne coûte rien)', () => {
    expect(categorie(l, 'batiments').postes.map((p) => p.nombre)).toEqual([1, 1, 1]);
    expect(quantite(categorie(l, 'convoyeurs').total, PLAQUE)).toBe(8);
    expect(categorie(l, 'tuyaux').postes).toHaveLength(0);
    expect(categorie(l, 'logistique').postes[0].nombre).toBe(2);
    expect(categorie(l, 'electricite').postes.map((p) => [p.nom, p.nombre, p.longueur_m])).toEqual([
      ['Ligne électrique', 0, 30],
      ['Poteau électrique Mk.1', 1, 0],
    ]);
    expect(quantite(categorie(l, 'fondations').total, BETON)).toBe(15);
  });

  it('se copie en texte', () => {
    const texte = materiauxEnTexte(l, 'Fer');
    expect(texte.split('\n').slice(0, 3)).toEqual(['Matériaux de construction — Fer', '28 × Béton', '20 × Plaque de fer']);
    expect(texte).toContain('à vérifier en jeu');
  });
});

describe('addition de plusieurs usines', () => {
  it('additionne objet par objet', () => {
    expect(
      additionnerMateriaux([
        [{ objet: PLAQUE, quantite: 2 }, { objet: BETON, quantite: 1 }],
        [{ objet: BETON, quantite: 5 }],
      ]),
    ).toEqual([
      { objet: BETON, quantite: 6 },
      { objet: PLAQUE, quantite: 2 },
    ]);
  });
});

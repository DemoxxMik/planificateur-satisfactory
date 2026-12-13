import { describe, expect, it } from 'vitest';
import {
  aimanter,
  altitudes,
  baseDepuisSchema,
  chevauchements,
  coinAimante,
  disposerPlan,
  fondations,
  gabarit,
  seChevauchent,
} from './plan';
import type { Famille } from '../data/donnees';
import type { NoeudUsine, PlanUsine } from '../etat/types';

const ELEMENT: Partial<Record<Famille, string>> = {
  machine: 'Build_ConstructorMk1_C',
  extracteur: 'Build_MinerMk1_C',
  repartiteur: 'Build_ConveyorAttachmentSplitter_C',
  jonction: 'Jonction_Tuyaux',
  entree_usine: 'Entree_Usine',
};

const noeud = (id: string, famille: Famille, x: number, y: number): NoeudUsine => ({
  id,
  type: famille,
  position: { x, y },
  data: { elementId: ELEMENT[famille] ?? '' },
});

const RDC = { id: 'rdc', nom: 'RDC', hauteur_m: 4 };
const planSans = (placements: PlanUsine['placements'] = []): PlanUsine => ({
  etages: [RDC, { id: 'e1', nom: 'Étage 1', hauteur_m: 4 }],
  placements,
});

describe('gabarits', () => {
  it('un bâtiment occupe une fondation, répartiteurs, groupeurs et jonctions une demi-case', () => {
    expect(gabarit('machine')).toBe('case');
    expect(gabarit('generateur')).toBe('case');
    expect(gabarit('reservoir')).toBe('case');
    expect(gabarit('repartiteur')).toBe('demi-case');
    expect(gabarit('groupeur')).toBe('demi-case');
    expect(gabarit('jonction')).toBe('demi-case');
    expect(gabarit('entree_usine')).toBe('repere');
  });

  it('aimantation : un bâtiment sur une fondation, un petit élément sur une demi-case', () => {
    expect(aimanter(11, 8)).toBe(8);
    expect(Object.is(aimanter(-0.2, 1), -0)).toBe(false);
    expect(coinAimante('case', { x: 13, y: 3 })).toEqual({ x: 8, y: 0 });
    expect(coinAimante('demi-case', { x: 13, y: 3 })).toEqual({ x: 12, y: 0 });
  });

  it('se toucher par un bord n’est pas un chevauchement', () => {
    const a = { x: 0, y: 0, largeur: 8, longueur: 8 };
    expect(seChevauchent(a, { x: 8, y: 0, largeur: 8, longueur: 8 })).toBe(false);
    expect(seChevauchent(a, { x: 4, y: 4, largeur: 4, longueur: 4 })).toBe(true);
  });
});

describe('base tirée du schéma', () => {
  it('range les éléments en colonnes et rangées, sans les vides du schéma', () => {
    // Deux foreuses l'une sous l'autre, puis une machine loin à droite.
    const base = baseDepuisSchema([
      noeud('f1', 'extracteur', 0, 0),
      noeud('f2', 'extracteur', 10, 250),
      noeud('m', 'machine', 900, 20),
    ]);
    expect(base.get('f1')).toEqual({ x: 0, y: 0 });
    expect(base.get('f2')).toEqual({ x: 0, y: 8 });
    expect(base.get('m')).toEqual({ x: 8, y: 0 });
  });

  it('une colonne de répartiteurs ne prend qu’une demi-case, et le bâtiment suivant reste sur une fondation', () => {
    const base = baseDepuisSchema([
      noeud('m1', 'machine', 0, 0),
      noeud('r', 'repartiteur', 300, 0),
      noeud('m2', 'machine', 600, 0),
    ]);
    expect(base.get('m1')).toEqual({ x: 0, y: 0 });
    expect(base.get('r')).toEqual({ x: 8, y: 0 });
    expect(base.get('m2')).toEqual({ x: 16, y: 0 });
  });

  it('deux colonnes de petits éléments se partagent une fondation', () => {
    const base = baseDepuisSchema([
      noeud('r1', 'repartiteur', 0, 0),
      noeud('r2', 'repartiteur', 300, 0),
      noeud('m', 'machine', 600, 0),
    ]);
    expect([base.get('r1')?.x, base.get('r2')?.x, base.get('m')?.x]).toEqual([0, 4, 8]);
  });
});

describe('disposition du plan', () => {
  const noeuds = [noeud('a', 'machine', 0, 0), noeud('b', 'machine', 300, 0), noeud('e', 'entree_usine', -300, 0)];

  it('sans déplacement à la main, tout suit le schéma au premier étage', () => {
    const els = disposerPlan(noeuds, planSans());
    const a = els.find((x) => x.noeudId === 'a');
    expect(a).toMatchObject({ etageId: 'rdc', aLaMain: false, gabarit: 'case' });
    // Le repère prend une demi-case à gauche ; le bâtiment suivant commence sur la fondation suivante.
    expect(a?.emprise).toEqual({ x: 8, y: 0, largeur: 8, longueur: 8 });
    expect(els.find((x) => x.noeudId === 'e')?.emprise).toEqual({ x: 0, y: 0, largeur: 4, longueur: 4 });
    expect(chevauchements(els)).toEqual([]);
  });

  it('un élément déplacé à la main garde sa place ; celui qui suit le schéma se pousse à côté', () => {
    // b est posé à la main à la place de a : a va sur la place libre la plus proche.
    const els = disposerPlan(noeuds, planSans([{ noeudId: 'b', etageId: 'rdc', x_m: 8, y_m: 0 }]));
    const a = els.find((x) => x.noeudId === 'a');
    const b = els.find((x) => x.noeudId === 'b');
    expect(b).toMatchObject({ aLaMain: true, emprise: { x: 8, y: 0, largeur: 8, longueur: 8 } });
    expect(a?.aLaMain).toBe(false);
    expect(a?.emprise).not.toEqual(b?.emprise);
    expect(chevauchements(els)).toEqual([]);
  });

  it('deux éléments déplacés à la main au même endroit se chevauchent ; pas sur deux étages différents', () => {
    const memeCase = disposerPlan(noeuds, planSans([
      { noeudId: 'a', etageId: 'rdc', x_m: 40, y_m: 40 },
      { noeudId: 'b', etageId: 'rdc', x_m: 40, y_m: 40 },
    ]));
    expect(chevauchements(memeCase)).toEqual([{ etageId: 'rdc', a: 'a', b: 'b' }]);
    const deuxEtages = disposerPlan(noeuds, planSans([
      { noeudId: 'a', etageId: 'rdc', x_m: 40, y_m: 40 },
      { noeudId: 'b', etageId: 'e1', x_m: 40, y_m: 40 },
    ]));
    expect(chevauchements(deuxEtages)).toEqual([]);
  });
});

describe('fondations', () => {
  it('compte les fondations sous les bâtiments et le rectangle qui les contient', () => {
    const noeuds = [
      noeud('a', 'machine', 0, 0),
      noeud('r', 'repartiteur', 300, 0),
      noeud('b', 'machine', 600, 0),
      noeud('c', 'machine', 0, 300),
      noeud('e', 'entree_usine', -300, 0),
    ];
    const els = disposerPlan(noeuds, planSans());
    const [rdc, e1] = fondations(els, planSans().etages);
    // Repère (0), a (8), r (16), b (24) sur la première rangée ; c sous a.
    // Fondations : colonnes 0 (repère seul, non compté)… a en 1, r en 2, b en 3 ; c en 1 sur la rangée 1.
    expect(rdc.occupees).toBe(4);
    expect(rdc.rectangle).toEqual({ x: 1, y: 0, colonnes: 3, rangees: 2 });
    expect(e1).toEqual({ etageId: 'e1', occupees: 0, rectangle: null });
  });
});

describe('altitudes des étages', () => {
  it('cumule les hauteurs des étages du dessous', () => {
    const etages = [
      { id: 'a', nom: 'A', hauteur_m: 4 },
      { id: 'b', nom: 'B', hauteur_m: 6.5 },
      { id: 'c', nom: 'C', hauteur_m: 4 },
    ];
    expect(altitudes(etages)).toEqual([0, 4, 10.5]);
  });
});

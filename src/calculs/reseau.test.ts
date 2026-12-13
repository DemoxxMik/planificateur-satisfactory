import { describe, expect, it } from 'vitest';
import { calculerDebits, partagerEquitablement, type LienReseau, type NoeudReseau } from './reseau';
import { debitsDuSchema, utilisationGisements } from './schema';
import type { LienUsine, NoeudUsine } from '../etat/types';

// Petits constructeurs pour écrire les réseaux de test lisiblement.
const lien = (id: string, source: string, target: string, capacite: number, s = 's-convoyeur-0', t = 'e-convoyeur-0'): LienReseau => ({
  id, source, sourceBranchement: s, target, targetBranchement: t, capacite,
});
const foreuse = (id: string, debit: number, objet = 'Desc_OreIron_C'): NoeudReseau => ({ id, genre: 'extracteur', objet, debit });
const conteneur = (id: string): NoeudReseau => ({ id, genre: 'stockage' });
const passage = (id: string): NoeudReseau => ({ id, genre: 'passage' });
const total = (r: ReturnType<typeof calculerDebits>, id: string) => r.liens[id].total;

describe('partagerEquitablement', () => {
  it('parts égales, et le surplus d’un destinataire limité va aux autres', () => {
    expect(partagerEquitablement(120, [Infinity, Infinity, Infinity])).toEqual([40, 40, 40]);
    expect(partagerEquitablement(240, [60, Infinity, Infinity])).toEqual([60, 90, 90]);
    expect(partagerEquitablement(100, [10, 20, 30])).toEqual([10, 20, 30]);
  });
});

describe('calculerDebits', () => {
  it('chaîne simple : foreuse → fonderie → conteneur, la fonderie ne prend que sa recette', () => {
    // Foreuse Mk.1 sur fer normal (60 /min), fonderie à 100 % (30 minerais → 30 lingots).
    const r = calculerDebits(
      [
        foreuse('f', 60),
        { id: 'm', genre: 'machine', besoins: { Desc_OreIron_C: 30 }, produits: [{ branchement: 's-convoyeur-0', objet: 'Desc_IronIngot_C', debit: 30 }] },
        conteneur('c'),
      ],
      [lien('l1', 'f', 'm', 120), lien('l2', 'm', 'c', 120)],
    );
    expect(total(r, 'l1')).toBeCloseTo(30);
    expect(r.liens.l2.debit).toEqual({ Desc_IronIngot_C: 30 });
    expect(r.liens.l1.sature).toBe(false);
    expect(r.stable).toBe(true);
  });

  it('répartiteur vers 3 sorties : parts égales', () => {
    const r = calculerDebits(
      [foreuse('f', 120), passage('rep'), conteneur('a'), conteneur('b'), conteneur('c')],
      [
        lien('in', 'f', 'rep', 270),
        lien('la', 'rep', 'a', 270, 's-convoyeur-0'),
        lien('lb', 'rep', 'b', 270, 's-convoyeur-1'),
        lien('lc', 'rep', 'c', 270, 's-convoyeur-2'),
      ],
    );
    expect(total(r, 'la')).toBeCloseTo(40);
    expect(total(r, 'lb')).toBeCloseTo(40);
    expect(total(r, 'lc')).toBeCloseTo(40);
  });

  it('répartiteur dont une sortie est limitée : le surplus va aux autres', () => {
    // 240 /min ; la sortie A est un convoyeur Mk.1 (60) : 60 / 90 / 90.
    const r = calculerDebits(
      [foreuse('f', 240), passage('rep'), conteneur('a'), conteneur('b'), conteneur('c')],
      [
        lien('in', 'f', 'rep', 270),
        lien('la', 'rep', 'a', 60, 's-convoyeur-0'),
        lien('lb', 'rep', 'b', 270, 's-convoyeur-1'),
        lien('lc', 'rep', 'c', 270, 's-convoyeur-2'),
      ],
    );
    expect(total(r, 'la')).toBeCloseTo(60);
    expect(total(r, 'lb')).toBeCloseTo(90);
    expect(total(r, 'lc')).toBeCloseTo(90);
    expect(r.liens.la.sature).toBe(true);
    expect(r.liens.lb.sature).toBe(false);
  });

  it('répartiteur dont une sortie va vers une machine qui prend peu', () => {
    const r = calculerDebits(
      [
        foreuse('f', 120),
        passage('rep'),
        { id: 'm', genre: 'machine', besoins: { Desc_OreIron_C: 30 }, produits: [{ branchement: 's-convoyeur-0', objet: 'Desc_IronIngot_C', debit: 30 }] },
        conteneur('sortie-m'),
        conteneur('b'),
      ],
      [
        lien('in', 'f', 'rep', 270),
        lien('lm', 'rep', 'm', 270, 's-convoyeur-0'),
        lien('lb', 'rep', 'b', 270, 's-convoyeur-1'),
        lien('lsm', 'm', 'sortie-m', 270),
      ],
    );
    expect(total(r, 'lm')).toBeCloseTo(30);
    expect(total(r, 'lb')).toBeCloseTo(90);
  });

  it('groupeur : additionne ses entrées et garde le détail des objets', () => {
    const r = calculerDebits(
      [foreuse('fer', 60), foreuse('cuivre', 60, 'Desc_OreCopper_C'), passage('g'), conteneur('c')],
      [
        lien('l1', 'fer', 'g', 120, 's-convoyeur-0', 'e-convoyeur-0'),
        lien('l2', 'cuivre', 'g', 120, 's-convoyeur-0', 'e-convoyeur-1'),
        lien('out', 'g', 'c', 270),
      ],
    );
    expect(total(r, 'out')).toBeCloseTo(120);
    expect(r.liens.out.debit.Desc_OreIron_C).toBeCloseTo(60);
    expect(r.liens.out.debit.Desc_OreCopper_C).toBeCloseTo(60);
  });

  it('groupeur dont la sortie est limitée : les entrées sont servies à parts égales', () => {
    const r = calculerDebits(
      [foreuse('a', 120), foreuse('b', 120), passage('g'), conteneur('c')],
      [
        lien('l1', 'a', 'g', 270, 's-convoyeur-0', 'e-convoyeur-0'),
        lien('l2', 'b', 'g', 270, 's-convoyeur-0', 'e-convoyeur-1'),
        lien('out', 'g', 'c', 120),
      ],
    );
    expect(total(r, 'out')).toBeCloseTo(120);
    expect(total(r, 'l1')).toBeCloseTo(60);
    expect(total(r, 'l2')).toBeCloseTo(60);
    expect(r.liens.out.sature).toBe(true);
  });

  it('lien saturé : foreuse à 240 /min sur un convoyeur Mk.1 vers un conteneur', () => {
    const r = calculerDebits([foreuse('f', 240), conteneur('c')], [lien('l', 'f', 'c', 60)]);
    expect(total(r, 'l')).toBeCloseTo(60);
    expect(r.liens.l.sature).toBe(true);
    expect(r.liens.l.offre).toBeCloseTo(240);
  });

  it('pas saturé si l’aval ne demande pas plus que la capacité', () => {
    const r = calculerDebits(
      [
        foreuse('f', 240),
        { id: 'm', genre: 'machine', besoins: { Desc_OreIron_C: 30 }, produits: [{ branchement: 's-convoyeur-0', objet: 'Desc_IronIngot_C', debit: 30 }] },
        conteneur('c'),
      ],
      [lien('l', 'f', 'm', 60), lien('l2', 'm', 'c', 60)],
    );
    expect(total(r, 'l')).toBeCloseTo(30);
    expect(r.liens.l.sature).toBe(false);
  });

  it('machine dont une sortie n’est pas branchée : elle s’arrête (comme en jeu)', () => {
    const raffinerie: NoeudReseau = {
      id: 'raf',
      genre: 'machine',
      besoins: { Desc_LiquidOil_C: 30 },
      produits: [
        { branchement: 's-convoyeur-0', objet: 'Desc_Plastic_C', debit: 20 },
        { branchement: 's-tuyau-0', objet: 'Desc_HeavyOilResidue_C', debit: 10 },
      ],
    };
    const r = calculerDebits(
      [foreuse('p', 120, 'Desc_LiquidOil_C'), raffinerie, conteneur('c')],
      [lien('pet', 'p', 'raf', 300, 's-tuyau-0', 'e-tuyau-0'), lien('pla', 'raf', 'c', 60)],
    );
    expect(total(r, 'pla')).toBeCloseTo(0);
    expect(total(r, 'pet')).toBeCloseTo(0);
  });

  it('assembleuse qui manque d’un ingrédient : ne prend que la part utile de l’autre', () => {
    // Besoin : 30 plaques + 60 vis ; seulement 30 vis arrivent → 50 % → 15 plaques prises.
    const r = calculerDebits(
      [
        foreuse('plaques', 100, 'Desc_IronPlate_C'),
        foreuse('vis', 30, 'Desc_IronScrew_C'),
        { id: 'a', genre: 'machine', besoins: { Desc_IronPlate_C: 30, Desc_IronScrew_C: 60 }, produits: [{ branchement: 's-convoyeur-0', objet: 'Desc_IronPlateReinforced_C', debit: 5 }] },
        conteneur('c'),
      ],
      [
        lien('lp', 'plaques', 'a', 270, 's-convoyeur-0', 'e-convoyeur-0'),
        lien('lv', 'vis', 'a', 270, 's-convoyeur-0', 'e-convoyeur-1'),
        lien('out', 'a', 'c', 270),
      ],
    );
    expect(total(r, 'lv')).toBeCloseTo(30);
    expect(total(r, 'lp')).toBeCloseTo(15);
    expect(total(r, 'out')).toBeCloseTo(2.5);
  });

  it('une machine ne prend pas un objet hors de sa recette', () => {
    const r = calculerDebits(
      [
        foreuse('f', 60, 'Desc_OreCopper_C'),
        { id: 'm', genre: 'machine', besoins: { Desc_OreIron_C: 30 }, produits: [{ branchement: 's-convoyeur-0', objet: 'Desc_IronIngot_C', debit: 30 }] },
        conteneur('c'),
      ],
      [lien('l', 'f', 'm', 60), lien('l2', 'm', 'c', 60)],
    );
    expect(total(r, 'l')).toBeCloseTo(0);
  });

  it('machines qui sortent par des répartiteurs et des groupeurs : le résultat ne dépend pas de l’ordre des nœuds', () => {
    // Foreuse → répartiteur → 2 machines → groupeurs → assembleuse (2 ingrédients) → groupeur → conteneur.
    // Avant la correction, selon l'ordre de pose, une machine qui sortait sur un répartiteur ou un groupeur
    // ne démarrait jamais et toute la chaîne restait à 0.
    const noeuds: NoeudReseau[] = [
      foreuse('f', 60),
      passage('r'),
      { id: 'mA', genre: 'machine', besoins: { Desc_OreIron_C: 30 }, produits: [{ branchement: 's-convoyeur-0', objet: 'A', debit: 30 }] },
      { id: 'mB', genre: 'machine', besoins: { Desc_OreIron_C: 30 }, produits: [{ branchement: 's-convoyeur-0', objet: 'B', debit: 60 }] },
      passage('gA'),
      passage('gB'),
      { id: 'asm', genre: 'machine', besoins: { A: 30, B: 60 }, produits: [{ branchement: 's-convoyeur-0', objet: 'P', debit: 5 }] },
      passage('gP'),
      conteneur('c'),
    ];
    const liens = [
      lien('l1', 'f', 'r', 120),
      lien('l2', 'r', 'mA', 120, 's-convoyeur-0'),
      lien('l3', 'r', 'mB', 120, 's-convoyeur-1'),
      lien('l4', 'mA', 'gA', 120),
      lien('l5', 'mB', 'gB', 120),
      lien('l6', 'gA', 'asm', 120, 's-convoyeur-0', 'e-convoyeur-0'),
      lien('l7', 'gB', 'asm', 120, 's-convoyeur-0', 'e-convoyeur-1'),
      lien('l8', 'asm', 'gP', 120),
      lien('l9', 'gP', 'c', 120),
    ];
    const ordres = [noeuds, [...noeuds].reverse(), [...noeuds.slice(4), ...noeuds.slice(0, 4)], [...noeuds].sort((a, b) => a.id.localeCompare(b.id))];
    for (const ordre of ordres) {
      const r = calculerDebits(ordre, liens);
      const ici = ordre.map((n) => n.id).join(',');
      expect(total(r, 'l1'), ici).toBeCloseTo(60);
      expect(total(r, 'l6'), ici).toBeCloseTo(30);
      expect(total(r, 'l7'), ici).toBeCloseTo(60);
      expect(total(r, 'l9'), ici).toBeCloseTo(5);
    }
  });

  it('lien qui bride sans que l’aval le montre : signalé saturé quand même', () => {
    // Foreuse 90 /min sur un Mk.1 (60) → fonderie → assembleuse qui a aussi besoin de vis, et les vis arrivent
    // d'une autre foreuse. L'assembleuse, à court de lingots, prend moins de vis : tout se cale sur 60,
    // l'aval ne « demande » jamais plus que 60, mais élargir le premier lien ferait passer plus.
    const noeuds: NoeudReseau[] = [
      foreuse('f', 90),
      { id: 'fo', genre: 'machine', besoins: { Desc_OreIron_C: 90 }, produits: [{ branchement: 's-convoyeur-0', objet: 'L', debit: 90 }] },
      foreuse('v', 90, 'V'),
      { id: 'asm', genre: 'machine', besoins: { L: 90, V: 90 }, produits: [{ branchement: 's-convoyeur-0', objet: 'P', debit: 10 }] },
      conteneur('c'),
    ];
    const r = calculerDebits(noeuds, [
      lien('l1', 'f', 'fo', 60),
      lien('l2', 'fo', 'asm', 120, 's-convoyeur-0', 'e-convoyeur-0'),
      lien('l3', 'v', 'asm', 120, 's-convoyeur-0', 'e-convoyeur-1'),
      lien('l4', 'asm', 'c', 120),
    ]);
    expect(total(r, 'l1')).toBeCloseTo(60);
    expect(r.liens.l1.sature).toBe(true);
    // Le lien des vis porte moins que sa capacité : pas saturé.
    expect(r.liens.l3.sature).toBe(false);
  });

  it('boucle : se termine sans planter', () => {
    // Répartiteur dont une sortie revient dans un groupeur en amont.
    const r = calculerDebits(
      [foreuse('f', 60), passage('g'), passage('rep'), conteneur('c')],
      [
        lien('a', 'f', 'g', 120, 's-convoyeur-0', 'e-convoyeur-0'),
        lien('b', 'g', 'rep', 120),
        lien('retour', 'rep', 'g', 120, 's-convoyeur-0', 'e-convoyeur-1'),
        lien('sortie', 'rep', 'c', 120, 's-convoyeur-1'),
      ],
    );
    expect(total(r, 'sortie')).toBeGreaterThan(0);
    expect(total(r, 'sortie')).toBeLessThanOrEqual(60 + 1e-6);
  });
});

describe('debitsDuSchema (données du jeu)', () => {
  it('foreuse Mk.2 sur fer pur → constructeur plaque de fer → conteneur, convoyeurs Mk.1', () => {
    const noeuds: NoeudUsine[] = [
      { id: 'f', type: 'extracteur', position: { x: 0, y: 0 }, data: { elementId: 'Build_MinerMk2_C', ressource: 'Desc_OreIron_C', purete: 'pur' } },
      { id: 'fon', type: 'machine', position: { x: 0, y: 0 }, data: { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' } },
      { id: 'c', type: 'conteneur', position: { x: 0, y: 0 }, data: { elementId: 'Build_StorageContainerMk1_C' } },
    ];
    const liens: LienUsine[] = [
      { id: 'l1', source: 'f', sourceHandle: 's-convoyeur-0', target: 'fon', targetHandle: 'e-convoyeur-0', data: { type: 'convoyeur', niveau: 1 } },
      { id: 'l2', source: 'fon', sourceHandle: 's-convoyeur-0', target: 'c', targetHandle: 'e-convoyeur-0', data: { type: 'convoyeur', niveau: 1 } },
    ];
    const r = debitsDuSchema(noeuds, liens);
    expect(r.liens.l1.total).toBeCloseTo(30);
    expect(r.liens.l1.sature).toBe(false);
    expect(r.liens.l2.debit).toEqual({ Desc_IronIngot_C: 30 });
    // Foreuse Mk.2 sur fer pur : 240 /min possibles, la fonderie n'en prend que 30.
    expect(utilisationGisements(noeuds, liens, r)).toEqual([{ objet: 'Desc_OreIron_C', possible: 240, utilise: 30 }]);
  });
});

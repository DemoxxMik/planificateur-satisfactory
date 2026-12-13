import { describe, expect, it } from 'vitest';
import { bornerHorloge, debitExtracteur, debitsMachine, horlogePourDebit } from './debits';
import { objetsParBranchement } from './branchements';
import { estFluide, multiplicateurPurete, recettesDeMachine, trouverElement, trouverRecette } from '../data/donnees';

describe('debitsMachine', () => {
  const plaque = trouverRecette('Recipe_IronPlate_C')!;

  it('plaque de fer à 100 % : 30 lingots → 20 plaques', () => {
    expect(debitsMachine(plaque, 1)).toEqual({
      entrees: [{ objet: 'Desc_IronIngot_C', par_min: 30 }],
      sorties: [{ objet: 'Desc_IronPlate_C', par_min: 20 }],
    });
  });

  it('plaque de fer à 50 % : 15 lingots → 10 plaques', () => {
    const d = debitsMachine(plaque, 0.5);
    expect(d.entrees[0].par_min).toBe(15);
    expect(d.sorties[0].par_min).toBe(10);
  });

  it('plaque de fer à 250 %', () => {
    expect(debitsMachine(plaque, 2.5).sorties[0].par_min).toBe(50);
  });
});

describe('debitExtracteur', () => {
  it('foreuse Mk.2 sur fer pur à 100 % : 240 /min', () => {
    const mk2 = trouverElement('Build_MinerMk2_C')!;
    expect(debitExtracteur(mk2.debitNormal!, multiplicateurPurete('pur'), 1)).toBe(240);
  });

  it('foreuse Mk.1 sur gisement impur à 50 % : 15 /min', () => {
    expect(debitExtracteur(60, multiplicateurPurete('impur'), 0.5)).toBe(15);
  });
});

describe('bornerHorloge', () => {
  it('reste entre 1 % et 250 %', () => {
    expect(bornerHorloge(0)).toBe(0.01);
    expect(bornerHorloge(3)).toBe(2.5);
    expect(bornerHorloge(1.2)).toBe(1.2);
    expect(bornerHorloge(Number.NaN)).toBe(1);
  });
});

describe('recettesDeMachine', () => {
  it('exclut les alternatives et les événements', () => {
    const recettes = recettesDeMachine('Build_ConstructorMk1_C');
    expect(recettes.map((r) => r.id)).toContain('Recipe_IronPlate_C');
    expect(recettes.some((r) => r.alternative || r.evenement)).toBe(false);
    expect(recettes.every((r) => r.machine === 'Build_ConstructorMk1_C')).toBe(true);
  });
});

describe('objetsParBranchement', () => {
  it('met les solides sur les convoyeurs et les fluides sur les tuyaux', () => {
    const plastique = trouverRecette('Recipe_Plastic_C')!;
    const b = objetsParBranchement(debitsMachine(plastique, 1), estFluide);
    expect(b['e-tuyau-0'].objet).toBe('Desc_LiquidOil_C');
    expect(b['s-convoyeur-0'].objet).toBe('Desc_Plastic_C');
    expect(b['s-tuyau-0'].objet).toBe('Desc_HeavyOilResidue_C');
    expect(b['e-convoyeur-0']).toBeUndefined();
  });
});

describe('horlogePourDebit', () => {
  it('plaque de fer : 10 /min voulus sur 20 à 100 % → 50 %', () => {
    expect(horlogePourDebit(10, 20)).toBe(0.5);
  });

  it('foreuse Mk.1 normale : 45 /min voulus → 75 %', () => {
    expect(horlogePourDebit(45, 60)).toBe(0.75);
  });

  it('borne à 250 % et 1 %', () => {
    expect(horlogePourDebit(1000, 20)).toBe(2.5);
    expect(horlogePourDebit(0, 20)).toBe(0.01);
  });

  it('retour à l’aller : débit obtenu = débit voulu', () => {
    const h = horlogePourDebit(7, 30);
    expect(30 * h).toBeCloseTo(7, 10);
  });

  it('débit à 100 % nul : horloge inchangée à 100 %', () => {
    expect(horlogePourDebit(10, 0)).toBe(1);
  });
});

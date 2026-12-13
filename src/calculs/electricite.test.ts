import { describe, expect, it } from 'vitest';
import { electriciteConsommee, fonctionnementGenerateur, puissanceAHorloge } from './electricite';
import { carburantDeGenerateur, trouverElement, trouverRecette } from '../data/donnees';

const constructeur = trouverElement('Build_ConstructorMk1_C')!;
const batiment = { electricite_MW: constructeur.electricite_MW!, exposant_horloge: constructeur.exposant_horloge! };

describe('electriciteConsommee', () => {
  it('constructeur à 100 % : 4 MW', () => {
    expect(electriciteConsommee(batiment, 1)).toEqual({ moyenne: 4, min: 4, max: 4 });
  });

  it('constructeur à 250 % : 4 × 2,5 ^ 1,3219 ≈ 13,4 MW', () => {
    const e = electriciteConsommee(batiment, 2.5);
    expect(e.moyenne).toBeCloseTo(4 * 2.5 ** 1.3219, 10);
    expect(e.moyenne).toBeCloseTo(13.4, 1);
    expect(e.min).toBe(e.moyenne);
  });

  it('constructeur à 50 % : moins de la moitié de l’électricité', () => {
    expect(electriciteConsommee(batiment, 0.5).moyenne).toBeCloseTo(4 * 0.5 ** 1.3219, 10);
  });

  it('puissance variable : moyenne (min + max) / 2 et plage', () => {
    const plutonium = trouverRecette('Recipe_Plutonium_C')!;
    const accelerateur = trouverElement(plutonium.machine)!;
    const b = { electricite_MW: accelerateur.electricite_MW!, exposant_horloge: accelerateur.exposant_horloge! };
    expect(electriciteConsommee(b, 1, plutonium.electricite_variable_MW)).toEqual({ moyenne: 500, min: 250, max: 750 });
    const e = electriciteConsommee(b, 2, plutonium.electricite_variable_MW);
    expect(e.min).toBeCloseTo(250 * 2 ** 1.3219, 8);
    expect(e.moyenne).toBeCloseTo((e.min + e.max) / 2, 8);
  });

  it('horloge hors limites ramenée entre 1 % et 250 %', () => {
    expect(puissanceAHorloge(4, 1.3219, 9)).toBeCloseTo(puissanceAHorloge(4, 1.3219, 2.5), 10);
  });
});

describe('fonctionnementGenerateur', () => {
  const charbon = trouverElement('Build_GeneratorCoal_C')!;

  it('générateur à charbon à 100 % : 15 charbon + 45 m³ d’eau → 75 MW', () => {
    const f = fonctionnementGenerateur(carburantDeGenerateur(charbon.id, 'Desc_Coal_C')!, charbon.production_MW!, 1);
    expect(f).toEqual({
      entrees: [
        { objet: 'Desc_Coal_C', par_min: 15 },
        { objet: 'Desc_Water_C', par_min: 45 },
      ],
      sorties: [],
      productionMW: 75,
    });
  });

  it('générateur à charbon à 50 % : tout est divisé par deux', () => {
    const f = fonctionnementGenerateur(carburantDeGenerateur(charbon.id, 'Desc_Coal_C')!, charbon.production_MW!, 0.5);
    expect(f.entrees.map((e) => e.par_min)).toEqual([7.5, 22.5]);
    expect(f.productionMW).toBe(37.5);
  });

  it('centrale nucléaire : rejette des déchets', () => {
    const centrale = trouverElement('Build_GeneratorNuclear_C')!;
    const f = fonctionnementGenerateur(
      carburantDeGenerateur(centrale.id, 'Desc_NuclearFuelRod_C')!,
      centrale.production_MW!,
      1,
    );
    expect(f.sorties).toEqual([{ objet: 'Desc_NuclearWaste_C', par_min: 10 }]);
    expect(f.productionMW).toBe(2500);
  });

  it('carburant que le générateur n’accepte pas : introuvable', () => {
    expect(carburantDeGenerateur(charbon.id, 'Desc_LiquidFuel_C')).toBeUndefined();
  });
});

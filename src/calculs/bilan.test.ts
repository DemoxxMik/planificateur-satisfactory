import { describe, expect, it } from 'vitest';
import { bilanUsine } from './bilan';
import { fonctionnementNoeud } from './fonctionnement';
import type { DonneesNoeud } from '../etat/types';

describe('fonctionnementNoeud', () => {
  it('machine sans recette, générateur sans carburant : ne font rien', () => {
    for (const data of [{ elementId: 'Build_ConstructorMk1_C' }, { elementId: 'Build_GeneratorCoal_C' }]) {
      const f = fonctionnementNoeud(data);
      expect(f.entrees).toEqual([]);
      expect(f.electricite.moyenne).toBe(0);
      expect(f.productionMW).toBe(0);
    }
  });

  it('foreuse Mk.1 sur fer normal : 60 /min extraits, 5 MW', () => {
    const f = fonctionnementNoeud({ elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal' });
    expect(f.extrait).toEqual([{ objet: 'Desc_OreIron_C', par_min: 60 }]);
    expect(f.sorties).toEqual(f.extrait);
    expect(f.electricite.moyenne).toBe(5);
  });
});

describe('bilanUsine', () => {
  // Foreuse Mk.1 (fer normal, 60 /min) → 2 fonderies (lingots, 30 → 30) → 3 constructeurs (plaques, 30 → 20),
  // un générateur à charbon et une pompe à eau à 37,5 % (45 m³/min).
  const usine: DonneesNoeud[] = [
    { elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal' },
    { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' },
    { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' },
    { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C' },
    { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C' },
    { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C', horloge: 0 /* ramené à 1 % */ },
    { elementId: 'Build_GeneratorCoal_C', carburant: 'Desc_Coal_C' },
    { elementId: 'Build_WaterPump_C', horloge: 0.375 },
    { elementId: 'Build_ConveyorAttachmentSplitter_C' },
  ];
  const bilan = bilanUsine(usine.map(fonctionnementNoeud));
  const ligne = (objet: string) => bilan.objets.find((o) => o.objet === objet)!;

  it('électricité consommée, produite et solde', () => {
    const pompe = 20 * 0.375 ** 1.3219;
    const petitConstructeur = 4 * 0.01 ** 1.3219;
    const consommee = 5 + 4 + 4 + 4 + 4 + petitConstructeur + pompe;
    expect(bilan.electricite.consommee).toBeCloseTo(consommee, 10);
    expect(bilan.electricite.consommeeMin).toBeCloseTo(consommee, 10);
    expect(bilan.electricite.produite).toBe(75);
    expect(bilan.electricite.solde).toBeCloseTo(75 - consommee, 10);
  });

  it('ressources brutes extraites', () => {
    expect(bilan.extrait).toEqual([
      { objet: 'Desc_OreIron_C', par_min: 60 },
      { objet: 'Desc_Water_C', par_min: 45 },
    ]);
  });

  it('consommé, produit et solde par objet', () => {
    expect(ligne('Desc_OreIron_C')).toEqual({ objet: 'Desc_OreIron_C', consomme: 60, produit: 60, recu: 0, envoye: 0, solde: 0 });
    expect(ligne('Desc_IronIngot_C').consomme).toBeCloseTo(60.3, 10);
    expect(ligne('Desc_IronIngot_C').solde).toBeCloseTo(-0.3, 10);
    expect(ligne('Desc_IronPlate_C').produit).toBeCloseTo(40.2, 10);
    expect(ligne('Desc_Water_C').solde).toBe(0);
    expect(ligne('Desc_Coal_C')).toEqual({ objet: 'Desc_Coal_C', consomme: 15, produit: 0, recu: 0, envoye: 0, solde: -15 });
  });

  it('usine vide', () => {
    const vide = bilanUsine([]);
    expect(vide.electricite).toEqual({ consommee: 0, consommeeMin: 0, consommeeMax: 0, produite: 0, solde: 0 });
    expect(vide.objets).toEqual([]);
  });
});

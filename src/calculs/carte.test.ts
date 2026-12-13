import { describe, expect, it } from 'vitest';
import { bilanGlobal, resumeUsine, verifierLiaison, type Liaison } from './carte';
import { ID_ENTREE_USINE, ID_SORTIE_USINE } from '../data/donnees';
import type { DonneesNoeud, NoeudUsine } from '../etat/types';

let y = 0;
const noeud = (id: string, data: DonneesNoeud): NoeudUsine => ({
  id,
  type: 'machine',
  position: { x: 0, y: y++ },
  data,
});
const entree = (id: string, objet: string, debit: number, typeLien: 'convoyeur' | 'tuyau' = 'convoyeur') =>
  noeud(id, { elementId: ID_ENTREE_USINE, objet, debit, typeLien });
const sortie = (id: string, objet: string, debit: number, typeLien: 'convoyeur' | 'tuyau' = 'convoyeur') =>
  noeud(id, { elementId: ID_SORTIE_USINE, objet, debit, typeLien });

const LINGOT = 'Desc_IronIngot_C';
const PLAQUE = 'Desc_IronPlate_C';

// Usine A : foreuse Mk.1 sur fer normal (60 minerai) → 2 fonderies (60 lingots) → sortie de 60 lingots.
const usineA = resumeUsine('A', 'Fer', [
  noeud('foreuse', { elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal' }),
  noeud('f1', { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' }),
  noeud('f2', { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' }),
  sortie('sA', LINGOT, 60),
]);

// Usine B : entrée de 60 lingots → 2 constructeurs (60 lingots → 40 plaques) → sortie de 40 plaques.
const usineB = resumeUsine('B', 'Plaques', [
  entree('eB', LINGOT, 60),
  noeud('c1', { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C' }),
  noeud('c2', { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C' }),
  sortie('sB', PLAQUE, 40),
]);

const AversB: Liaison = { id: 'l1', source: 'A', sortie: 'sA', cible: 'B', entree: 'eB' };

describe('resumeUsine', () => {
  it('liste les entrées et les sorties d’usine', () => {
    expect(usineB.entrees).toEqual([{ id: 'eB', objet: LINGOT, debit: 60, type: 'convoyeur' }]);
    expect(usineB.sorties).toEqual([{ id: 'sB', objet: PLAQUE, debit: 40, type: 'convoyeur' }]);
  });

  it('le bilan de l’usine compte le reçu et l’envoyé', () => {
    const lingots = usineB.bilan.objets.find((o) => o.objet === LINGOT)!;
    expect(lingots).toEqual({ objet: LINGOT, consomme: 60, produit: 0, recu: 60, envoye: 0, solde: 0 });
  });
});

describe('verifierLiaison', () => {
  const autre = resumeUsine('C', 'Tuyaux', [entree('eC', 'Desc_Water_C', 100, 'tuyau'), entree('eC2', PLAQUE, 10)]);
  const usines = [usineA, usineB, autre];

  it('sortie vers une entrée du même objet : permise', () => {
    expect(verifierLiaison(usines, [], AversB)).toBeNull();
  });

  it('objets différents : refusée', () => {
    expect(verifierLiaison(usines, [], { source: 'A', sortie: 'sA', cible: 'C', entree: 'eC2' })).toMatch(/même objet/);
  });

  it('convoyeur vers tuyau : refusée', () => {
    const eau = resumeUsine('D', 'Eau', [sortie('sD', 'Desc_Water_C', 100, 'convoyeur')]);
    expect(verifierLiaison([...usines, eau], [], { source: 'D', sortie: 'sD', cible: 'C', entree: 'eC' })).toMatch(
      /tuyau/,
    );
  });

  it('une seule liaison par entrée et par sortie', () => {
    const A2 = resumeUsine('A2', 'Fer 2', [sortie('sA2', LINGOT, 30)]);
    expect(verifierLiaison([...usines, A2], [AversB], { source: 'A2', sortie: 'sA2', cible: 'B', entree: 'eB' })).toMatch(
      /entrée est déjà reliée/,
    );
  });

  it('une usine ne se relie pas à elle-même', () => {
    expect(verifierLiaison(usines, [], { source: 'B', sortie: 'sB', cible: 'B', entree: 'eB' })).toMatch(/elle-même/);
  });
});

describe('bilanGlobal', () => {
  it('deux usines reliées qui s’équilibrent : seul le produit final est en surplus', () => {
    const b = bilanGlobal([usineA, usineB], [AversB]);
    expect(b.manques).toEqual([]);
    expect(b.surplus).toEqual([{ usine: 'B', objet: PLAQUE, quantite: 40, cause: 'sortie_non_reliee' }]);
    expect(b.objets).toEqual([{ objet: PLAQUE, manque: 0, surplus: 40 }]);
    expect(b.liaisons[0]).toMatchObject({ refus: null, objet: LINGOT, envoye: 60, attendu: 60 });
  });

  it('sans la liaison : l’entrée de B manque, la sortie de A est en surplus', () => {
    const b = bilanGlobal([usineA, usineB], []);
    expect(b.manques).toEqual([{ usine: 'B', objet: LINGOT, quantite: 60, cause: 'entree_non_reliee' }]);
    expect(b.surplus).toContainEqual({ usine: 'A', objet: LINGOT, quantite: 60, cause: 'sortie_non_reliee' });
    expect(b.objets.find((o) => o.objet === LINGOT)).toEqual({ objet: LINGOT, manque: 60, surplus: 60 });
  });

  it('liaison insuffisante : la sortie envoie moins que l’entrée n’attend', () => {
    const petiteA = resumeUsine('A', 'Fer', [
      noeud('foreuse', { elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal', horloge: 0.5 }),
      noeud('f1', { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' }),
      sortie('sA', LINGOT, 30),
    ]);
    const b = bilanGlobal([petiteA, usineB], [AversB]);
    expect(b.manques).toEqual([{ usine: 'B', objet: LINGOT, quantite: 30, cause: 'liaison_insuffisante' }]);
  });

  it('liaison excédentaire : la sortie envoie plus que l’entrée n’attend', () => {
    const petiteB = resumeUsine('B', 'Plaques', [
      entree('eB', LINGOT, 30),
      noeud('c1', { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C' }),
      sortie('sB', PLAQUE, 20),
    ]);
    const b = bilanGlobal([usineA, petiteB], [AversB]);
    expect(b.manques).toEqual([]);
    expect(b.surplus).toContainEqual({ usine: 'A', objet: LINGOT, quantite: 30, cause: 'liaison_excedentaire' });
  });

  it('manque interne : l’usine envoie plus qu’elle ne produit', () => {
    const trompeuse = resumeUsine('A', 'Fer', [
      noeud('foreuse', { elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal' }),
      noeud('f1', { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' }),
      noeud('f2', { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' }),
      sortie('sA', LINGOT, 80),
    ]);
    const b = bilanGlobal([trompeuse, usineB], [AversB]);
    expect(b.manques).toEqual([{ usine: 'A', objet: LINGOT, quantite: 20, cause: 'manque_interne' }]);
    expect(b.surplus).toContainEqual({ usine: 'A', objet: LINGOT, quantite: 20, cause: 'liaison_excedentaire' });
  });

  it('liaison devenue invalide (objet changé) : ignorée, avec sa raison', () => {
    const autreB = resumeUsine('B', 'Plaques', [entree('eB', PLAQUE, 10)]);
    const b = bilanGlobal([usineA, autreB], [AversB]);
    expect(b.liaisons[0].refus).toMatch(/même objet/);
    expect(b.manques).toContainEqual({ usine: 'B', objet: PLAQUE, quantite: 10, cause: 'entree_non_reliee' });
  });

  it('électricité additionnée sur toutes les usines', () => {
    const b = bilanGlobal([usineA, usineB], [AversB]);
    // Foreuse Mk.1 (5) + 2 fonderies (4 + 4) + 2 constructeurs (4 + 4).
    expect(b.electricite).toEqual({ consommee: 21, produite: 0, solde: -21 });
  });

  it('usines venant de deux joueurs : même calcul', () => {
    const chezLautre = { ...usineB, id: 'X', joueur: 'Camille' };
    const b = bilanGlobal([usineA, chezLautre], [{ ...AversB, cible: 'X' }]);
    expect(b.manques).toEqual([]);
  });

  it('additionne les matériaux de construction de toutes les usines', () => {
    const plan = { etages: [{ id: 'rdc', nom: 'RDC', hauteur_m: 4 }], placements: [] };
    // Un constructeur chacune, sur une fondation de 1 m (5 béton).
    const u1 = resumeUsine('U1', 'Un', [noeud('c1', { elementId: 'Build_ConstructorMk1_C' })], undefined, { liens: [], plan });
    const u2 = resumeUsine('U2', 'Deux', [noeud('c2', { elementId: 'Build_ConstructorMk1_C' })], 'Camille', { liens: [], plan });
    const b = bilanGlobal([u1, u2, usineA], []);
    expect(usineA.materiaux).toEqual([]);
    expect(b.materiaux).toEqual([
      { objet: 'Desc_Cable_C', quantite: 16 },
      { objet: 'Desc_Cement_C', quantite: 10 },
      { objet: 'Desc_IronPlateReinforced_C', quantite: 4 },
    ]);
  });
});

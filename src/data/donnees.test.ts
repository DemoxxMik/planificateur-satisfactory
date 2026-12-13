import { describe, expect, it } from 'vitest';
import {
  listerElements,
  trouverElement,
  ID_JONCTION,
  ressourcesDeGisement,
  multiplicateurPurete,
  tailleElement,
  coutElement,
  coutLien,
  coutsDeCategorie,
  coutConstruction,
  niveauxLien,
  trouverObjet,
  FONDATION_PAR_DEFAUT,
  type CategorieCout,
} from './donnees';

describe('données du jeu', () => {
  it('chaque élément a un nom et des ports positifs', () => {
    for (const e of listerElements()) {
      expect(e.nom.length).toBeGreaterThan(0);
      for (const n of Object.values(e.ports)) expect(n).toBeGreaterThanOrEqual(0);
    }
  });

  it('les identifiants sont uniques', () => {
    const ids = listerElements().map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('respecte le tableau du cahier des charges', () => {
    expect(trouverElement('Build_ConveyorAttachmentSplitter_C')?.famille).toBe('repartiteur');
    expect(trouverElement('Build_ConveyorAttachmentMerger_C')?.famille).toBe('groupeur');
    expect(trouverElement('Build_PipeStorageTank_C')?.famille).toBe('reservoir');
    expect(trouverElement('Build_StorageContainerMk2_C')?.ports.sorties_convoyeur).toBe(2);
    expect(trouverElement('Build_Blender_C')?.ports).toEqual({
      entrees_convoyeur: 2, entrees_tuyau: 2, sorties_convoyeur: 1, sorties_tuyau: 1,
    });
  });

  it('ajoute la jonction de tuyaux', () => {
    expect(trouverElement(ID_JONCTION)?.famille).toBe('jonction');
  });

  it('sépare les ressources solides et fluides', () => {
    expect(ressourcesDeGisement(false).every((o) => !o.fluide)).toBe(true);
    expect(ressourcesDeGisement(true).map((o) => o.id)).toContain('Desc_LiquidOil_C');
    expect(multiplicateurPurete('pur')).toBe(2);
  });

  it('chaque bâtiment du plan au sol a une taille positive, les autres éléments n’en ont pas', () => {
    const placables = ['machine', 'extracteur', 'generateur', 'conteneur', 'reservoir'];
    for (const e of listerElements()) {
      if (!placables.includes(e.famille)) {
        expect(e.taille).toBeUndefined();
        continue;
      }
      expect(e.taille, e.id).toBeDefined();
      expect(e.taille!.largeur_m).toBeGreaterThan(0);
      expect(e.taille!.longueur_m).toBeGreaterThan(0);
      expect(e.taille!.hauteur_m).toBeGreaterThan(0);
    }
    expect(tailleElement('Build_ConstructorMk1_C')).toEqual({ largeur_m: 8, longueur_m: 10, hauteur_m: 6 });
    expect(tailleElement(ID_JONCTION)).toBeUndefined();
  });

  it('chaque élément du schéma a un coût de construction, sauf les entrées / sorties d’usine', () => {
    for (const e of listerElements()) {
      if (e.famille === 'entree_usine' || e.famille === 'sortie_usine') expect(coutElement(e.id)).toBeUndefined();
      else expect(coutElement(e.id), e.id).toBeDefined();
    }
    expect(coutElement(ID_JONCTION)?.categorie).toBe('logistique');
  });

  it('chaque matériau de construction est un objet connu, en quantité positive', () => {
    const categories: CategorieCout[] = ['batiment', 'convoyeur', 'convoyeur_vertical', 'tuyau', 'logistique', 'electricite', 'fondation'];
    for (const cat of categories) {
      expect(coutsDeCategorie(cat).length, cat).toBeGreaterThan(0);
      for (const c of coutsDeCategorie(cat)) {
        expect(c.materiaux.length, c.id).toBeGreaterThan(0);
        for (const m of c.materiaux) {
          expect(trouverObjet(m.objet), m.objet).toBeDefined();
          expect(m.quantite).toBeGreaterThan(0);
        }
        if (c.unite === 'par_longueur') expect(c.metres_par_cout, c.id).toBeGreaterThan(0);
      }
    }
  });

  it('chaque niveau de lien a un coût, droit et vertical', () => {
    for (const type of ['convoyeur', 'tuyau'] as const) {
      for (const n of niveauxLien(type)) {
        expect(coutLien(type, n.niveau, false)?.unite, `${type} ${n.niveau}`).toBe('par_longueur');
        expect(coutLien(type, n.niveau, true)?.unite, `${type} ${n.niveau} vertical`).toBe('par_longueur');
      }
    }
    expect(coutLien('convoyeur', 3, true)?.categorie).toBe('convoyeur_vertical');
    expect(coutLien('tuyau', 2, true)?.id).toBe('Build_PipelineMK2_C');
    expect(coutConstruction(FONDATION_PAR_DEFAUT)?.categorie).toBe('fondation');
  });
});

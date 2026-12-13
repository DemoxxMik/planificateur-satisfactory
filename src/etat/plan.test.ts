import { describe, expect, it } from 'vitest';
import { ajouterAuxMateriaux, ajouterEtage, modifierAjout, modifierEtage, retirerAjout, nettoyerPlan, placer, planVide, remettreCommeSchema, supprimerEtage } from './plan';
import type { NoeudUsine, Placement, PlanUsine } from './types';

const place = (noeudId: string, etageId: string, x_m = 0): Placement => ({ noeudId, etageId, x_m, y_m: 0 });

describe('plan au sol', () => {
  it('un plan neuf a un rez-de-chaussée de 4 m et rien de déplacé à la main', () => {
    const p = planVide();
    expect(p.etages).toHaveLength(1);
    expect(p.etages[0].hauteur_m).toBe(4);
    expect(p.placements).toEqual([]);
  });

  it('un élément n’a qu’un placement ; le remettre comme le schéma l’efface', () => {
    let p = placer(planVide(), place('a', 'etage-1', 0));
    p = placer(p, place('a', 'etage-1', 16));
    expect(p.placements).toEqual([place('a', 'etage-1', 16)]);
    expect(remettreCommeSchema(p, 'a').placements).toEqual([]);
  });

  it('ajoute, renomme et règle la hauteur d’un étage', () => {
    let p = ajouterEtage(planVide(), 'e1');
    expect(p.etages.map((e) => e.id)).toEqual(['etage-1', 'e1']);
    expect(p.etages[1].hauteur_m).toBe(4);
    p = modifierEtage(p, 'e1', { nom: 'Mezzanine', hauteur_m: 8 });
    expect(p.etages[1]).toEqual({ id: 'e1', nom: 'Mezzanine', hauteur_m: 8 });
  });

  it('supprimer un étage remet ses éléments comme le schéma ; le dernier étage reste', () => {
    let p: PlanUsine = ajouterEtage(planVide(), 'e1');
    p = placer(placer(p, place('a', 'etage-1')), place('b', 'e1'));
    p = supprimerEtage(p, 'e1');
    expect(p.etages.map((e) => e.id)).toEqual(['etage-1']);
    expect(p.placements.map((x) => x.noeudId)).toEqual(['a']);
    expect(supprimerEtage(p, 'etage-1')).toBe(p);
  });

  it('retire les placements des nœuds supprimés du schéma', () => {
    const noeuds: NoeudUsine[] = [{ id: 'a', type: 'machine', position: { x: 0, y: 0 }, data: { elementId: 'Build_ConstructorMk1_C' } }];
    const p = placer(placer(planVide(), place('a', 'etage-1')), place('b', 'etage-1'));
    expect(nettoyerPlan(p, noeuds).placements.map((x) => x.noeudId)).toEqual(['a']);
    const propre = nettoyerPlan(p, noeuds);
    expect(nettoyerPlan(propre, noeuds)).toBe(propre);
  });

  it('ajoute, modifie et retire des éléments de construction ajoutés à la main ; ils restent si on supprime un étage', () => {
    let p: PlanUsine = ajouterAuxMateriaux(ajouterEtage(planVide(), 'e1'), { id: 'x', coutId: 'Build_ConveyorPole_C', quantite: 2 });
    p = ajouterAuxMateriaux(p, { id: 'y', coutId: 'Build_PowerLine_C', quantite: 50 });
    p = modifierAjout(p, 'x', 6);
    expect(p.ajouts?.map((a) => [a.id, a.quantite])).toEqual([['x', 6], ['y', 50]]);
    p = supprimerEtage(p, 'e1');
    expect(retirerAjout(p, 'y').ajouts?.map((a) => a.id)).toEqual(['x']);
  });

  it('règle le modèle de fondation et les fondations en plus d’un étage', () => {
    const p = modifierEtage(planVide(), 'etage-1', { fondation: 'Build_Foundation_8x4_01_C', fondationsEnPlus: 5 });
    expect(p.etages[0]).toMatchObject({ fondation: 'Build_Foundation_8x4_01_C', fondationsEnPlus: 5 });
  });
});

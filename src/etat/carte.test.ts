import { beforeEach, describe, expect, it } from 'vitest';
import { exporterUsine } from '../fichiers/format';
import { CARTE_VIDE } from '../fichiers/stockage';
import { useCarte, versLiaison } from './carte';
import { usineVide } from './usine';

const fichier = (nom: string) => JSON.stringify(exporterUsine(usineVide(nom)));

describe('store de la carte', () => {
  beforeEach(() => useCarte.getState().charger(CARTE_VIDE));

  it('lit une liaison depuis les branchements de la carte', () => {
    expect(versLiaison({ id: 'l', source: 'A', sourceHandle: 's:x', target: 'B', targetHandle: 'e:y' })).toEqual({
      id: 'l',
      source: 'A',
      sortie: 'x',
      cible: 'B',
      entree: 'y',
    });
    expect(versLiaison({ source: 'A', sourceHandle: 'e:x', target: 'B', targetHandle: 'e:y' })).toBeNull();
  });

  it('réimporter la même usine du même joueur la remplace, un autre joueur l’ajoute', () => {
    const { importerExterne } = useCarte.getState();
    importerExterne('Camille', fichier('Acier'));
    const id = useCarte.getState().externes[0].id;
    importerExterne('Camille', fichier('Acier'));
    expect(useCarte.getState().externes.map((u) => u.id)).toEqual([id]);
    importerExterne('Sam', fichier('Acier'));
    expect(useCarte.getState().externes.map((u) => u.joueur)).toEqual(['Camille', 'Sam']);
  });

  it('fichier illisible : message, rien d’ajouté', () => {
    useCarte.getState().importerExterne('Camille', '{ abîmé');
    expect(useCarte.getState().externes).toEqual([]);
    expect(useCarte.getState().message).toMatch(/Import impossible/);
  });

  it('accorder pose les usines, retire les disparues et leurs liaisons, et garde les places', () => {
    const etat = useCarte.getState();
    etat.accorder(['A', 'B']);
    etat.relier({ source: 'A', sortie: 'x', cible: 'B', entree: 'y' });
    expect(useCarte.getState().aEnregistrer().liaisons).toHaveLength(1);
    useCarte.getState().accorder(['A']);
    const enregistree = useCarte.getState().aEnregistrer();
    expect(enregistree.liaisons).toEqual([]);
    expect(Object.keys(enregistree.positions)).toContain('A');
  });
});

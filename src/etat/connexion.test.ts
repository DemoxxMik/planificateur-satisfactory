import { describe, expect, it } from 'vitest';
import { idBranchement, lireBranchement, orienterConnexion } from './connexion';
import type { LienUsine } from './types';

const co = (source: string, sourceHandle: string, target: string, targetHandle: string) => ({
  source, sourceHandle, target, targetHandle,
});

describe('identifiants de branchement', () => {
  it('aller-retour', () => {
    expect(lireBranchement(idBranchement('entree', 'tuyau', 2))).toEqual({ sens: 'entree', type: 'tuyau', index: 2 });
    expect(lireBranchement(idBranchement('libre', 'tuyau', 3))).toEqual({ sens: 'libre', type: 'tuyau', index: 3 });
    expect(lireBranchement('n importe quoi')).toBeNull();
    expect(lireBranchement(null)).toBeNull();
  });
});

describe('orienterConnexion', () => {
  it('accepte sortie convoyeur vers entrée convoyeur', () => {
    const c = co('a', 's-convoyeur-0', 'b', 'e-convoyeur-0');
    expect(orienterConnexion(c, [])).toEqual(c);
  });

  it('remet dans le bon sens une connexion tirée depuis une entrée', () => {
    expect(orienterConnexion(co('b', 'e-convoyeur-0', 'a', 's-convoyeur-0'), [])).toEqual(
      co('a', 's-convoyeur-0', 'b', 'e-convoyeur-0'),
    );
  });

  it('refuse convoyeur avec tuyau', () => {
    expect(orienterConnexion(co('a', 's-convoyeur-0', 'b', 'e-tuyau-0'), [])).toBeNull();
  });

  it('refuse sortie avec sortie et entrée avec entrée', () => {
    expect(orienterConnexion(co('a', 's-tuyau-0', 'b', 's-tuyau-0'), [])).toBeNull();
    expect(orienterConnexion(co('a', 'e-tuyau-0', 'b', 'e-tuyau-0'), [])).toBeNull();
  });

  it('refuse un nœud relié à lui-même', () => {
    expect(orienterConnexion(co('a', 's-convoyeur-0', 'a', 'e-convoyeur-0'), [])).toBeNull();
  });

  it('refuse un branchement déjà relié', () => {
    const liens: LienUsine[] = [
      { id: 'l1', source: 'a', sourceHandle: 's-convoyeur-0', target: 'b', targetHandle: 'e-convoyeur-0' },
    ];
    expect(orienterConnexion(co('a', 's-convoyeur-0', 'c', 'e-convoyeur-0'), liens)).toBeNull();
    expect(orienterConnexion(co('c', 's-convoyeur-0', 'b', 'e-convoyeur-0'), liens)).toBeNull();
    expect(orienterConnexion(co('c', 's-convoyeur-0', 'b', 'e-convoyeur-1'), liens)).not.toBeNull();
  });

  it('jonction : le sens est fixé par le raccordement', () => {
    // Sortie tuyau vers la jonction : la jonction reçoit.
    expect(orienterConnexion(co('a', 's-tuyau-0', 'j', 'j-0'), [])).toEqual(co('a', 's-tuyau-0', 'j', 'j-0'));
    // Jonction vers une entrée tuyau, tirée depuis l'entrée : la jonction donne.
    expect(orienterConnexion(co('b', 'e-tuyau-0', 'j', 'j-1'), [])).toEqual(co('j', 'j-1', 'b', 'e-tuyau-0'));
    // Jonction avec jonction : accepté dans le sens du tracé.
    expect(orienterConnexion(co('j', 'j-2', 'k', 'j-0'), [])).toEqual(co('j', 'j-2', 'k', 'j-0'));
    // Jamais de convoyeur sur une jonction.
    expect(orienterConnexion(co('a', 's-convoyeur-0', 'j', 'j-0'), [])).toBeNull();
  });

  it('jonction : un seul lien par branchement, quel que soit le sens', () => {
    const liens: LienUsine[] = [{ id: 'l1', source: 'j', sourceHandle: 'j-1', target: 'b', targetHandle: 'e-tuyau-0' }];
    expect(orienterConnexion(co('a', 's-tuyau-0', 'j', 'j-1'), liens)).toBeNull();
  });
});

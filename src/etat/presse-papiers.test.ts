import { describe, expect, it } from 'vitest';
import { copier, preparerCollage } from './presse-papiers';
import type { LienUsine, NoeudUsine } from './types';

const noeuds: NoeudUsine[] = [
  { id: 'a', type: 'machine', position: { x: 0, y: 0 }, data: { elementId: 'Build_ConstructorMk1_C', recetteId: 'Recipe_IronPlate_C', horloge: 0.5 } },
  { id: 'b', type: 'machine', position: { x: 300, y: 0 }, data: { elementId: 'Build_ConstructorMk1_C' } },
  { id: 'c', type: 'conteneur', position: { x: 600, y: 0 }, data: { elementId: 'Build_StorageContainerMk1_C' } },
];
const liens: LienUsine[] = [
  { id: 'l1', source: 'a', sourceHandle: 's-convoyeur-0', target: 'b', targetHandle: 'e-convoyeur-0', data: { type: 'convoyeur' } },
  { id: 'l2', source: 'b', sourceHandle: 's-convoyeur-0', target: 'c', targetHandle: 'e-convoyeur-0', data: { type: 'convoyeur' } },
];

function compteur() {
  let i = 0;
  return () => `n${++i}`;
}

describe('copier-coller', () => {
  it('garde les réglages du nœud copié', () => {
    const collage = preparerCollage(copier(['a'], noeuds, liens), 40, compteur());
    expect(collage.noeuds).toHaveLength(1);
    expect(collage.noeuds[0].data).toEqual(noeuds[0].data);
    expect(collage.noeuds[0].id).not.toBe('a');
    expect(collage.noeuds[0].position).toEqual({ x: 40, y: 40 });
    expect(collage.liens).toHaveLength(0);
  });

  it('copie seulement les liens internes à la sélection, rebranchés sur les copies', () => {
    const collage = preparerCollage(copier(['a', 'b'], noeuds, liens), 40, compteur());
    expect(collage.liens).toHaveLength(1);
    const [lien] = collage.liens;
    const ids = collage.noeuds.map((n) => n.id);
    expect(ids).toContain(lien.source);
    expect(ids).toContain(lien.target);
    expect(lien.sourceHandle).toBe('s-convoyeur-0');
  });

  it('la copie ne change pas quand l’original est modifié', () => {
    const copie = copier(['a'], noeuds, liens);
    const original = structuredClone(noeuds[0]);
    copie.noeuds[0].data.horloge = 2;
    expect(noeuds[0]).toEqual(original);
  });
});

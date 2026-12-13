import { describe, expect, it } from 'vitest';
import { debitsDuSchema } from './schema';
import type { LienUsine, NoeudUsine } from '../etat/types';

const noeud = (id: string, data: NoeudUsine['data']): NoeudUsine => ({
  id,
  type: 'extracteur',
  position: { x: 0, y: 0 },
  data,
});
const lien = (id: string, source: string, sourceHandle: string, target: string, targetHandle: string): LienUsine => ({
  id,
  source,
  sourceHandle,
  target,
  targetHandle,
  data: { type: sourceHandle.includes('tuyau') ? 'tuyau' : 'convoyeur', niveau: 1 },
});

describe('debitsDuSchema : générateurs', () => {
  const foreuse = noeud('f', { elementId: 'Build_MinerMk1_C', ressource: 'Desc_Coal_C', purete: 'normal' });
  const pompe = noeud('p', { elementId: 'Build_WaterPump_C' });
  const liens = [lien('l1', 'f', 's-convoyeur-0', 'g', 'e-convoyeur-0'), lien('l2', 'p', 's-tuyau-0', 'g', 'e-tuyau-0')];

  it('avec du charbon choisi : prend 15 charbon et 45 m³ d’eau', () => {
    const g = noeud('g', { elementId: 'Build_GeneratorCoal_C', carburant: 'Desc_Coal_C' });
    const r = debitsDuSchema([foreuse, pompe, g], liens);
    expect(r.liens.l1.total).toBeCloseTo(15, 6);
    expect(r.liens.l2.total).toBeCloseTo(45, 6);
  });

  it('à 200 % : prend 30 charbon et 90 m³ d’eau', () => {
    const g = noeud('g', { elementId: 'Build_GeneratorCoal_C', carburant: 'Desc_Coal_C', horloge: 2 });
    const r = debitsDuSchema([foreuse, pompe, g], liens);
    expect(r.liens.l1.total).toBeCloseTo(30, 6);
    expect(r.liens.l2.total).toBeCloseTo(90, 6);
  });
});

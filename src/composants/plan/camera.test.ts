import { describe, expect, it } from 'vitest';
import { cadrer, ECHELLE_MAX, versEcran, versMonde, zoomer } from './camera';

describe('caméra du plan au sol', () => {
  const c = { tx: 100, ty: 50, echelle: 10 };

  it('passe des mètres aux pixels et inversement', () => {
    expect(versEcran(c, 2, 3)).toEqual({ x: 120, y: 80 });
    expect(versMonde(c, 120, 80)).toEqual({ x: 2, y: 3 });
  });

  it('le zoom garde immobile le point sous le pointeur', () => {
    const z = zoomer(c, 300, 200, 2);
    expect(z.echelle).toBe(20);
    expect(versMonde(z, 300, 200)).toEqual(versMonde(c, 300, 200));
    expect(zoomer(c, 0, 0, 1000).echelle).toBe(ECHELLE_MAX);
  });

  it('le cadrage centre les bâtiments', () => {
    const cam = cadrer([{ x: 0, y: 0, largeur: 20, longueur: 10 }], 800, 600);
    expect(versEcran(cam, 10, 5)).toEqual({ x: 400, y: 300 });
    expect(cadrer([], 800, 600)).toMatchObject({ tx: 400, ty: 300 });
  });
});

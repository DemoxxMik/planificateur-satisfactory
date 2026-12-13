// Caméra du plan au sol : passage des mètres aux pixels, zoom autour du pointeur, cadrage.
// Un point à (x, y) mètres s'affiche à (x × echelle + tx, y × echelle + ty) pixels.
import type { Emprise } from '../../calculs/plan';

export type Camera = { tx: number; ty: number; /** Pixels par mètre. */ echelle: number };

export const ECHELLE_MIN = 0.5;
export const ECHELLE_MAX = 60;
const ECHELLE_DEPART = 8;
/** Marge autour des bâtiments quand on recentre, en pixels. */
const MARGE_CADRAGE = 60;

const borner = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function versEcran(c: Camera, x: number, y: number): { x: number; y: number } {
  return { x: x * c.echelle + c.tx, y: y * c.echelle + c.ty };
}

export function versMonde(c: Camera, x: number, y: number): { x: number; y: number } {
  return { x: (x - c.tx) / c.echelle, y: (y - c.ty) / c.echelle };
}

/** Zoome d'un facteur en gardant immobile le point sous le pointeur (px, py en pixels). */
export function zoomer(c: Camera, px: number, py: number, facteur: number): Camera {
  const echelle = borner(c.echelle * facteur, ECHELLE_MIN, ECHELLE_MAX);
  const k = echelle / c.echelle;
  return { echelle, tx: px - (px - c.tx) * k, ty: py - (py - c.ty) * k };
}

/** Caméra qui montre toutes les emprises dans une zone de largeur × hauteur pixels (l'origine si aucune). */
export function cadrer(emprises: Emprise[], largeur: number, hauteur: number): Camera {
  if (emprises.length === 0) return { tx: largeur / 2, ty: hauteur / 2, echelle: ECHELLE_DEPART };
  const x0 = Math.min(...emprises.map((e) => e.x));
  const y0 = Math.min(...emprises.map((e) => e.y));
  const x1 = Math.max(...emprises.map((e) => e.x + e.largeur));
  const y1 = Math.max(...emprises.map((e) => e.y + e.longueur));
  const echelle = borner(
    Math.min((largeur - 2 * MARGE_CADRAGE) / (x1 - x0), (hauteur - 2 * MARGE_CADRAGE) / (y1 - y0)),
    ECHELLE_MIN,
    20,
  );
  return { echelle, tx: largeur / 2 - ((x0 + x1) / 2) * echelle, ty: hauteur / 2 - ((y0 + y1) / 2) * echelle };
}

import type { PointerEvent } from 'react';
import type { ElementPlan } from '../../calculs/plan';
import type { NoeudUsine } from '../../etat/types';
import { versEcran, type Camera } from './camera';
import { detailNoeud } from './libelles';

/** Largeur moyenne d'une lettre à 11 px, pour couper les noms trop longs. */
const LARGEUR_LETTRE_PX = 6.5;

/** Coupe un texte à la largeur disponible (en pixels) ; vide s'il ne reste presque rien. */
function couper(texte: string, largeurPx: number): string {
  const lettres = Math.floor((largeurPx - 6) / LARGEUR_LETTRE_PX);
  if (lettres >= texte.length) return texte;
  return lettres >= 4 ? `${texte.slice(0, lettres - 1)}…` : '';
}

type Props = {
  camera: Camera;
  element: ElementPlan;
  noeud: NoeudUsine | undefined;
  classe: string;
  onPointerDown?: (e: PointerEvent<SVGGElement>) => void;
};

/** Un élément sur le plan : case de couleur par famille, nom et détail (recette…), ou repère d'entrée / sortie. */
export function ElementSurPlan({ camera, element, noeud, classe, onPointerDown }: Props) {
  const { emprise: e, gabarit, famille, nom } = element;
  const a = versEcran(camera, e.x, e.y);
  const l = e.largeur * camera.echelle;
  const h = e.longueur * camera.echelle;
  const detail = noeud ? detailNoeud(noeud) : null;
  const titre = `${nom}${detail ? ` — ${detail}` : ''}${element.aLaMain ? ' (déplacé à la main)' : ''}`;
  const classes = `element-plan famille-${famille} gabarit-${gabarit} ${element.aLaMain ? 'a-la-main' : ''} ${classe}`;

  if (gabarit === 'repere') {
    // Entrée ou sortie d'usine : losange, avec l'objet à côté.
    const cx = a.x + l / 2;
    const cy = a.y + h / 2;
    const r = Math.min(l, h) / 2;
    const type = noeud?.data.typeLien ?? 'convoyeur';
    return (
      <g className={`${classes} repere-${type}`} onPointerDown={onPointerDown}>
        <title>{titre}</title>
        <polygon points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`} />
        {detail && (
          <text x={cx} y={a.y + h + 10} textAnchor="middle" dominantBaseline="hanging">
            {detail}
          </text>
        )}
      </g>
    );
  }

  const nomCourt = couper(nom, l);
  const detailCourt = detail ? couper(detail, l) : '';
  const deuxLignes = detailCourt && h >= 34;
  return (
    <g className={classes} onPointerDown={onPointerDown}>
      <title>{titre}</title>
      <rect x={a.x + 1} y={a.y + 1} width={Math.max(0, l - 2)} height={Math.max(0, h - 2)} rx={3} />
      {nomCourt && h >= 14 && (
        <text x={a.x + l / 2} y={a.y + h / 2 - (deuxLignes ? 7 : 0)} textAnchor="middle" dominantBaseline="central">
          {nomCourt}
        </text>
      )}
      {deuxLignes && (
        <text className="detail" x={a.x + l / 2} y={a.y + h / 2 + 8} textAnchor="middle" dominantBaseline="central">
          {detailCourt}
        </text>
      )}
    </g>
  );
}

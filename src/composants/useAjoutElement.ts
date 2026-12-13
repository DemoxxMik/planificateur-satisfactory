import type { RefObject } from 'react';
import { useReactFlow, type XYPosition } from '@xyflow/react';
import { useUsine } from '../etat/usine';

/** Décalage entre deux éléments ajoutés au même endroit, pour ne pas les empiler. */
const DECALAGE = 30;

/**
 * Ajoute un élément dans l'éditeur : à l'endroit donné (coordonnées de l'écran),
 * ou à défaut au centre de la vue.
 */
export function useAjoutElement(zoneEditeur: RefObject<HTMLDivElement | null>) {
  const { screenToFlowPosition } = useReactFlow();
  const ajouterNoeud = useUsine((s) => s.ajouterNoeud);

  return (elementId: string, pointEcran?: XYPosition) => {
    let position: XYPosition;
    if (pointEcran) {
      const p = screenToFlowPosition(pointEcran);
      position = { x: p.x - 20, y: p.y - 15 };
    } else {
      const zone = zoneEditeur.current?.getBoundingClientRect();
      if (!zone) return;
      const centre = screenToFlowPosition({ x: zone.left + zone.width / 2, y: zone.top + zone.height / 2 });
      position = { x: centre.x - 80, y: centre.y - 40 };
    }
    // Décale tant qu'un nœud occupe déjà cette position.
    const occupees = useUsine.getState().noeuds.map((n) => n.position);
    while (occupees.some((p) => Math.abs(p.x - position.x) < 5 && Math.abs(p.y - position.y) < 5)) {
      position = { x: position.x + DECALAGE, y: position.y + DECALAGE };
    }
    ajouterNoeud(elementId, position);
  };
}

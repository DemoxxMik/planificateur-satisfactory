import type { NodeProps } from '@xyflow/react';
import type { NoeudUsine } from '../../etat/types';
import { CadreNoeud } from './CadreNoeud';

/** Réservoir de fluide (tuyaux). */
export function NoeudReservoir({ data, selected }: NodeProps<NoeudUsine>) {
  return <CadreNoeud elementId={data.elementId} famille="reservoir" selectionne={selected} />;
}

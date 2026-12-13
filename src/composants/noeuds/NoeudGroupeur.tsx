import type { NodeProps } from '@xyflow/react';
import type { NoeudUsine } from '../../etat/types';
import { CadreNoeud } from './CadreNoeud';

/** Groupeur : plusieurs entrées réunies sur une sortie. */
export function NoeudGroupeur({ data, selected }: NodeProps<NoeudUsine>) {
  return <CadreNoeud elementId={data.elementId} famille="groupeur" selectionne={selected} />;
}

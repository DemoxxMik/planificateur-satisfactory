import type { NodeProps } from '@xyflow/react';
import type { NoeudUsine } from '../../etat/types';
import { CadreNoeud } from './CadreNoeud';

/** Conteneur de stockage (convoyeurs). */
export function NoeudConteneur({ data, selected }: NodeProps<NoeudUsine>) {
  return <CadreNoeud elementId={data.elementId} famille="conteneur" selectionne={selected} />;
}

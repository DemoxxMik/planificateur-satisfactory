import type { NodeProps } from '@xyflow/react';
import type { NoeudUsine } from '../../etat/types';
import { CadreNoeud } from './CadreNoeud';

/** Répartiteur : une entrée, partage à parts égales entre ses sorties (calcul à l'étape 2b). */
export function NoeudRepartiteur({ data, selected }: NodeProps<NoeudUsine>) {
  return <CadreNoeud elementId={data.elementId} famille="repartiteur" selectionne={selected} />;
}

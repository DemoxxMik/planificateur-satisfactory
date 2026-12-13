import { Handle, Position, type NodeProps } from '@xyflow/react';
import { NB_BRANCHEMENTS_JONCTION, trouverElement } from '../../data/donnees';
import { idBranchement } from '../../etat/connexion';
import type { NoeudUsine } from '../../etat/types';
import { useDebranchementAlt } from './useDebranchementAlt';

const COTES = [Position.Left, Position.Top, Position.Right, Position.Bottom];

/**
 * Jonction de tuyaux : 4 branchements sans sens fixe, un par côté.
 * Le sens de chacun est fixé par le lien qu'on y raccorde (voir orienterConnexion).
 * Les branchements sont de type « source » : l'éditeur est en mode de connexion souple.
 */
export function NoeudJonction({ data, selected }: NodeProps<NoeudUsine>) {
  const nom = trouverElement(data.elementId)?.nom ?? '';
  return (
    <div className={`noeud noeud-jonction${selected ? ' selectionne' : ''}`} title={nom}>
      {Array.from({ length: NB_BRANCHEMENTS_JONCTION }, (_, i) => (
        <BranchementJonction key={i} index={i} />
      ))}
      <span className="jonction-libelle">{nom}</span>
    </div>
  );
}

function BranchementJonction({ index }: { index: number }) {
  const id = idBranchement('libre', 'tuyau', index);
  const debrancherSiAlt = useDebranchementAlt(id);
  return (
    <Handle
      id={id}
      type="source"
      position={COTES[index % COTES.length]}
      className="branchement branchement-tuyau"
      onMouseDownCapture={debrancherSiAlt}
    />
  );
}

import type { ReactNode } from 'react';
import { useNodeId } from '@xyflow/react';
import { trouverElement, type Famille, type Ports } from '../../data/donnees';
import { useDiagnostic } from '../contexteDebits';
import { AvertissementsNoeud } from './AvertissementsNoeud';
import { Branchements, type FluxParBranchement } from './Branchements';

type Props = {
  elementId: string;
  famille: Famille;
  selectionne: boolean;
  /** Objet et débit portés par chaque branchement, s'ils sont connus. */
  flux?: FluxParBranchement;
  /** Branchements à afficher à la place de ceux des données (entrée et sortie d'usine). */
  ports?: Ports;
  /** Réglages propres à la famille, affichés sous les branchements. */
  children?: ReactNode;
};

/** Cadre commun des nœuds : titre (nom tiré des données), branchements, réglages et avertissements. */
export function CadreNoeud({ elementId, famille, selectionne, flux, ports, children }: Props) {
  const element = trouverElement(elementId);
  const diagnostic = useDiagnostic(useNodeId());
  if (!element) return <div className="noeud noeud-inconnu">Élément inconnu : {elementId}</div>;
  return (
    <div className={`noeud noeud-${famille}${selectionne ? ' selectionne' : ''}${diagnostic ? ` etat-${diagnostic.niveau}` : ''}`}>
      <div className="noeud-titre">{element.nom}</div>
      <Branchements ports={ports ?? element.ports} flux={flux} />
      {children && <div className="noeud-reglages">{children}</div>}
      <AvertissementsNoeud />
    </div>
  );
}

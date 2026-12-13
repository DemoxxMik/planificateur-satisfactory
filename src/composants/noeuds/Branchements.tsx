import { Handle, Position } from '@xyflow/react';
import { useDebranchementAlt } from './useDebranchementAlt';
import type { FluxBranchement } from '../../calculs/branchements';
import { formaterDebit } from '../../calculs/format';
import { nomObjet, type Ports } from '../../data/donnees';
import { idBranchement, type Sens } from '../../etat/connexion';
import type { TypeBranchement } from '../../etat/types';

type Prise = { sens: Sens; type: TypeBranchement; index: number };

/** Objet porté par chaque branchement, par identifiant (e-convoyeur-0…). */
export type FluxParBranchement = Record<string, FluxBranchement>;

function prises(sens: 'entree' | 'sortie', convoyeurs: number, tuyaux: number): Prise[] {
  return [
    ...Array.from({ length: convoyeurs }, (_, i) => ({ sens, type: 'convoyeur' as const, index: i })),
    ...Array.from({ length: tuyaux }, (_, i) => ({ sens, type: 'tuyau' as const, index: i })),
  ];
}

function Prise({ prise, flux }: { prise: Prise; flux?: FluxBranchement }) {
  const entree = prise.sens === 'entree';
  const id = idBranchement(prise.sens, prise.type, prise.index);
  const debrancherSiAlt = useDebranchementAlt(id);
  return (
    <div className={`prise prise-${entree ? 'entree' : 'sortie'}${flux ? '' : ' prise-vide'}`}>
      <Handle
        id={id}
        type={entree ? 'target' : 'source'}
        onMouseDownCapture={debrancherSiAlt}
        position={entree ? Position.Left : Position.Right}
        className={`branchement branchement-${prise.type}`}
      />
      {flux ? (
        <>
          <span className="prise-objet">{nomObjet(flux.objet)}</span>
          <span className="prise-debit">{formaterDebit(flux.par_min, flux.fluide)}</span>
        </>
      ) : (
        <span className="prise-libelle">{prise.type === 'convoyeur' ? 'Convoyeur' : 'Tuyau'}</span>
      )}
    </div>
  );
}

/**
 * Les vrais branchements d'un bâtiment, d'après ses `ports` :
 * entrées à gauche, sorties à droite, une ligne par branchement (comme Blender).
 * Si `flux` est donné, chaque branchement affiche son objet et son débit.
 */
export function Branchements({ ports, flux = {} }: { ports: Ports; flux?: FluxParBranchement }) {
  const entrees = prises('entree', ports.entrees_convoyeur, ports.entrees_tuyau);
  const sorties = prises('sortie', ports.sorties_convoyeur, ports.sorties_tuyau);
  const lignes = Math.max(entrees.length, sorties.length);
  const fluxDe = (p: Prise) => flux[idBranchement(p.sens, p.type, p.index)];
  return (
    <div className="branchements">
      {Array.from({ length: lignes }, (_, i) => (
        <div className="ligne-branchements" key={i}>
          <div className="colonne">{entrees[i] && <Prise prise={entrees[i]} flux={fluxDe(entrees[i])} />}</div>
          <div className="colonne">{sorties[i] && <Prise prise={sorties[i]} flux={fluxDe(sorties[i])} />}</div>
        </div>
      ))}
    </div>
  );
}

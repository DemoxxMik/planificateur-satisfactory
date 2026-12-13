import { useMemo } from 'react';
import type { NodeProps } from '@xyflow/react';
import { objetsParBranchement } from '../../calculs/branchements';
import { fonctionnementNoeud } from '../../calculs/fonctionnement';
import { estFluide, nomObjet, trouverElement } from '../../data/donnees';
import { useUsine } from '../../etat/usine';
import type { NoeudUsine } from '../../etat/types';
import { CadreNoeud } from './CadreNoeud';
import { ChampHorloge } from './ChampHorloge';
import { LigneElectricite } from './LigneElectricite';

/**
 * Générateur d'électricité : carburant, horloge, et sur chaque branchement
 * le carburant, l'eau ou les déchets avec leur débit ; électricité produite.
 */
export function NoeudGenerateur({ id, data, selected }: NodeProps<NoeudUsine>) {
  const modifierNoeud = useUsine((s) => s.modifierNoeud);
  const carburants = trouverElement(data.elementId)?.carburants ?? [];
  const horloge = data.horloge ?? 1;
  const fonctionnement = useMemo(() => fonctionnementNoeud(data), [data]);
  const actif = fonctionnement.entrees.length > 0;
  const flux = useMemo(() => (actif ? objetsParBranchement(fonctionnement, estFluide) : undefined), [actif, fonctionnement]);

  return (
    <CadreNoeud elementId={data.elementId} famille="generateur" selectionne={selected} flux={flux}>
      <label>
        Carburant
        <select
          className="nodrag"
          value={actif ? data.carburant : ''}
          onChange={(e) => modifierNoeud(id, { carburant: e.target.value || undefined })}
        >
          <option value="">— Choisir —</option>
          {carburants.map((c) => (
            <option key={c.objet} value={c.objet}>{nomObjet(c.objet)}</option>
          ))}
        </select>
      </label>
      <ChampHorloge horloge={horloge} onChange={(h) => modifierNoeud(id, { horloge: h })} />
      {actif && <LigneElectricite produite={fonctionnement.productionMW} />}
    </CadreNoeud>
  );
}

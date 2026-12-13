import { useEffect } from 'react';
import { useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { listerObjets, portsPointUsine } from '../../data/donnees';
import { idBranchement } from '../../etat/connexion';
import { useUsine } from '../../etat/usine';
import type { NoeudUsine, TypeBranchement } from '../../etat/types';
import { CadreNoeud } from './CadreNoeud';
import { ChampNombre } from './ChampNombre';

/**
 * Entrée ou sortie d'usine : ce que l'usine reçoit d'une autre usine (entrée)
 * ou lui envoie (sortie). Objet, débit par minute et type de branchement.
 * L'entrée d'usine a un branchement de sortie (elle alimente l'usine), la sortie d'usine un branchement d'entrée.
 */
export function NoeudPointUsine({ id, type, data, selected }: NodeProps<NoeudUsine>) {
  const modifierNoeud = useUsine((s) => s.modifierNoeud);
  const debrancher = useUsine((s) => s.debrancher);
  const majBranchements = useUpdateNodeInternals();
  const famille = type === 'sortie_usine' ? 'sortie_usine' : 'entree_usine';
  const typeLien = data.typeLien ?? 'convoyeur';
  const fluide = typeLien === 'tuyau';
  const branchement = idBranchement(famille === 'entree_usine' ? 'sortie' : 'entree', typeLien, 0);
  const debit = data.debit ?? 0;
  const flux = data.objet ? { [branchement]: { objet: data.objet, par_min: debit, fluide } } : undefined;

  // Le branchement change quand on passe de convoyeur à tuyau : React Flow doit le relire.
  useEffect(() => majBranchements(id), [id, typeLien, majBranchements]);

  function changerType(t: TypeBranchement) {
    if (t === typeLien) return;
    debrancher(id, branchement);
    modifierNoeud(id, { typeLien: t, objet: undefined });
  }

  return (
    <CadreNoeud
      elementId={data.elementId}
      famille={famille}
      selectionne={selected}
      flux={flux}
      ports={portsPointUsine(famille, typeLien)}
    >
      <label>
        Branchement
        <select className="nodrag" value={typeLien} onChange={(e) => changerType(e.target.value as TypeBranchement)}>
          <option value="convoyeur">Convoyeur</option>
          <option value="tuyau">Tuyau</option>
        </select>
      </label>
      <label>
        Objet
        <select
          className="nodrag"
          value={data.objet ?? ''}
          onChange={(e) => modifierNoeud(id, { objet: e.target.value || undefined })}
        >
          <option value="">— Choisir —</option>
          {listerObjets(fluide).map((o) => (
            <option key={o.id} value={o.id}>{o.nom}</option>
          ))}
        </select>
      </label>
      <label>
        Débit
        <span className="saisie-ligne">
          <ChampNombre
            valeur={debit}
            decimales={4}
            estAcceptable={(n) => n >= 0}
            onChange={(n) => modifierNoeud(id, { debit: Math.max(0, n) })}
          />
          {fluide ? 'm³/min' : '/min'}
        </span>
      </label>
    </CadreNoeud>
  );
}

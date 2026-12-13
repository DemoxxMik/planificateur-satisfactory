import { useMemo, useState } from 'react';
import type { NodeProps } from '@xyflow/react';
import { debitsMachine } from '../../calculs/debits';
import { objetsParBranchement } from '../../calculs/branchements';
import { estFluide, nomObjet, recettesDeMachine, trouverRecette } from '../../data/donnees';
import { useUsine } from '../../etat/usine';
import type { NoeudUsine } from '../../etat/types';
import { fonctionnementNoeud } from '../../calculs/fonctionnement';
import { CadreNoeud } from './CadreNoeud';
import { LigneElectricite } from './LigneElectricite';
import { ChampHorloge } from './ChampHorloge';
import { ChampDebit } from './ChampDebit';

/**
 * Machine de production : recette, horloge, et sur chaque branchement
 * l'objet consommé ou produit avec son débit par minute.
 */
export function NoeudMachine({ id, data, selected }: NodeProps<NoeudUsine>) {
  const modifierNoeud = useUsine((s) => s.modifierNoeud);
  const recettes = useMemo(() => recettesDeMachine(data.elementId), [data.elementId]);
  const recette = data.recetteId ? trouverRecette(data.recetteId) : undefined;
  const horloge = data.horloge ?? 1;

  // Objet dont on tape le débit voulu (par défaut le premier produit). Réglage d'affichage, non sauvegardé.
  const [cible, setCible] = useState('');
  const objetsCibles = recette
    ? [
        ...recette.sorties.map((f) => ({ cle: `s:${f.objet}`, libelle: `${nomObjet(f.objet)} (produit)`, ...f })),
        ...recette.entrees.map((f) => ({ cle: `e:${f.objet}`, libelle: `${nomObjet(f.objet)} (consommé)`, ...f })),
      ]
    : [];
  const objetCible = objetsCibles.find((o) => o.cle === cible) ?? objetsCibles[0];

  const flux = useMemo(
    () => (recette ? objetsParBranchement(debitsMachine(recette, horloge), estFluide) : undefined),
    [recette, horloge],
  );
  const electricite = useMemo(() => fonctionnementNoeud(data).electricite, [data]);

  return (
    <CadreNoeud elementId={data.elementId} famille="machine" selectionne={selected} flux={flux}>
      <label>
        Recette
        <select
          className="nodrag"
          value={data.recetteId ?? ''}
          onChange={(e) => modifierNoeud(id, { recetteId: e.target.value || undefined })}
        >
          <option value="">— Choisir —</option>
          {recettes.map((r) => (
            <option key={r.id} value={r.id}>{r.nom}</option>
          ))}
        </select>
      </label>
      <ChampHorloge horloge={horloge} onChange={(h) => modifierNoeud(id, { horloge: h })} />
      {objetCible && (
        <label className="champ-debit-voulu">
          <span>
            Débit de{' '}
            {objetsCibles.length > 1 ? (
              <select className="nodrag" value={objetCible.cle} onChange={(e) => setCible(e.target.value)}>
                {objetsCibles.map((o) => (
                  <option key={o.cle} value={o.cle}>{o.libelle}</option>
                ))}
              </select>
            ) : (
              objetCible.libelle
            )}
          </span>
          <ChampDebit
            debitA100={objetCible.par_min}
            horloge={horloge}
            fluide={estFluide(objetCible.objet)}
            onHorloge={(h) => modifierNoeud(id, { horloge: h })}
          />
        </label>
      )}
      {recette && <LigneElectricite consommee={electricite} />}
    </CadreNoeud>
  );
}

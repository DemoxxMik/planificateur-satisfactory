import type { NodeProps } from '@xyflow/react';
import { debitExtracteur } from '../../calculs/debits';
import { idBranchement } from '../../etat/connexion';
import {
  extracteursCompatibles,
  multiplicateurPurete,
  ressourcesDeGisement,
  trouverElement,
  type Purete,
} from '../../data/donnees';
import { useUsine } from '../../etat/usine';
import type { NoeudUsine } from '../../etat/types';
import { fonctionnementNoeud } from '../../calculs/fonctionnement';
import { CadreNoeud } from './CadreNoeud';
import { LigneElectricite } from './LigneElectricite';
import { ChampHorloge } from './ChampHorloge';
import { ChampDebit } from './ChampDebit';

const PURETES: { valeur: Purete; libelle: string }[] = [
  { valeur: 'impur', libelle: 'Impur' },
  { valeur: 'normal', libelle: 'Normal' },
  { valeur: 'pur', libelle: 'Pur' },
];

/** Foreuse ou extracteur : gisement (ressource, pureté), modèle et horloge. */
export function NoeudExtracteur({ id, data, selected }: NodeProps<NoeudUsine>) {
  const modifierNoeud = useUsine((s) => s.modifierNoeud);
  const element = trouverElement(data.elementId);
  const avecGisement = element?.avecGisement ?? false;
  const fluide = element?.extraitFluide ?? false;
  const horloge = data.horloge ?? 1;
  const purete = data.purete ?? 'normal';
  const modeles = extracteursCompatibles(data.elementId);

  const ressource = avecGisement ? data.ressource : element?.ressourceFixe;
  const debitA100 = debitExtracteur(element?.debitNormal ?? 0, avecGisement ? multiplicateurPurete(purete) : 1, 1);
  const debit = debitExtracteur(element?.debitNormal ?? 0, avecGisement ? multiplicateurPurete(purete) : 1, horloge);
  const sortie = idBranchement('sortie', fluide ? 'tuyau' : 'convoyeur', 0);
  const flux = ressource ? { [sortie]: { objet: ressource, par_min: debit, fluide } } : undefined;

  return (
    <CadreNoeud elementId={data.elementId} famille="extracteur" selectionne={selected} flux={flux}>
      {modeles.length > 1 && (
        <label>
          Modèle
          <select
            className="nodrag"
            value={data.elementId}
            onChange={(e) => modifierNoeud(id, { elementId: e.target.value })}
          >
            {modeles.map((m) => (
              <option key={m.id} value={m.id}>{m.nom}</option>
            ))}
          </select>
        </label>
      )}
      {avecGisement && (
        <>
          <label>
            Gisement
            <select
              className="nodrag"
              value={data.ressource ?? ''}
              onChange={(e) => modifierNoeud(id, { ressource: e.target.value })}
            >
              {ressourcesDeGisement(fluide).map((o) => (
                <option key={o.id} value={o.id}>{o.nom}</option>
              ))}
            </select>
          </label>
          <label>
            Pureté
            <select
              className="nodrag"
              value={purete}
              onChange={(e) => modifierNoeud(id, { purete: e.target.value as Purete })}
            >
              {PURETES.map((p) => (
                <option key={p.valeur} value={p.valeur}>{p.libelle}</option>
              ))}
            </select>
          </label>
        </>
      )}
      <ChampHorloge horloge={horloge} onChange={(h) => modifierNoeud(id, { horloge: h })} />
      <label className="champ-debit-voulu">
        Débit
        <ChampDebit
          debitA100={debitA100}
          horloge={horloge}
          fluide={fluide}
          onHorloge={(h) => modifierNoeud(id, { horloge: h })}
        />
      </label>
      {ressource && <LigneElectricite consommee={fonctionnementNoeud(data).electricite} />}
    </CadreNoeud>
  );
}

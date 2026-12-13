import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { PointUsine } from '../../calculs/carte';
import { formaterDebit, formaterMW } from '../../calculs/format';
import { estFluide, nomObjet } from '../../data/donnees';
import { useAffichage } from '../../etat/affichage';
import { useBibliotheque } from '../../etat/bibliotheque';
import { brancheEntree, brancheSortie, type NoeudCarte } from '../../etat/carte';
import { useDonneesCarte } from './contexteCarte';

type PropsPoint = { point: PointUsine; sens: 'entree' | 'sortie'; alerte: boolean };

/** Une entrée ou une sortie d'usine, avec son branchement. */
function Point({ point, sens, alerte }: PropsPoint) {
  const entree = sens === 'entree';
  return (
    <div className={`prise prise-${sens}${alerte ? ' prise-alerte' : ''}`}>
      <Handle
        id={entree ? brancheEntree(point.id) : brancheSortie(point.id)}
        type={entree ? 'target' : 'source'}
        position={entree ? Position.Left : Position.Right}
        className={`branchement branchement-${point.type}`}
      />
      <span className="prise-objet">{point.objet ? nomObjet(point.objet) : 'Objet non choisi'}</span>
      <span className="prise-debit">
        {point.objet ? formaterDebit(point.debit, estFluide(point.objet)) : point.type}
      </span>
    </div>
  );
}

/**
 * Une usine sur la carte : ses entrées d'usine à gauche, ses sorties à droite.
 * En rouge : une entrée non reliée ou mal servie, une sortie non reliée ou trop peu prise.
 */
export function NoeudCarteUsine({ id, selected }: NodeProps<NoeudCarte>) {
  const { usines, bilan } = useDonneesCarte();
  const ouvrir = useBibliotheque((s) => s.ouvrir);
  const changerOnglet = useAffichage((s) => s.changerOnglet);
  const usine = usines.get(id);
  if (!usine) return <div className="noeud noeud-inconnu">Usine introuvable</div>;

  const liaisons = (bilan?.liaisons ?? []).filter((l) => l.refus === null);
  const alerteEntree = (p: PointUsine) => {
    const l = liaisons.find((x) => x.liaison.cible === id && x.liaison.entree === p.id);
    return p.debit > 0 && (!l || l.envoye < l.attendu - 1e-6);
  };
  const alerteSortie = (p: PointUsine) => {
    const l = liaisons.find((x) => x.liaison.source === id && x.liaison.sortie === p.id);
    return p.debit > 0 && (!l || l.attendu < l.envoye - 1e-6);
  };
  const lignes = Math.max(usine.entrees.length, usine.sorties.length);
  const solde = usine.bilan.electricite.solde;

  return (
    <div className={`noeud noeud-usine${usine.joueur ? ' noeud-usine-externe' : ''}${selected ? ' selectionne' : ''}`}>
      <div className="noeud-titre">
        {usine.nom}
        {usine.joueur && <span className="joueur">{usine.joueur} · lecture seule</span>}
      </div>
      {lignes === 0 ? (
        <p className="usine-sans-points">Aucune entrée ni sortie d'usine.</p>
      ) : (
        <div className="branchements">
          {Array.from({ length: lignes }, (_, i) => {
            const e = usine.entrees[i];
            const s = usine.sorties[i];
            return (
              <div className="ligne-branchements" key={i}>
                <div className="colonne">{e && <Point point={e} sens="entree" alerte={alerteEntree(e)} />}</div>
                <div className="colonne">{s && <Point point={s} sens="sortie" alerte={alerteSortie(s)} />}</div>
              </div>
            );
          })}
        </div>
      )}
      <div className="noeud-reglages">
        <div className={solde < -1e-9 ? 'negatif' : ''}>
          Électricité : {formaterMW(usine.bilan.electricite.consommee)} consommés,{' '}
          {formaterMW(usine.bilan.electricite.produite)} produits
        </div>
        {!usine.joueur && (
          <button
            type="button"
            className="nodrag bouton-ouvrir"
            onClick={() => {
              ouvrir(id);
              changerOnglet('schema');
            }}
          >
            Ouvrir le schéma
          </button>
        )}
      </div>
    </div>
  );
}

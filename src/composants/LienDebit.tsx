import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/react';
import { formaterDebit } from '../calculs/format';
import type { ResultatLien } from '../calculs/reseau';
import { NIVEAU_PAR_DEFAUT } from '../calculs/schema';
import { niveauLien, niveauxLien, nomObjet } from '../data/donnees';
import { useUsine } from '../etat/usine';
import type { LienUsine } from '../etat/types';
import { ChampLongueurLien } from './ChampLongueurLien';
import { useDebitLien } from './contexteDebits';

/** Texte de l'infobulle : détail par objet, capacité, et alerte si le lien est saturé. */
function infobulle(r: ResultatLien | undefined, fluide: boolean, nomNiveau: string, niveauMax: boolean): string {
  if (!r) return nomNiveau;
  const lignes = Object.entries(r.debit).map(([o, q]) => `${nomObjet(o)} : ${formaterDebit(q, fluide)}`);
  if (lignes.length === 0) lignes.push('Rien ne passe.');
  lignes.push(`Capacité (${nomNiveau}) : ${formaterDebit(r.capacite, fluide)}`);
  if (r.sature) {
    const demande = Math.min(r.offre, r.demande);
    lignes.push(
      `Lien saturé : il faudrait ${formaterDebit(demande, fluide)}, il ne passe que ${formaterDebit(r.capacite, fluide)}.` +
        (niveauMax ? ' Niveau maximal : doubler le lien.' : ' Prendre un niveau supérieur.'),
    );
  }
  return lignes.join('\n');
}

/** Lien avec son niveau (Mk.1…) et le débit qui y passe ; rouge s'il est saturé. */
export function LienDebit(props: EdgeProps<LienUsine>) {
  const { id, data, selected, markerEnd } = props;
  const changerNiveauLien = useUsine((s) => s.changerNiveauLien);
  const resultat = useDebitLien(id);

  const type = data?.type ?? 'convoyeur';
  const fluide = type === 'tuyau';
  const niveau = niveauLien(type, data?.niveau ?? NIVEAU_PAR_DEFAUT);
  const [chemin, x, y] = getBezierPath(props);
  const titre = infobulle(resultat, fluide, niveau.nom, niveau.niveau === niveauxLien(type).length);
  const sature = resultat?.sature ?? false;

  return (
    <>
      <g className={sature ? 'lien-sature' : undefined}>
        <title>{titre}</title>
        <BaseEdge path={chemin} markerEnd={markerEnd} />
      </g>
      <EdgeLabelRenderer>
        <div
          className={`etiquette-lien nodrag nopan etiquette-${type}${sature ? ' sature' : ''}${selected ? ' selectionne' : ''}`}
          style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
          title={titre}
        >
          <select
            value={niveau.niveau}
            onChange={(e) => changerNiveauLien(id, Number(e.target.value))}
            aria-label="Niveau du lien"
          >
            {niveauxLien(type).map((n) => (
              <option key={n.niveau} value={n.niveau}>Mk.{n.niveau}</option>
            ))}
          </select>
          <span className="etiquette-debit">
            {sature && '⚠ '}
            {formaterDebit(resultat?.total ?? 0, fluide)}
          </span>
          {selected && <ChampLongueurLien id={id} />}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

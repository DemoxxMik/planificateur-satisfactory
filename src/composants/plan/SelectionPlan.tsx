import type { ElementPlan } from '../../calculs/plan';
import { useUsine } from '../../etat/usine';
import { useVuePlan } from '../../etat/vuePlan';
import { detailNoeud } from './libelles';

/** Élément sélectionné sur le plan : détail, étage, retour à sa place tirée du schéma. */
export function SelectionPlan({ element }: { element: ElementPlan }) {
  const etages = useUsine((s) => s.plan.etages);
  const noeud = useUsine((s) => s.noeuds.find((n) => n.id === element.noeudId));
  const { placer, remettreCommeSchema } = useUsine.getState();
  const { selectionner, choisirEtage } = useVuePlan.getState();
  const detail = noeud ? detailNoeud(noeud) : null;

  function changerEtage(etageId: string) {
    placer({ noeudId: element.noeudId, etageId, x_m: element.emprise.x, y_m: element.emprise.y });
    choisirEtage(etageId);
    selectionner(element.noeudId);
  }

  return (
    <div className="selection-plan">
      <strong>{element.nom}</strong>
      {detail && <div className="detail">{detail}</div>}
      <div className="detail">{element.aLaMain ? 'Déplacé à la main.' : 'Suit sa place dans le schéma.'}</div>
      <label className="ligne-reglage">
        Étage
        <select value={element.etageId} onChange={(ev) => changerEtage(ev.target.value)}>
          {[...etages].reverse().map((x) => (
            <option key={x.id} value={x.id}>
              {x.nom}
            </option>
          ))}
        </select>
      </label>
      {element.aLaMain && (
        <button type="button" onClick={() => remettreCommeSchema(element.noeudId)} title="Reprendre sa place tirée du schéma, au premier étage">
          Remettre comme le schéma
        </button>
      )}
    </div>
  );
}

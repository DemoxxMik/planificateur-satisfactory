import type { Chevauchement, ElementPlan, FondationsEtage } from '../../calculs/plan';
import { useUsine } from '../../etat/usine';
import { useEtageAffiche, useVuePlan } from '../../etat/vuePlan';
import { ListeEtages } from './ListeEtages';
import { ResumeFondations } from './ResumeFondations';
import { SelectionPlan } from './SelectionPlan';

type Props = {
  elements: ElementPlan[];
  chevauchements: Chevauchement[];
  fondations: FondationsEtage[];
};

/** Panneau de gauche du plan au sol. */
export function PanneauPlan({ elements, chevauchements, fondations }: Props) {
  const etages = useUsine((s) => s.plan.etages);
  const nbALaMain = useUsine((s) => s.plan.placements.length);
  const toutRemettre = useUsine((s) => s.toutRemettreCommeSchema);
  const { selection, selectionner, choisirEtage } = useVuePlan();
  const etage = useEtageAffiche();
  const selectionne = elements.find((e) => e.noeudId === selection);
  const nomDe = (id: string) => elements.find((e) => e.noeudId === id)?.nom ?? '?';
  const nomEtage = (id: string) => etages.find((e) => e.id === id)?.nom ?? '?';

  function montrer(noeudId: string, etageId: string) {
    choisirEtage(etageId);
    selectionner(noeudId);
  }

  function demanderToutRemettre() {
    if (window.confirm(`Remettre les ${nbALaMain} élément(s) déplacé(s) à la main à leur place tirée du schéma ?`)) toutRemettre();
  }

  return (
    <aside className="panneau-ajout panneau-plan">
      <h3>Fondations</h3>
      {elements.length === 0 ? (
        <p className="vide">Ajoutez des éléments dans le schéma : ils apparaissent ici.</p>
      ) : (
        <ResumeFondations fondations={fondations} etages={etages} etageAffiche={etage} />
      )}

      {selectionne && (
        <>
          <h3>Sélection</h3>
          <SelectionPlan element={selectionne} />
        </>
      )}

      {chevauchements.length > 0 && (
        <>
          <h3 className="titre-alerte">Chevauchements ({chevauchements.length})</h3>
          <ul className="liste-chevauchements">
            {chevauchements.map((c) => (
              <li key={`${c.a}-${c.b}`}>
                <button type="button" onClick={() => montrer(c.a, c.etageId)} title="Montrer sur le plan">
                  {nomDe(c.a)} et {nomDe(c.b)} <span className="detail">({nomEtage(c.etageId)})</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Étages</h3>
      <ListeEtages />

      {nbALaMain > 0 && (
        <button type="button" className="bouton-plein bouton-remettre" onClick={demanderToutRemettre}>
          Tout remettre comme le schéma ({nbALaMain})
        </button>
      )}

      <p className="note">
        Chaque bâtiment occupe une fondation de 8 m, les répartiteurs, groupeurs et jonctions une demi-case ; les
        losanges sont les entrées et sorties d'usine. La place vient du schéma : glissez un élément pour l'ajuster.
        Molette : zoom · Glisser le fond : déplacer la vue.
      </p>
    </aside>
  );
}

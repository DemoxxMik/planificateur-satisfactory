import { altitudes } from '../../calculs/plan';
import { formaterNombre } from '../../calculs/format';
import { useUsine } from '../../etat/usine';
import { useEtageAffiche, useVuePlan } from '../../etat/vuePlan';
import { ChampNombre } from '../noeuds/ChampNombre';

/** Hauteur d'étage acceptée, en mètres (les autres valeurs sont ignorées). */
const hauteurValide = (n: number) => n > 0 && n <= 1000;

/** Étages de l'usine, du plus haut au plus bas : choix de l'étage affiché, nom, hauteur, ajout et suppression. */
export function ListeEtages() {
  const plan = useUsine((s) => s.plan);
  const { ajouterEtage, modifierEtage, supprimerEtage } = useUsine.getState();
  const choisirEtage = useVuePlan((s) => s.choisirEtage);
  const affiche = useEtageAffiche();
  const altitude = altitudes(plan.etages);
  const lignes = plan.etages.map((e, i) => ({ e, altitude: altitude[i] })).reverse();

  function supprimer(id: string, nom: string) {
    const n = plan.placements.filter((p) => p.etageId === id).length;
    const detail = n > 0 ? ` Ses ${n} élément(s) reprendront leur place tirée du schéma, au premier étage.` : '';
    if (window.confirm(`Supprimer l'étage « ${nom} » ?${detail}`)) supprimerEtage(id);
  }

  return (
    <>
      <ul className="liste-etages">
        {lignes.map(({ e, altitude: alt }) => (
          <li key={e.id} className={e.id === affiche ? 'actif' : ''}>
            <input
              type="radio"
              name="etage-affiche"
              checked={e.id === affiche}
              onChange={() => choisirEtage(e.id)}
              aria-label={`Afficher l'étage ${e.nom}`}
              title="Afficher cet étage"
            />
            <input
              className="nom-etage"
              value={e.nom}
              onChange={(ev) => modifierEtage(e.id, { nom: ev.target.value })}
              onFocus={() => choisirEtage(e.id)}
              aria-label="Nom de l'étage"
            />
            <label className="hauteur-etage" title={`Hauteur de l'étage (sol à ${formaterNombre(alt, 1)} m)`}>
              <ChampNombre
                valeur={e.hauteur_m}
                decimales={2}
                estAcceptable={hauteurValide}
                onChange={(n) => {
                  if (hauteurValide(n)) modifierEtage(e.id, { hauteur_m: n });
                }}
              />
              m
            </label>
            <button
              type="button"
              className="danger"
              disabled={plan.etages.length <= 1}
              title={plan.etages.length <= 1 ? 'Il faut au moins un étage' : "Supprimer l'étage"}
              onClick={() => supprimer(e.id, e.nom)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="bouton-plein" onClick={() => choisirEtage(ajouterEtage())}>
        + Ajouter un étage au-dessus
      </button>
    </>
  );
}

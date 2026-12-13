import type { FondationsEtage } from '../../calculs/plan';
import { coutsDeCategorie, FONDATION_PAR_DEFAUT } from '../../data/donnees';
import { useUsine } from '../../etat/usine';
import { ChampNombre } from '../noeuds/ChampNombre';

const MODELES = coutsDeCategorie('fondation');
const nombreValide = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100_000;

/** Pour chaque étage (du plus haut au plus bas) : modèle de fondation et fondations ajoutées à la main. */
export function ReglagesFondations({ fondations }: { fondations: FondationsEtage[] }) {
  const etages = useUsine((s) => s.plan.etages);
  const modifierEtage = useUsine((s) => s.modifierEtage);

  return (
    <ul className="reglages-fondations">
      {[...etages].reverse().map((e) => {
        const occupees = fondations.find((f) => f.etageId === e.id)?.occupees ?? 0;
        return (
          <li key={e.id}>
            <div className="ligne-etage">
              <span className="nom">{e.nom}</span>
              <span className="detail">
                {occupees} + {e.fondationsEnPlus ?? 0} = {occupees + (e.fondationsEnPlus ?? 0)}
              </span>
            </div>
            <div className="ligne-etage">
              <select
                value={e.fondation ?? FONDATION_PAR_DEFAUT}
                onChange={(ev) => modifierEtage(e.id, { fondation: ev.target.value })}
                aria-label={`Modèle de fondation de l'étage ${e.nom}`}
              >
                {MODELES.map((m) => (
                  <option key={m.id} value={m.id}>{m.nom}</option>
                ))}
              </select>
              <label title="Fondations ajoutées à la main (allées, marge)">
                +{' '}
                <ChampNombre
                  valeur={e.fondationsEnPlus ?? 0}
                  decimales={0}
                  estAcceptable={nombreValide}
                  onChange={(n) => {
                    if (nombreValide(n)) modifierEtage(e.id, { fondationsEnPlus: n });
                  }}
                />
              </label>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

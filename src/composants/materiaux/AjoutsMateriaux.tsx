import { coutConstruction, coutsDeCategorie } from '../../data/donnees';
import { useUsine } from '../../etat/usine';
import { ChampNombre } from '../noeuds/ChampNombre';

const GROUPES = [
  { libelle: 'Logistique', couts: coutsDeCategorie('logistique') },
  { libelle: 'Électricité', couts: coutsDeCategorie('electricite') },
];
const quantiteValide = (n: number) => n >= 0 && n <= 100_000;

/** Éléments de construction ajoutés à la main : pylônes, supports, poteaux, ligne électrique, pompes, valves… */
export function AjoutsMateriaux() {
  const ajouts = useUsine((s) => s.plan.ajouts ?? []);
  const { ajouterAuxMateriaux, modifierAjout, retirerAjout } = useUsine.getState();

  function ajouter(coutId: string) {
    if (!coutId) return;
    // Une ligne électrique se compte en mètres : on part d'une portée de poteau à poteau.
    ajouterAuxMateriaux(coutId, coutConstruction(coutId)?.unite === 'par_longueur' ? 25 : 1);
  }

  return (
    <>
      {ajouts.length > 0 && (
        <ul className="ajouts-materiaux">
          {ajouts.map((a) => {
            const cout = coutConstruction(a.coutId);
            const enMetres = cout?.unite === 'par_longueur';
            return (
              <li key={a.id}>
                <span className="nom">{cout?.nom ?? a.coutId}</span>
                <ChampNombre
                  valeur={a.quantite}
                  decimales={enMetres ? 1 : 0}
                  estAcceptable={quantiteValide}
                  onChange={(n) => {
                    if (quantiteValide(n)) modifierAjout(a.id, enMetres ? n : Math.round(n));
                  }}
                />
                <span className="detail">{enMetres ? 'm' : '×'}</span>
                <button type="button" className="danger" title="Retirer" onClick={() => retirerAjout(a.id)}>
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <select value="" onChange={(e) => ajouter(e.target.value)} aria-label="Ajouter un élément de construction">
        <option value="">+ Ajouter un élément…</option>
        {GROUPES.map((g) => (
          <optgroup key={g.libelle} label={g.libelle}>
            {g.couts.map((c) => (
              <option key={c.id} value={c.id}>{c.nom}{c.unite === 'par_longueur' ? ' (en mètres)' : ''}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </>
  );
}

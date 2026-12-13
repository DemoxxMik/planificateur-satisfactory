import { formaterNombre } from '../../calculs/format';
import { CATEGORIES_MATERIAUX, type ListeMateriaux, type PosteMateriaux } from '../../calculs/materiaux';
import { TableauMateriaux } from './TableauMateriaux';

/** « Constructeur × 3 » ou « Convoyeur Mk.1 — 46 m » (les deux pour un élément compté des deux façons). */
function quantitePoste(p: PosteMateriaux): string {
  const parties: string[] = [];
  if (p.nombre > 0) parties.push(`× ${formaterNombre(p.nombre, 0)}`);
  if (p.longueur_m > 0) parties.push(`${formaterNombre(p.longueur_m, 1)} m`);
  return parties.join(' + ');
}

/** Détail par catégorie, chaque catégorie se déplie : ce qui est compté, puis ses matériaux. */
export function DetailMateriaux({ liste }: { liste: ListeMateriaux }) {
  const nonVides = liste.categories.filter((c) => c.postes.length > 0);
  if (nonVides.length === 0) return null;
  return (
    <div className="detail-materiaux">
      {nonVides.map((c) => (
        <details key={c.categorie}>
          <summary>
            {CATEGORIES_MATERIAUX.find((x) => x.categorie === c.categorie)?.libelle}{' '}
            <span className="detail">({c.postes.length})</span>
          </summary>
          <ul className="postes-materiaux">
            {c.postes.map((p) => (
              <li key={p.coutId}>
                {p.nom} <span className="detail">{quantitePoste(p)}</span>
                {p.aVerifier && (
                  <span className="a-verifier" title="Règle de coût à la longueur à vérifier en jeu">
                    {' '}*
                  </span>
                )}
              </li>
            ))}
          </ul>
          <TableauMateriaux materiaux={c.total} />
        </details>
      ))}
    </div>
  );
}

import { formaterNombre } from '../../calculs/format';
import type { QuantiteMateriau } from '../../data/donnees';
import { nomObjet } from '../../data/donnees';

type Props = { materiaux: QuantiteMateriau[] };

/** Tableau des matériaux de construction, dans l'ordre reçu (du plus grand au plus petit). */
export function TableauMateriaux({ materiaux }: Props) {
  if (materiaux.length === 0) return <p className="vide">Rien à construire.</p>;
  return (
    <table className="tableau-materiaux">
      <tbody>
        {materiaux.map((m) => (
          <tr key={m.objet}>
            <th>{nomObjet(m.objet)}</th>
            <td>{formaterNombre(m.quantite, 0)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

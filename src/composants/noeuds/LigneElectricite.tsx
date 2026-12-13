import type { Electricite } from '../../calculs/electricite';
import { formaterMW } from '../../calculs/format';

type Props = {
  /** Électricité consommée ; absente pour un générateur. */
  consommee?: Electricite;
  /** Électricité produite (générateur). */
  produite?: number;
};

/** Ligne « Électricité » d'un nœud : consommation (avec sa plage si elle varie) ou production. */
export function LigneElectricite({ consommee, produite }: Props) {
  if (produite !== undefined) {
    return <div className="ligne-electricite produite">Électricité produite : {formaterMW(produite)}</div>;
  }
  if (!consommee) return null;
  const variable = consommee.max > consommee.min;
  return (
    <div className="ligne-electricite">
      Électricité : {formaterMW(consommee.moyenne)}
      {variable && (
        <span className="plage">
          {' '}en moyenne (de {formaterMW(consommee.min)} à {formaterMW(consommee.max)})
        </span>
      )}
    </div>
  );
}

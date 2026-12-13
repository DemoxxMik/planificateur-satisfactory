import { COTE_FONDATION_M, type FondationsEtage } from '../../calculs/plan';
import { formaterNombre } from '../../calculs/format';
import type { Etage } from '../../etat/types';

type Props = { fondations: FondationsEtage[]; etages: Etage[]; etageAffiche: string };

/** Fondations à poser : sous les bâtiments, et en rectangle, pour l'étage affiché et pour toute l'usine. */
export function ResumeFondations({ fondations, etages, etageAffiche }: Props) {
  const ici = fondations.find((f) => f.etageId === etageAffiche);
  const r = ici?.rectangle;
  const totalOccupees = fondations.reduce((s, f) => s + f.occupees, 0);
  const totalRectangles = fondations.reduce((s, f) => s + (f.rectangle ? f.rectangle.colonnes * f.rectangle.rangees : 0), 0);
  const nomEtage = etages.find((e) => e.id === etageAffiche)?.nom ?? '';

  return (
    <table className="resume-fondations">
      <tbody>
        <tr>
          <th colSpan={2} className="sous-titre">{nomEtage}</th>
        </tr>
        <tr>
          <th>Sous les bâtiments</th>
          <td>{ici?.occupees ?? 0}</td>
        </tr>
        <tr>
          <th>Rectangle</th>
          <td>
            {r ? (
              <>
                {r.colonnes} × {r.rangees} = <strong>{r.colonnes * r.rangees}</strong>
                <div className="detail">
                  {formaterNombre(r.colonnes * COTE_FONDATION_M)} m × {formaterNombre(r.rangees * COTE_FONDATION_M)} m
                </div>
              </>
            ) : (
              '—'
            )}
          </td>
        </tr>
        {etages.length > 1 && (
          <>
            <tr>
              <th colSpan={2} className="sous-titre">Toute l'usine ({etages.length} étages)</th>
            </tr>
            <tr>
              <th>Sous les bâtiments</th>
              <td>{totalOccupees}</td>
            </tr>
            <tr>
              <th>En rectangles</th>
              <td>{totalRectangles}</td>
            </tr>
          </>
        )}
      </tbody>
    </table>
  );
}

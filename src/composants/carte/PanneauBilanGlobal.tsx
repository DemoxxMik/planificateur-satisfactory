import type { BilanGlobal, Constat, UsineCarte } from '../../calculs/carte';
import { formaterDebit, formaterMW, formaterNombre } from '../../calculs/format';
import { estFluide, nomObjet } from '../../data/donnees';
import { BoutonCopier } from '../materiaux/BoutonCopier';
import { TableauMateriaux } from '../materiaux/TableauMateriaux';
import { LIBELLES_CAUSES, nomAffiche } from './libelles';

type Props = { usines: UsineCarte[]; bilan: BilanGlobal };

/** Liste détaillée des manques ou des surplus : usine, objet, quantité, cause. */
function Constats({ constats, usines }: { constats: Constat<keyof typeof LIBELLES_CAUSES>[]; usines: UsineCarte[] }) {
  if (constats.length === 0) return <p className="vide">Aucun.</p>;
  return (
    <ul className="constats">
      {constats.map((c, i) => (
        <li key={i}>
          <strong>{nomObjet(c.objet)}</strong> : {formaterDebit(c.quantite, estFluide(c.objet))}
          <div className="detail">
            {nomAffiche(usines.find((u) => u.id === c.usine))} — {LIBELLES_CAUSES[c.cause]}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Panneau de droite de la carte : électricité totale, manques et surplus par objet, puis le détail. */
export function PanneauBilanGlobal({ usines, bilan }: Props) {
  const e = bilan.electricite;
  const invalides = bilan.liaisons.filter((l) => l.refus);

  return (
    <aside className="bilan">
      <div className="bilan-titre">
        <h2>Bilan global</h2>
      </div>

      <h3>Électricité de toutes les usines</h3>
      <table>
        <tbody>
          <tr><th>Consommée</th><td>{formaterMW(e.consommee)}</td></tr>
          <tr><th>Produite</th><td>{formaterMW(e.produite)}</td></tr>
          <tr className={e.solde < -1e-9 ? 'negatif' : 'positif'}>
            <th>Solde</th>
            <td>{formaterMW(e.solde)}</td>
          </tr>
        </tbody>
      </table>

      <h3>Manques et surplus (par minute)</h3>
      {bilan.objets.length === 0 ? (
        <p className="vide">Tout est équilibré.</p>
      ) : (
        <table className="bilan-objets">
          <thead>
            <tr><th>Objet</th><th>Manque</th><th>Surplus</th></tr>
          </thead>
          <tbody>
            {bilan.objets.map((o) => (
              <tr key={o.objet}>
                <th>{nomObjet(o.objet)}{estFluide(o.objet) && <span className="unite"> (m³)</span>}</th>
                <td className={o.manque > 0 ? 'negatif' : ''}>{o.manque > 0 ? formaterNombre(o.manque) : '—'}</td>
                <td className={o.surplus > 0 ? 'positif' : ''}>{o.surplus > 0 ? formaterNombre(o.surplus) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Détail des manques</h3>
      <Constats constats={bilan.manques} usines={usines} />

      <h3>Détail des surplus</h3>
      <Constats constats={bilan.surplus} usines={usines} />

      {invalides.length > 0 && (
        <>
          <h3>Liaisons qui ne comptent pas</h3>
          <ul className="constats">
            {invalides.map((l) => (
              <li key={l.liaison.id} className="negatif">
                {nomAffiche(usines.find((u) => u.id === l.liaison.source))} →{' '}
                {nomAffiche(usines.find((u) => u.id === l.liaison.cible))} : {l.refus}
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Matériaux de construction (toutes les usines)</h3>
      {bilan.materiaux.length > 0 && (
        <BoutonCopier
          texte={() =>
            ['Matériaux de construction — toutes les usines', ...bilan.materiaux.map((m) => `${formaterNombre(m.quantite, 0)} × ${nomObjet(m.objet)}`)].join('\n')
          }
        />
      )}
      <TableauMateriaux materiaux={bilan.materiaux} />
      {bilan.materiauxAVerifier && (
        <p className="note">* Coût à la longueur des convoyeurs et tuyaux (1 par 2 m) à vérifier en jeu.</p>
      )}

      <p className="note">
        Valeurs aux horloges réglées : une usine en manque n'envoie pas moins pour autant dans ce calcul. Toutes les
        usines de la carte sont comptées.
      </p>
    </aside>
  );
}

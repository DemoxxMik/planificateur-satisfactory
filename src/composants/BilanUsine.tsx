import { useContext, useMemo, useState } from 'react';
import { bilanUsine } from '../calculs/bilan';
import { fonctionnementNoeud } from '../calculs/fonctionnement';
import { formaterDebit, formaterMW, formaterNombre } from '../calculs/format';
import { utilisationGisements } from '../calculs/schema';
import { estFluide, nomObjet } from '../data/donnees';
import { useUsine } from '../etat/usine';
import { ContexteDebits } from './contexteDebits';

/** Solde avec son signe : « +5 », « −5 » ou « 0 » (les restes d'arrondi comptent pour zéro). */
function avecSigne(n: number, formater: (n: number) => string): string {
  if (Math.abs(n) < 1e-9) return formater(0);
  return n > 0 ? `+${formater(n)}` : `−${formater(-n)}`;
}

/**
 * Panneau « Bilan de l'usine » : électricité consommée et produite, ressources brutes extraites,
 * et pour chaque objet ce qui est consommé et produit. Valeurs théoriques aux horloges réglées.
 */
export function BilanUsine() {
  const [ouvert, setOuvert] = useState(true);
  const noeuds = useUsine((s) => s.noeuds);
  const liens = useUsine((s) => s.liens);
  const debits = useContext(ContexteDebits);
  const gisements = useMemo(() => utilisationGisements(noeuds, liens, debits), [debits]);

  // Recalculé seulement quand les réglages changent (pas en déplaçant un nœud).
  const signature = JSON.stringify(noeuds.map((n) => n.data));
  const bilan = useMemo(() => bilanUsine(noeuds.map((n) => fonctionnementNoeud(n.data))), [signature]);
  const { electricite: e } = bilan;
  // Colonnes « Reçu » et « Envoyé » seulement si l'usine a des entrées ou sorties d'usine.
  const echanges = bilan.objets.some((o) => o.recu > 0 || o.envoye > 0);

  if (!ouvert) {
    return (
      <aside className="bilan bilan-replie">
        <button type="button" onClick={() => setOuvert(true)} title="Afficher le bilan de l'usine">
          Bilan
        </button>
      </aside>
    );
  }

  return (
    <aside className="bilan">
      <div className="bilan-titre">
        <h2>Bilan de l'usine</h2>
        <button type="button" onClick={() => setOuvert(false)} title="Replier le bilan">»</button>
      </div>

      <h3>Électricité</h3>
      <table>
        <tbody>
          <tr>
            <th>Consommée</th>
            <td>
              {formaterMW(e.consommee)}
              {e.consommeeMax > e.consommeeMin && (
                <div className="plage">de {formaterMW(e.consommeeMin)} à {formaterMW(e.consommeeMax)}</div>
              )}
            </td>
          </tr>
          <tr><th>Produite</th><td>{formaterMW(e.produite)}</td></tr>
          <tr className={e.solde < -1e-9 ? 'negatif' : 'positif'}>
            <th>Solde</th>
            <td>{avecSigne(e.solde, formaterMW)}</td>
          </tr>
        </tbody>
      </table>

      <h3>Ressources brutes extraites</h3>
      {bilan.extrait.length === 0 ? (
        <p className="vide">Aucune.</p>
      ) : (
        <table>
          <tbody>
            {bilan.extrait.map((f) => (
              <tr key={f.objet}>
                <th>{nomObjet(f.objet)}</th>
                <td>{formaterDebit(f.par_min, estFluide(f.objet))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {gisements.length > 0 && (
        <>
          <h3>Gisements : utilisé / possible</h3>
          <table>
            <tbody>
              {gisements.map((g) => {
                const reste = g.possible - g.utilise;
                return (
                  <tr key={g.objet}>
                    <th>
                      {nomObjet(g.objet)}
                      {reste > 1e-6 && (
                        <div className="plage">{formaterDebit(reste, estFluide(g.objet))} restent sur le gisement</div>
                      )}
                    </th>
                    <td>
                      {formaterNombre(g.utilise)} / {formaterDebit(g.possible, estFluide(g.objet))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}

      <h3>Objets (par minute)</h3>
      {bilan.objets.length === 0 ? (
        <p className="vide">Aucun.</p>
      ) : (
        <table className="bilan-objets">
          <thead>
            <tr>
              <th>Objet</th>
              <th>Consommé</th>
              <th>Produit</th>
              {echanges && <th>Reçu</th>}
              {echanges && <th>Envoyé</th>}
              <th>Solde</th>
            </tr>
          </thead>
          <tbody>
            {bilan.objets.map((o) => (
              <tr key={o.objet}>
                <th>{nomObjet(o.objet)}{estFluide(o.objet) && <span className="unite"> (m³)</span>}</th>
                <td>{formaterNombre(o.consomme)}</td>
                <td>{formaterNombre(o.produit)}</td>
                {echanges && <td>{formaterNombre(o.recu)}</td>}
                {echanges && <td>{formaterNombre(o.envoye)}</td>}
                <td className={o.solde < -1e-9 ? 'negatif' : o.solde > 1e-9 ? 'positif' : ''}>
                  {avecSigne(o.solde, formaterNombre)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="note">
        Valeurs aux horloges réglées, sans tenir compte des manques ni des sorties bloquées. Le produit comprend
        l'extraction. Solde = produit + reçu − consommé − envoyé.
      </p>
    </aside>
  );
}

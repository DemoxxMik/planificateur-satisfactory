import { useState } from 'react';
import { materiauxEnTexte, type ListeMateriaux } from '../../calculs/materiaux';
import type { FondationsEtage } from '../../calculs/plan';
import { useUsine } from '../../etat/usine';
import { AjoutsMateriaux } from './AjoutsMateriaux';
import { BoutonCopier } from './BoutonCopier';
import { DetailMateriaux } from './DetailMateriaux';
import { ReglagesFondations } from './ReglagesFondations';
import { TableauMateriaux } from './TableauMateriaux';

type Props = { liste: ListeMateriaux; fondations: FondationsEtage[] };

/**
 * Panneau « Matériaux de construction » de l'usine ouverte : total par objet, détail par catégorie,
 * réglages des fondations par étage et éléments ajoutés à la main.
 */
export function PanneauMateriaux({ liste, fondations }: Props) {
  const [ouvert, setOuvert] = useState(true);
  const nom = useUsine((s) => s.nom);

  if (!ouvert) {
    return (
      <aside className="bilan bilan-replie">
        <button type="button" onClick={() => setOuvert(true)} title="Afficher les matériaux de construction">
          Matériaux
        </button>
      </aside>
    );
  }

  return (
    <aside className="bilan panneau-materiaux">
      <div className="bilan-titre">
        <h2>Matériaux de construction</h2>
        <button type="button" onClick={() => setOuvert(false)} title="Replier les matériaux">»</button>
      </div>
      <BoutonCopier texte={() => materiauxEnTexte(liste, nom)} />

      <h3>Total</h3>
      <TableauMateriaux materiaux={liste.total} />
      {liste.liensSansLongueur.length > 0 && (
        <p className="negatif">
          ⚠ {liste.liensSansLongueur.length} lien(s) sans longueur : non comptés. Saisissez leur longueur dans le schéma.
        </p>
      )}

      <h3>Par catégorie</h3>
      <DetailMateriaux liste={liste} />

      <h3>Fondations par étage</h3>
      <ReglagesFondations fondations={fondations} />

      <h3>Ajoutés à la main</h3>
      <AjoutsMateriaux />

      <p className="note">
        Liens : longueur au sol d'un centre à l'autre sur le plan (modifiable en sélectionnant le lien dans le
        schéma), plus un convoyeur vertical ou un tuyau entre deux étages.
        {liste.aVerifier && ' * Coût à la longueur des convoyeurs et tuyaux (1 par 2 m) à vérifier en jeu.'}
      </p>
    </aside>
  );
}

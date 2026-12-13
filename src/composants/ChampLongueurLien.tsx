import { useMemo, useState } from 'react';
import { formaterNombre, lireNombre } from '../calculs/format';
import { longueursLiens } from '../calculs/materiaux';
import { disposerPlan } from '../calculs/plan';
import { useUsine } from '../etat/usine';

const LONGUEUR_MAX_M = 100_000;

/**
 * Longueur d'un lien sélectionné, pour les matériaux de construction : calculée sur le plan au sol,
 * ou saisie à la main (champ vidé = retour à la longueur calculée). Affiche aussi la partie verticale entre étages.
 */
export function ChampLongueurLien({ id }: { id: string }) {
  const noeuds = useUsine((s) => s.noeuds);
  const liens = useUsine((s) => s.liens);
  const plan = useUsine((s) => s.plan);
  const changerLongueurLien = useUsine((s) => s.changerLongueurLien);
  const longueur = useMemo(
    () => longueursLiens(liens.filter((l) => l.id === id), disposerPlan(noeuds, plan), plan.etages).get(id),
    [id, noeuds, liens, plan],
  );
  const saisie = longueur?.saisie_m;
  const [texte, setTexte] = useState<string | null>(null);

  function valider() {
    if (texte === null) return;
    const t = texte.trim();
    const n = lireNombre(t);
    if (t === '') changerLongueurLien(id, undefined);
    else if (n !== null && n >= 0 && n <= LONGUEUR_MAX_M) changerLongueurLien(id, n);
    setTexte(null);
  }

  const calculee = longueur?.calculee_m;
  const titre =
    (calculee != null ? `Longueur calculée sur le plan au sol : ${formaterNombre(calculee, 1)} m.` : 'Pas de longueur calculée.') +
    ' Tapez une longueur pour la remplacer ; videz le champ pour revenir à la longueur calculée.';

  return (
    <span className="longueur-lien" title={titre}>
      <input
        className="nodrag champ-nombre"
        type="text"
        inputMode="decimal"
        aria-label="Longueur du lien en mètres"
        placeholder={calculee != null ? formaterNombre(calculee, 1) : '?'}
        value={texte ?? (saisie !== undefined ? formaterNombre(saisie, 1) : '')}
        onChange={(e) => setTexte(e.target.value)}
        onBlur={valider}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      m{saisie !== undefined ? ' ✎' : ''}
      {longueur && longueur.verticale_m > 0 && <> + {formaterNombre(longueur.verticale_m, 1)} m ↕</>}
    </span>
  );
}

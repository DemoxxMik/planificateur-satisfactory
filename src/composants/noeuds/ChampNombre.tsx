import { useEffect, useState } from 'react';
import { formaterNombre, lireNombre } from '../../calculs/format';

type Props = {
  valeur: number;
  /** Chiffres après la virgule affichés. */
  decimales: number;
  /** Appelé pendant la frappe si la valeur est acceptable, et en quittant le champ. */
  onChange: (n: number) => void;
  /** Valeurs appliquées pendant la frappe ; les autres attendent la sortie du champ. */
  estAcceptable?: (n: number) => boolean;
  className?: string;
  titre?: string;
};

/**
 * Champ numérique au format français (virgule acceptée, point aussi).
 * Appliqué en direct si la valeur est acceptable, remis en forme en quittant le champ
 * (Entrée ou clic ailleurs). Un champ vidé revient à la valeur précédente.
 */
export function ChampNombre({ valeur, decimales, onChange, estAcceptable = () => true, className, titre }: Props) {
  const [texte, setTexte] = useState(formaterNombre(valeur, decimales));
  const [enSaisie, setEnSaisie] = useState(false);

  // Suit les changements venus d'ailleurs, sauf pendant la frappe pour ne pas réécrire ce qui est tapé.
  useEffect(() => {
    if (!enSaisie) setTexte(formaterNombre(valeur, decimales));
  }, [valeur, decimales, enSaisie]);

  function saisir(t: string) {
    setTexte(t);
    const n = lireNombre(t);
    if (n !== null && estAcceptable(n)) onChange(n);
  }

  function valider() {
    setEnSaisie(false);
    const n = lireNombre(texte);
    if (n !== null) onChange(n);
  }

  return (
    <input
      className={`nodrag champ-nombre ${className ?? ''}`}
      type="text"
      inputMode="decimal"
      title={titre}
      value={texte}
      onChange={(e) => saisir(e.target.value)}
      onFocus={() => setEnSaisie(true)}
      onBlur={valider}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
}

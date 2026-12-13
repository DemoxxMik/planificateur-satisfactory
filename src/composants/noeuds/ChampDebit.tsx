import { HORLOGE_MAX, horlogePourDebit } from '../../calculs/debits';
import { formaterDebit } from '../../calculs/format';
import { ChampNombre } from './ChampNombre';

type Props = {
  /** Débit de l'objet visé à 100 % d'horloge. */
  debitA100: number;
  horloge: number;
  fluide: boolean;
  /** Reçoit l'horloge qui donne le débit tapé (bornée entre 1 % et 250 %). */
  onHorloge: (horloge: number) => void;
};

/** Débit par minute modifiable : taper un débit règle l'horloge en conséquence. */
export function ChampDebit({ debitA100, horloge, fluide, onHorloge }: Props) {
  const max = debitA100 * HORLOGE_MAX;
  return (
    <span className="saisie-ligne">
      <ChampNombre
        className="champ-debit"
        valeur={debitA100 * horloge}
        decimales={4}
        titre={`Maximum à 250 % : ${formaterDebit(max, fluide)}`}
        estAcceptable={(n) => n > 0 && n <= max}
        onChange={(n) => onHorloge(horlogePourDebit(n, debitA100))}
      />
      {fluide ? 'm³/min' : '/min'}
    </span>
  );
}

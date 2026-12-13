import { bornerHorloge, HORLOGE_MAX, HORLOGE_MIN } from '../../calculs/debits';
import { ChampNombre } from './ChampNombre';

type Props = {
  /** Horloge en fraction (1 = 100 %). */
  horloge: number;
  onChange: (horloge: number) => void;
};

/** Vitesse d'horloge en pourcentage (1 à 250 %), par curseur ou saisie. */
export function ChampHorloge({ horloge, onChange }: Props) {
  return (
    <label className="champ-horloge">
      Horloge
      <span className="saisie-ligne">
        <input
          className="nodrag"
          type="range"
          min={HORLOGE_MIN * 100}
          max={HORLOGE_MAX * 100}
          step={1}
          value={horloge * 100}
          onChange={(e) => onChange(Number(e.target.value) / 100)}
        />
        <ChampNombre
          valeur={horloge * 100}
          decimales={4}
          estAcceptable={(p) => p >= HORLOGE_MIN * 100 && p <= HORLOGE_MAX * 100}
          onChange={(p) => onChange(bornerHorloge(p / 100))}
        />
        %
      </span>
    </label>
  );
}

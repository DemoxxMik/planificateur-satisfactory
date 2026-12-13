import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ToucheReact, type RefObject } from 'react';
import type { XYPosition } from '@xyflow/react';
import { dansUnChamp } from './clavier';
import { grouperElements } from './recherche';
import { useAjoutElement } from './useAjoutElement';

type Props = {
  zoneEditeur: RefObject<HTMLDivElement | null>;
};

const LARGEUR = 300;
const HAUTEUR_MAX = 360;

/**
 * Fenêtre de recherche rapide, comme Maj+A dans Blender : Maj + la touche en haut à gauche
 * des lettres (A sur un clavier AZERTY, Q sur un clavier QWERTY). On tape, on choisit avec
 * les flèches et Entrée (ou un clic), et l'élément est posé sous la souris.
 */
export function RechercheRapide({ zoneEditeur }: Props) {
  const [ouverte, setOuverte] = useState<XYPosition | null>(null);
  const [recherche, setRecherche] = useState('');
  const [actif, setActif] = useState(0);
  const souris = useRef<XYPosition | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const listeRef = useRef<HTMLUListElement>(null);
  const ajouter = useAjoutElement(zoneEditeur);

  const groupes = useMemo(() => grouperElements(recherche), [recherche]);
  const elements = useMemo(() => groupes.flatMap((g) => g.elements), [groupes]);

  // Position de la souris dans l'éditeur : l'élément y sera posé.
  useEffect(() => {
    const zone = zoneEditeur.current;
    if (!zone) return;
    const suivre = (e: PointerEvent) => (souris.current = { x: e.clientX, y: e.clientY });
    const quitter = () => (souris.current = null);
    zone.addEventListener('pointermove', suivre);
    zone.addEventListener('pointerleave', quitter);
    return () => {
      zone.removeEventListener('pointermove', suivre);
      zone.removeEventListener('pointerleave', quitter);
    };
  }, [zoneEditeur]);

  // Maj + touche physique « KeyQ » : A en AZERTY, Q en QWERTY.
  useEffect(() => {
    function touche(e: KeyboardEvent) {
      if (e.code !== 'KeyQ' || !e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || dansUnChamp(e.target)) return;
      e.preventDefault();
      const zone = zoneEditeur.current?.getBoundingClientRect();
      const point = souris.current ?? (zone ? { x: zone.left + zone.width / 2, y: zone.top + zone.height / 2 } : { x: 200, y: 200 });
      setRecherche('');
      setActif(0);
      setOuverte(point);
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [zoneEditeur]);

  useEffect(() => {
    if (ouverte) champ.current?.focus();
  }, [ouverte]);

  // Garde l'élément actif visible quand on descend avec les flèches.
  useEffect(() => {
    listeRef.current?.querySelector('.actif')?.scrollIntoView({ block: 'nearest' });
  }, [actif]);

  if (!ouverte) return null;

  function choisir(elementId: string) {
    const point = souris.current ?? undefined;
    setOuverte(null);
    ajouter(elementId, point);
  }

  function toucheListe(e: ToucheReact) {
    if (e.key === 'Escape') setOuverte(null);
    else if (e.key === 'ArrowDown') setActif((i) => Math.min(elements.length - 1, i + 1));
    else if (e.key === 'ArrowUp') setActif((i) => Math.max(0, i - 1));
    else if (e.key === 'Enter' && elements[actif]) choisir(elements[actif].id);
    else return;
    e.preventDefault();
  }

  // La fenêtre reste dans l'écran.
  const gauche = Math.min(Math.max(8, ouverte.x - LARGEUR / 2), window.innerWidth - LARGEUR - 8);
  const haut = Math.min(Math.max(8, ouverte.y - 20), window.innerHeight - HAUTEUR_MAX - 60);

  let index = -1;
  return (
    <div className="recherche-fond" onMouseDown={() => setOuverte(null)}>
      <div
        className="recherche-rapide"
        style={{ left: gauche, top: haut, width: LARGEUR }}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Ajouter un élément"
      >
        <input
          ref={champ}
          type="search"
          placeholder="Ajouter un élément…"
          value={recherche}
          onChange={(e) => {
            setRecherche(e.target.value);
            setActif(0);
          }}
          onKeyDown={toucheListe}
        />
        <ul ref={listeRef} style={{ maxHeight: HAUTEUR_MAX }}>
          {groupes.map((g) => (
            <li key={g.libelle}>
              <div className="recherche-famille">{g.libelle}</div>
              <ul>
                {g.elements.map((el) => {
                  index++;
                  const i = index;
                  return (
                    <li key={el.id}>
                      <button
                        type="button"
                        className={i === actif ? 'actif' : undefined}
                        onMouseEnter={() => setActif(i)}
                        onClick={() => choisir(el.id)}
                      >
                        {el.nom}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
          {elements.length === 0 && <li className="vide">Aucun élément trouvé.</li>}
        </ul>
      </div>
    </div>
  );
}

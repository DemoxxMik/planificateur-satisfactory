import { useMemo, useState, type RefObject } from 'react';
import { grouperElements } from './recherche';
import { useAjoutElement } from './useAjoutElement';

type Props = {
  /** Zone de l'éditeur : l'élément ajouté est placé au centre de la vue. */
  zoneEditeur: RefObject<HTMLDivElement | null>;
};

/** Panneau de gauche : liste des éléments par famille, avec recherche. */
export function PanneauAjout({ zoneEditeur }: Props) {
  const [recherche, setRecherche] = useState('');
  const ajouter = useAjoutElement(zoneEditeur);
  const groupes = useMemo(() => grouperElements(recherche), [recherche]);

  return (
    <aside className="panneau-ajout">
      <input
        type="search"
        placeholder="Rechercher un élément…"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
      />
      {groupes.map((g) => (
        <section key={g.libelle}>
          <h3>{g.libelle}</h3>
          <ul>
            {g.elements.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => ajouter(e.id)}>{e.nom}</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groupes.length === 0 && <p className="vide">Aucun élément trouvé.</p>}
    </aside>
  );
}

import { useState } from 'react';
import type { UsineCarte } from '../../calculs/carte';
import { useAffichage } from '../../etat/affichage';
import { useBibliotheque } from '../../etat/bibliotheque';
import { useCarte } from '../../etat/carte';
import { choisirFichierTexte } from '../../fichiers/dialogues';

type Props = { usines: UsineCarte[] };

/** Panneau de gauche de la carte : mes usines, celles des autres joueurs, import d'une usine d'un autre joueur. */
export function PanneauCarte({ usines }: Props) {
  const ouvrir = useBibliotheque((s) => s.ouvrir);
  const changerOnglet = useAffichage((s) => s.changerOnglet);
  const externes = useCarte((s) => s.externes);
  const message = useCarte((s) => s.message);
  const { importerExterne, retirerExterne, afficherMessage } = useCarte.getState();
  const [joueur, setJoueur] = useState('');

  const miennes = usines.filter((u) => !u.joueur);
  const autres = usines.filter((u) => u.joueur);

  async function importerFichier() {
    try {
      const texte = await choisirFichierTexte();
      if (texte !== null) importerExterne(joueur.trim(), texte);
    } catch (e) {
      afficherMessage(`Import impossible.\n${String(e)}`);
    }
  }

  function retirer(id: string, nom: string) {
    if (window.confirm(`Retirer « ${nom} » de la carte ? Ses liaisons seront retirées aussi.`)) retirerExterne(id);
  }

  return (
    <aside className="panneau-ajout panneau-carte">
      <h3>Mes usines</h3>
      <ul>
        {miennes.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              title="Ouvrir le schéma de cette usine"
              onClick={() => {
                ouvrir(u.id);
                changerOnglet('schema');
              }}
            >
              {u.nom}
            </button>
          </li>
        ))}
      </ul>

      <h3>Usines des autres joueurs</h3>
      {autres.length === 0 && <p className="vide">Aucune pour l'instant.</p>}
      <ul>
        {autres.map((u) => (
          <li key={u.id} className="usine-externe">
            <span>
              {u.nom} <span className="joueur">{u.joueur}</span>
            </span>
            <button type="button" className="danger" title="Retirer de la carte" onClick={() => retirer(u.id, u.nom)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      {externes.length > autres.length && (
        <p className="vide">{externes.length - autres.length} usine(s) importée(s) n'ont pas pu être relues.</p>
      )}

      <h3>Importer l'usine d'un joueur</h3>
      <div className="import-externe">
        <input
          type="text"
          placeholder="Nom du joueur"
          value={joueur}
          onChange={(e) => setJoueur(e.target.value)}
          aria-label="Nom du joueur"
        />
        <button type="button" disabled={!joueur.trim()} onClick={() => void importerFichier()}>
          Choisir le fichier .json…
        </button>
        <p className="vide">
          Le fichier est celui que l'autre joueur a exporté. Réimporter la même usine du même joueur la met à jour.
        </p>
      </div>

      {message && (
        <div className="message-carte" role="alert">
          <span>{message}</span>
          <button type="button" onClick={() => afficherMessage(null)} aria-label="Fermer">✕</button>
        </div>
      )}

      <h3>Relier</h3>
      <p className="vide">
        Tirez d'une sortie (à droite d'une usine) vers l'entrée d'une autre usine : même objet, même type de
        branchement. Suppr ou Alt+clic retire une liaison.
      </p>
    </aside>
  );
}

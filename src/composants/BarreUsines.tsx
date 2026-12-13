import { useAffichage } from '../etat/affichage';
import { useBibliotheque } from '../etat/bibliotheque';
import { useUsine } from '../etat/usine';
import { choisirFichierTexte, enregistrerTexte } from '../fichiers/dialogues';

/** Barre du haut : onglets, choix de l'usine, nom, nouvelle, supprimer, exporter, importer. */
export function BarreUsines() {
  const idOuverte = useUsine((s) => s.id);
  const nom = useUsine((s) => s.nom);
  const renommer = useUsine((s) => s.renommer);
  const { usines, message, nouvelleUsine, ouvrir, supprimer, importer, exporterOuverte, fermerMessage, afficherMessage } =
    useBibliotheque();
  const onglet = useAffichage((s) => s.onglet);
  const changerOnglet = useAffichage((s) => s.changerOnglet);

  function demanderSuppression() {
    if (window.confirm(`Supprimer l'usine « ${nom} » ? Cette action est définitive (pensez à l'exporter avant).`)) {
      supprimer(idOuverte);
    }
  }

  async function importerFichier() {
    try {
      const texte = await choisirFichierTexte();
      if (texte !== null) importer(texte);
    } catch (e) {
      afficherMessage(`Import impossible.\n${String(e)}`);
    }
  }

  async function exporter() {
    const { nomFichier, contenu } = exporterOuverte();
    const erreur = await enregistrerTexte(nomFichier, contenu);
    if (erreur) afficherMessage(erreur);
  }

  return (
    <header className="barre-haut">
      <nav className="onglets" aria-label="Vue">
        <button type="button" className={onglet === 'schema' ? 'actif' : ''} onClick={() => changerOnglet('schema')}>
          Schéma
        </button>
        <button type="button" className={onglet === 'plan' ? 'actif' : ''} onClick={() => changerOnglet('plan')}>
          Plan au sol
        </button>
        <button type="button" className={onglet === 'carte' ? 'actif' : ''} onClick={() => changerOnglet('carte')}>
          Carte des usines
        </button>
      </nav>
      <select
        className="liste-usines"
        value={idOuverte}
        onChange={(e) => ouvrir(e.target.value)}
        aria-label="Usine ouverte"
        title="Passer à une autre usine"
      >
        {usines.map((u) => (
          <option key={u.id} value={u.id}>
            {u.id === idOuverte ? nom : u.fichier.nom}
          </option>
        ))}
      </select>
      <input
        className="nom-usine"
        value={nom}
        onChange={(e) => renommer(e.target.value)}
        aria-label="Nom de l'usine"
        title="Renommer l'usine"
      />
      <div className="boutons">
        <button type="button" onClick={nouvelleUsine}>Nouvelle</button>
        <button type="button" onClick={() => void exporter()} title="Enregistrer l'usine dans un fichier .json">
          Exporter
        </button>
        <button type="button" onClick={() => void importerFichier()} title="Ouvrir un fichier .json d'usine">
          Importer
        </button>
        <button type="button" className="danger" onClick={demanderSuppression}>Supprimer</button>
      </div>
      {message && (
        <div className="message" role="alert">
          <span>{message}</span>
          <button type="button" onClick={fermerMessage} aria-label="Fermer">✕</button>
        </div>
      )}
    </header>
  );
}

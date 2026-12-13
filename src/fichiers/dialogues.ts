// Export et import de fichiers d'usine : boîtes de dialogue natives de Windows dans
// l'application de bureau, téléchargement et choix de fichier du navigateur sinon.
import { apiBureau } from './bureau';

/** Téléchargement du navigateur. */
function telecharger(nomFichier: string, contenu: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nomFichier;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Enregistre un texte dans un fichier choisi par l'utilisateur.
 * Renvoie un message à afficher en cas d'erreur, sinon null (enregistré ou annulé).
 */
export async function enregistrerTexte(nomFichier: string, contenu: string): Promise<string | null> {
  const bureau = apiBureau();
  if (!bureau) {
    telecharger(nomFichier, contenu);
    return null;
  }
  try {
    const r = await bureau.enregistrerFichier(nomFichier, contenu);
    return r && 'erreur' in r ? `Export impossible.\n${r.erreur}` : null;
  } catch (e) {
    return `Export impossible.\n${String(e)}`;
  }
}

/** Choix de fichier du navigateur ; null si annulé. */
function choisirDansNavigateur(): Promise<string | null> {
  return new Promise((resoudre) => {
    const champ = document.createElement('input');
    champ.type = 'file';
    champ.accept = '.json,application/json';
    champ.addEventListener('change', () => {
      const fichier = champ.files?.[0];
      resoudre(fichier ? fichier.text() : null);
    });
    champ.addEventListener('cancel', () => resoudre(null));
    champ.click();
  });
}

/**
 * Demande un fichier .json et renvoie son texte ; null si l'utilisateur annule.
 * Lève une erreur si le fichier ne peut pas être lu.
 */
export async function choisirFichierTexte(): Promise<string | null> {
  const bureau = apiBureau();
  return bureau ? bureau.ouvrirFichier() : choisirDansNavigateur();
}

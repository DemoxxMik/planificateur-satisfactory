// Application de bureau (Electron) : la sauvegarde est rangée dans un dossier de fichiers
// au lieu du stockage du navigateur. Ce module découpe la sauvegarde en fichiers et la
// recompose ; l'écriture sur le disque est faite par le processus principal d'Electron
// (electron/principal.cjs), joint par le preload (electron/preload.cjs) sous `window.bureau`.
//
// Dans le dossier « Plans Satisfactory » :
//   bibliotheque.json   usine ouverte, ordre des usines, carte des usines ;
//   usines/<id>.json    une usine, au format des fichiers exportés (importable telle quelle).

/** Contenu du dossier tel que le processus principal le lit et l'écrit (textes JSON). */
export type DossierBureau = {
  /** Texte de bibliotheque.json, ou null s'il n'existe pas (premier lancement). */
  index: string | null;
  /** Texte de chaque fichier du sous-dossier usines/, rangé par identifiant (nom du fichier sans .json). */
  usines: Record<string, string>;
};

/** Réponse d'une boîte de dialogue d'enregistrement : chemin choisi, erreur, ou null si annulée. */
export type ResultatEnregistrement = { chemin: string } | { erreur: string } | null;

/** Fonctions offertes par le preload d'Electron. */
export type ApiBureau = {
  /** Dossier de sauvegarde (pour l'afficher). */
  dossier: string;
  lireDossier: () => DossierBureau;
  /** Écrit le dossier ; renvoie un message d'erreur, ou null. */
  ecrireDossier: (d: DossierBureau) => string | null;
  /** Boîte de dialogue « Enregistrer sous » puis écriture du fichier. */
  enregistrerFichier: (nomPropose: string, contenu: string) => Promise<ResultatEnregistrement>;
  /** Boîte de dialogue « Ouvrir » ; texte du fichier, ou null si annulée. */
  ouvrirFichier: () => Promise<string | null>;
};

declare global {
  interface Window {
    /** Présent seulement dans l'application de bureau. */
    bureau?: ApiBureau;
  }
}

/** API de l'application de bureau, ou undefined dans le navigateur. */
export function apiBureau(): ApiBureau | undefined {
  return typeof window === 'undefined' ? undefined : window.bureau;
}

/** Contenu de bibliotheque.json. */
type IndexBureau = {
  version: number;
  active: string;
  /** Ordre des usines dans la liste. */
  ordre: string[];
  carte?: unknown;
};

type SauvegardeBrute = { version: number; active: string; usines: { id: string; fichier: unknown }[]; carte?: unknown };

/** Découpe une sauvegarde en fichiers. */
export function decouperSauvegarde(s: SauvegardeBrute): DossierBureau {
  const index: IndexBureau = { version: s.version, active: s.active, ordre: s.usines.map((u) => u.id), carte: s.carte };
  const usines: Record<string, string> = {};
  for (const u of s.usines) usines[u.id] = JSON.stringify(u.fichier, null, 2);
  return { index: JSON.stringify(index, null, 2), usines };
}

const lireJson = (texte: string): unknown => {
  try {
    return JSON.parse(texte);
  } catch {
    return undefined;
  }
};

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Recompose la sauvegarde à partir des fichiers ; null s'il n'y a rien (premier lancement).
 * Les usines suivent l'ordre de bibliotheque.json ; celles qui n'y sont pas (fichier déposé
 * à la main dans le dossier) viennent ensuite. Les fichiers illisibles sont écartés.
 */
export function assemblerSauvegarde(d: DossierBureau): SauvegardeBrute | null {
  const brut = d.index === null ? undefined : lireJson(d.index);
  const index = estObjet(brut) ? brut : {};
  const ids = Object.keys(d.usines);
  if (d.index === null && ids.length === 0) return null;

  const ordre = Array.isArray(index.ordre) ? index.ordre.filter((id): id is string => typeof id === 'string') : [];
  const rangs = new Map(ordre.map((id, i) => [id, i]));
  const tries = [...ids].sort((a, b) => (rangs.get(a) ?? Infinity) - (rangs.get(b) ?? Infinity) || a.localeCompare(b));
  const usines = tries
    .map((id) => ({ id, fichier: lireJson(d.usines[id]) }))
    .filter((u) => estObjet(u.fichier));

  return {
    version: typeof index.version === 'number' ? index.version : 1,
    active: typeof index.active === 'string' ? index.active : '',
    usines,
    carte: index.carte,
  };
}

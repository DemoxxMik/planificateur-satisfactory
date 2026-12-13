// Sauvegarde de toutes les usines : dans le dossier « Plans Satisfactory » des Documents
// pour l'application de bureau (voir bureau.ts), dans le stockage du navigateur (localStorage) sinon.
// Chaque usine y est rangée dans le même format que les fichiers exportés.
import { apiBureau, assemblerSauvegarde, decouperSauvegarde } from './bureau';
import { importerUsine, type FichierUsine } from './format';
import type { Liaison } from '../calculs/carte';
import type { ContenuUsine } from '../etat/usine';

const CLE = 'planificateur-satisfactory';
const VERSION_SAUVEGARDE = 1;

export type UsineEnregistree = { id: string; fichier: FichierUsine };

/** Usine d'un autre joueur, importée pour la carte (lecture seule). */
export type UsineExterne = { id: string; joueur: string; fichier: FichierUsine };

/** Carte des usines : place de chaque usine, liaisons et usines des autres joueurs. */
export type CarteEnregistree = {
  positions: Record<string, { x: number; y: number }>;
  liaisons: Liaison[];
  externes: UsineExterne[];
};

export const CARTE_VIDE: CarteEnregistree = { positions: {}, liaisons: [], externes: [] };

export type Sauvegarde = {
  version: typeof VERSION_SAUVEGARDE;
  /** Usine ouverte à la dernière visite. */
  active: string;
  usines: UsineEnregistree[];
  /** Absente des sauvegardes faites avant la carte des usines. */
  carte?: CarteEnregistree;
};

/** Garde la sauvegarde si elle a la bonne forme. */
function verifierSauvegarde(s: unknown): Sauvegarde | null {
  if (typeof s !== 'object' || s === null || !('usines' in s) || !Array.isArray(s.usines)) return null;
  return s as Sauvegarde;
}

/**
 * Lit la sauvegarde ; null s'il n'y en a pas ou si elle est illisible.
 * Application de bureau : dossier « Plans Satisfactory » ; navigateur : localStorage.
 */
export function lireSauvegarde(): Sauvegarde | null {
  try {
    const bureau = apiBureau();
    if (bureau) return verifierSauvegarde(assemblerSauvegarde(bureau.lireDossier()));
    const texte = localStorage.getItem(CLE);
    if (!texte) return null;
    return verifierSauvegarde(JSON.parse(texte));
  } catch {
    return null;
  }
}

/** Écrit la sauvegarde ; renvoie un message d'erreur si l'écriture est refusée (stockage plein, disque…). */
export function ecrireSauvegarde(s: Sauvegarde): string | null {
  const bureau = apiBureau();
  if (bureau) {
    try {
      const erreur = bureau.ecrireDossier(decouperSauvegarde(s));
      return erreur && `Impossible d'enregistrer dans ${bureau.dossier}.\n${erreur}`;
    } catch (e) {
      return `Impossible d'enregistrer dans ${bureau.dossier}.\n${String(e)}`;
    }
  }
  try {
    localStorage.setItem(CLE, JSON.stringify(s));
    return null;
  } catch {
    return "Impossible d'enregistrer dans le navigateur (stockage plein ?). Exportez vos usines en fichier pour ne rien perdre.";
  }
}

export function nouvelleSauvegarde(active: string, usines: UsineEnregistree[], carte: CarteEnregistree): Sauvegarde {
  return { version: VERSION_SAUVEGARDE, active, usines, carte };
}

const estTexte = (v: unknown): v is string => typeof v === 'string';
const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Relit la carte d'une sauvegarde en écartant ce qui est abîmé. */
export function lireCarte(s: Sauvegarde | null): CarteEnregistree {
  const c: unknown = s?.carte;
  if (!estObjet(c)) return CARTE_VIDE;
  const positions: CarteEnregistree['positions'] = {};
  if (estObjet(c.positions)) {
    for (const [id, p] of Object.entries(c.positions)) {
      if (estObjet(p) && Number.isFinite(p.x) && Number.isFinite(p.y)) positions[id] = { x: Number(p.x), y: Number(p.y) };
    }
  }
  const liaisons = (Array.isArray(c.liaisons) ? c.liaisons : []).filter(
    (l): l is Liaison =>
      estObjet(l) && estTexte(l.id) && estTexte(l.source) && estTexte(l.sortie) && estTexte(l.cible) && estTexte(l.entree),
  );
  const externes = (Array.isArray(c.externes) ? c.externes : []).filter(
    (u): u is UsineExterne => estObjet(u) && estTexte(u.id) && estTexte(u.joueur) && estObjet(u.fichier),
  );
  return { positions, liaisons, externes };
}

/** Relit une usine enregistrée ; null si elle est abîmée. */
export function relireUsine(u: UsineEnregistree): ContenuUsine | null {
  const r = importerUsine(u.fichier);
  return r.ok ? r.usine : null;
}

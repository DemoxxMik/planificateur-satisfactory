// Mise en mots des avertissements d'un nœud (voir src/calculs/diagnostic.ts).
import type { Diagnostic, MotifDiagnostic } from '../../calculs/diagnostic';
import { formaterDebit, formaterNombre } from '../../calculs/format';
import { estFluide, nomObjet } from '../../data/donnees';

const debit = (q: number, objet: string) => formaterDebit(q, estFluide(objet));

export function titreDiagnostic(d: Diagnostic): string {
  if (d.niveau === 'arret') return "À l'arrêt";
  if (d.niveau === 'ralenti') return `Tourne à ${formaterNombre(d.marche * 100, 0)} %`;
  return d.marche < 1 - 1e-6 ? `Utilisé à ${formaterNombre(d.marche * 100, 0)} %` : 'À noter';
}

export function texteMotif(m: MotifDiagnostic): string {
  switch (m.genre) {
    case 'manque':
      return m.disponible <= 1e-6
        ? `Ne reçoit pas de ${nomObjet(m.objet)} (il en faut ${debit(m.besoin, m.objet)}).`
        : `Manque de ${nomObjet(m.objet)} : ${debit(m.disponible, m.objet)} au mieux, il en faut ${debit(m.besoin, m.objet)}.`;
    case 'hors_recette':
      return `Reçoit ${nomObjet(m.objet)}, qui n'est pas dans sa recette : refusé.`;
    case 'sortie_non_branchee':
      return m.objet ? `Sortie ${nomObjet(m.objet)} non branchée : tout s'arrête.` : 'Sortie non branchée : rien ne passe.';
    case 'sortie_bloquee':
      return `L'aval ne prend que ${debit(m.envoye, m.objet)} de ${nomObjet(m.objet)} sur ${debit(m.voulu, m.objet)} possibles.`;
    case 'extraction_partielle': {
      const reste = Math.max(0, m.possible - m.utilise);
      return (
        `Peut extraire ${debit(m.possible, m.objet)} · l'usine en utilise ${debit(m.utilise, m.objet)} · ` +
        (m.filon ? `${debit(reste, m.objet)} restent sur le gisement.` : `${debit(reste, m.objet)} non utilisés.`)
      );
    }
    case 'lien_trop_petit':
      return `Sortie limitée par le ${estFluide(m.objet) ? 'tuyau' : 'convoyeur'} : il porte ${debit(m.capacite, m.objet)}, il en faudrait ${debit(m.voulu, m.objet)}. Prenez un niveau supérieur.`;
    case 'approvisionnement_partage':
      return "Reçoit moins que possible : l'amont partage son débit avec d'autres branches.";
    case 'recoit_moins':
      return `Reçoit ${debit(m.recu, m.objet)} de ${nomObjet(m.objet)} sur ${debit(m.attendu, m.objet)} prévus.`;
  }
}

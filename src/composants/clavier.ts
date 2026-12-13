/** Vrai si la touche est tapée dans un champ : les raccourcis de l'éditeur ne s'appliquent pas. */
export function dansUnChamp(cible: EventTarget | null): boolean {
  return cible instanceof HTMLElement && (cible.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(cible.tagName));
}

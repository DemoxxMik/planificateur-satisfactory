import { useEffect, useState } from 'react';

type Props = { texte: () => string };

/** Copie un texte dans le presse-papiers et le confirme quelques secondes. */
export function BoutonCopier({ texte }: Props) {
  const [etat, setEtat] = useState<'' | 'copie' | 'erreur'>('');

  useEffect(() => {
    if (!etat) return;
    const t = window.setTimeout(() => setEtat(''), 2000);
    return () => window.clearTimeout(t);
  }, [etat]);

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte());
      setEtat('copie');
    } catch {
      setEtat('erreur');
    }
  }

  return (
    <button type="button" onClick={copier} title="Copier la liste en texte">
      {etat === 'copie' ? 'Copié ✓' : etat === 'erreur' ? 'Copie impossible' : 'Copier la liste'}
    </button>
  );
}

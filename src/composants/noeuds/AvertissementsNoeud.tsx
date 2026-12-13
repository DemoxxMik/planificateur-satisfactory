import { useNodeId } from '@xyflow/react';
import { useDiagnostic } from '../contexteDebits';
import { texteMotif, titreDiagnostic } from './textesDiagnostic';

/** Avertissement en bas d'un nœud qui ne tourne pas normalement : son état et pourquoi. */
export function AvertissementsNoeud() {
  const diagnostic = useDiagnostic(useNodeId());
  if (!diagnostic) return null;
  return (
    <div className={`avertissements-noeud niveau-${diagnostic.niveau}`}>
      <div className="avertissement-titre">
        {diagnostic.niveau === 'info' ? 'ℹ' : '⚠'} {titreDiagnostic(diagnostic)}
      </div>
      {diagnostic.motifs.length > 0 && (
        <ul>
          {diagnostic.motifs.map((m, i) => (
            <li key={i}>{texteMotif(m)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

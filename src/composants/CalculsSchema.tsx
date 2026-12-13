import { useMemo, type ReactNode } from 'react';
import { debitsDuSchema, diagnosticsDuSchema } from '../calculs/schema';
import { useUsine } from '../etat/usine';
import { ContexteDebits, ContexteDiagnostics } from './contexteDebits';

/**
 * Calcule les débits et les avertissements de l'usine ouverte, et les fournit à l'éditeur (liens, nœuds)
 * et au bilan de l'usine. Recalculés seulement quand les réglages ou les liens changent
 * (pas quand on déplace un nœud ou qu'on change la sélection).
 */
export function CalculsSchema({ children }: { children: ReactNode }) {
  const noeuds = useUsine((s) => s.noeuds);
  const liens = useUsine((s) => s.liens);
  const signature = JSON.stringify([
    noeuds.map((n) => [n.id, n.data]),
    liens.map((l) => [l.id, l.source, l.sourceHandle, l.target, l.targetHandle, l.data?.type, l.data?.niveau]),
  ]);
  const debits = useMemo(() => debitsDuSchema(noeuds, liens), [signature]);
  const diagnostics = useMemo(() => diagnosticsDuSchema(noeuds, liens, debits), [debits]);
  return (
    <ContexteDebits.Provider value={debits}>
      <ContexteDiagnostics.Provider value={diagnostics}>{children}</ContexteDiagnostics.Provider>
    </ContexteDebits.Provider>
  );
}

import { useMemo } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { bilanGlobal, type Liaison } from '../../calculs/carte';
import { useCarte, versLiaison } from '../../etat/carte';
import { CarteUsines } from './CarteUsines';
import { PanneauBilanGlobal } from './PanneauBilanGlobal';
import { PanneauCarte } from './PanneauCarte';
import { useUsinesCarte } from './useUsinesCarte';

/** Onglet « Carte des usines » : liste des usines à gauche, carte au centre, bilan global à droite. */
export function VueCarte() {
  const usines = useUsinesCarte();
  const liens = useCarte((s) => s.liens);
  const liaisons = useMemo(() => liens.map(versLiaison).filter((l): l is Liaison => l !== null), [liens]);
  const bilan = useMemo(() => bilanGlobal(usines, liaisons), [usines, liaisons]);

  return (
    <ReactFlowProvider>
      <PanneauCarte usines={usines} />
      <main className="zone-editeur">
        <CarteUsines usines={usines} liaisons={liaisons} bilan={bilan} />
      </main>
      <PanneauBilanGlobal usines={usines} bilan={bilan} />
    </ReactFlowProvider>
  );
}

import { useCallback, useEffect, useMemo, type MouseEvent } from 'react';
import { Background, Controls, MiniMap, ReactFlow, type Connection, type NodeTypes } from '@xyflow/react';
import { verifierLiaison, type BilanGlobal, type Liaison, type UsineCarte } from '../../calculs/carte';
import { formaterDebit } from '../../calculs/format';
import { estFluide } from '../../data/donnees';
import { useCarte, versLiaison, type LienCarte, type NoeudCarte } from '../../etat/carte';
import { ContexteCarte } from './contexteCarte';
import { NoeudCarteUsine } from './NoeudCarteUsine';

const typesNoeuds: NodeTypes = { usine: NoeudCarteUsine };

type Props = { usines: UsineCarte[]; liaisons: Liaison[]; bilan: BilanGlobal };

/**
 * Carte des usines : chaque usine est un nœud, ses entrées et sorties d'usine sont ses branchements.
 * On relie une sortie à l'entrée d'une autre usine (même objet, même type) ; Suppr ou Alt+clic retire une liaison.
 */
export function CarteUsines({ usines, liaisons, bilan }: Props) {
  const noeuds = useCarte((s) => s.noeuds);
  const liens = useCarte((s) => s.liens);
  const { accorder, appliquerChangementsNoeuds, appliquerChangementsLiens, relier, supprimerLiaison, afficherMessage } =
    useCarte.getState();

  // Une usine par nœud : les nouvelles sont posées, les supprimées retirées.
  const ids = usines.map((u) => u.id).join('|');
  useEffect(() => accorder(ids ? ids.split('|') : []), [ids, accorder]);

  const donnees = useMemo(() => ({ usines: new Map(usines.map((u) => [u.id, u])), bilan }), [usines, bilan]);

  // Étiquette et couleur de chaque liaison : débit transmis, en rouge si l'entrée n'est pas servie ou si la liaison ne compte plus.
  const liensAffiches = useMemo<LienCarte[]>(
    () =>
      liens.map((l) => {
        const etat = bilan.liaisons.find((x) => x.liaison.id === l.id);
        if (!etat) return l;
        const sortie = donnees.usines.get(l.source)?.sorties.find((p) => p.id === etat.liaison.sortie);
        if (etat.refus) {
          return { ...l, label: etat.refus, className: `liaison liaison-invalide liaison-${sortie?.type ?? 'convoyeur'}` };
        }
        const fluide = etat.objet ? estFluide(etat.objet) : false;
        const manque = etat.envoye < etat.attendu - 1e-6;
        const label = manque
          ? `${formaterDebit(etat.envoye, fluide)} sur ${formaterDebit(etat.attendu, fluide)}`
          : formaterDebit(etat.attendu, fluide);
        return { ...l, label, className: `liaison liaison-${sortie?.type ?? 'convoyeur'}${manque ? ' liaison-manque' : ''}` };
      }),
    [liens, bilan, donnees],
  );

  const connecter = useCallback(
    (c: Connection) => {
      const proposee = versLiaison(c);
      if (!proposee) return;
      const refus = verifierLiaison(usines, liaisons, proposee);
      if (refus) afficherMessage(`Liaison refusée : ${refus}`);
      else {
        afficherMessage(null);
        relier(proposee);
      }
    },
    [usines, liaisons, relier, afficherMessage],
  );

  const clicLien = useCallback(
    (evenement: MouseEvent, lien: LienCarte) => {
      if (evenement.altKey) supprimerLiaison(lien.id);
    },
    [supprimerLiaison],
  );

  return (
    <ContexteCarte.Provider value={donnees}>
      <ReactFlow<NoeudCarte, LienCarte>
        nodes={noeuds}
        edges={liensAffiches}
        nodeTypes={typesNoeuds}
        onNodesChange={appliquerChangementsNoeuds}
        onEdgesChange={appliquerChangementsLiens}
        onConnect={connecter}
        onEdgeClick={clicLien}
        deleteKeyCode="Delete"
        fitView
      >
        <Background gap={16} />
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </ContexteCarte.Provider>
  );
}

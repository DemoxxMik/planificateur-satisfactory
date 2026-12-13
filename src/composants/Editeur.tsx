import { useCallback, useContext, useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  Background,
  ConnectionMode,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  SelectionMode,
  type Connection,
  type EdgeTypes,
  type IsValidConnection,
  type NodeTypes,
} from '@xyflow/react';
import { ContexteDebits } from './contexteDebits';
import { LienDebit } from './LienDebit';
import { dansUnChamp } from './clavier';
import { orienterConnexion } from '../etat/connexion';
import { useUsine } from '../etat/usine';
import type { LienUsine, NoeudUsine } from '../etat/types';
import { NoeudMachine } from './noeuds/NoeudMachine';
import { NoeudExtracteur } from './noeuds/NoeudExtracteur';
import { NoeudGenerateur } from './noeuds/NoeudGenerateur';
import { NoeudRepartiteur } from './noeuds/NoeudRepartiteur';
import { NoeudGroupeur } from './noeuds/NoeudGroupeur';
import { NoeudConteneur } from './noeuds/NoeudConteneur';
import { NoeudReservoir } from './noeuds/NoeudReservoir';
import { NoeudJonction } from './noeuds/NoeudJonction';
import { NoeudPointUsine } from './noeuds/NoeudPointUsine';

// Un composant par famille ; la clé est le `type` du nœud (sa famille).
const typesNoeuds: NodeTypes = {
  machine: NoeudMachine,
  extracteur: NoeudExtracteur,
  generateur: NoeudGenerateur,
  repartiteur: NoeudRepartiteur,
  groupeur: NoeudGroupeur,
  conteneur: NoeudConteneur,
  reservoir: NoeudReservoir,
  jonction: NoeudJonction,
  entree_usine: NoeudPointUsine,
  sortie_usine: NoeudPointUsine,
};

const typesLiens: EdgeTypes = { lien: LienDebit };

/** Touches qui ouvrent la fenêtre de sélection (glisser sur le fond) et ajoutent à la sélection (clic). */
const TOUCHES_SELECTION = ['Control', 'Meta', 'Shift'];


/**
 * Le schéma de l'usine : nœuds et liens, branchés sur le store.
 * Raccourcis : Ctrl + glisser sur le fond trace une fenêtre de sélection (Ctrl + clic ajoute un nœud),
 * Suppr supprime la sélection, Ctrl+C / Ctrl+V copie et colle des nœuds,
 * Alt+clic sur un lien ou un branchement le débranche, et tirer le bout d'un lien
 * dans le vide le débranche aussi.
 */
export function Editeur() {
  const noeuds = useUsine((s) => s.noeuds);
  const liens = useUsine((s) => s.liens);
  const appliquerChangementsNoeuds = useUsine((s) => s.appliquerChangementsNoeuds);
  const appliquerChangementsLiens = useUsine((s) => s.appliquerChangementsLiens);
  const relier = useUsine((s) => s.relier);
  const reconnecter = useUsine((s) => s.reconnecter);
  const supprimerLien = useUsine((s) => s.supprimerLien);

  // Débits calculés par CalculsSchema (autour de l'éditeur et du bilan).
  const debits = useContext(ContexteDebits);

  // Fenêtre de sélection comme dans AutoCAD : tracée de gauche à droite, seuls les nœuds entièrement dedans
  // sont pris ; tracée de droite à gauche, ceux qu'elle touche aussi.
  const [modeSelection, setModeSelection] = useState<SelectionMode>(SelectionMode.Full);
  const finSuiviSelection = useRef<(() => void) | null>(null);

  const debutSelection = useCallback((e: MouseEvent) => {
    const depart = e.clientX;
    setModeSelection(SelectionMode.Full);
    const suivre = (m: PointerEvent) => setModeSelection(m.clientX < depart ? SelectionMode.Partial : SelectionMode.Full);
    window.addEventListener('pointermove', suivre);
    finSuiviSelection.current = () => window.removeEventListener('pointermove', suivre);
  }, []);

  const finSelection = useCallback(() => {
    finSuiviSelection.current?.();
    finSuiviSelection.current = null;
  }, []);

  useEffect(() => () => finSuiviSelection.current?.(), []);

  // Lien dont on déplace un bout : il ne bloque pas ses propres branchements.
  const lienDeplace = useRef<{ id: string; rebranche: boolean } | null>(null);

  const connexionValide = useCallback<IsValidConnection<LienUsine>>(
    (c) => {
      const autres = lienDeplace.current ? liens.filter((l) => l.id !== lienDeplace.current?.id) : liens;
      return (
        orienterConnexion(
          { source: c.source, target: c.target, sourceHandle: c.sourceHandle ?? null, targetHandle: c.targetHandle ?? null },
          autres,
        ) !== null
      );
    },
    [liens],
  );

  const debutDeplacement = useCallback((_: unknown, lien: LienUsine) => {
    lienDeplace.current = { id: lien.id, rebranche: false };
  }, []);

  const deplacement = useCallback(
    (ancien: LienUsine, connexion: Connection) => {
      if (lienDeplace.current && reconnecter(ancien, connexion)) lienDeplace.current.rebranche = true;
    },
    [reconnecter],
  );

  // Lâché dans le vide (ou sur un branchement interdit) : le lien est retiré.
  const finDeplacement = useCallback(
    (_: unknown, lien: LienUsine) => {
      if (lienDeplace.current && !lienDeplace.current.rebranche) supprimerLien(lien.id);
      lienDeplace.current = null;
    },
    [supprimerLien],
  );

  const clicLien = useCallback(
    (evenement: MouseEvent, lien: LienUsine) => {
      if (evenement.altKey) supprimerLien(lien.id);
    },
    [supprimerLien],
  );

  // Copier-coller au clavier.
  useEffect(() => {
    function touche(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || dansUnChamp(e.target)) return;
      const etat = useUsine.getState();
      if (e.key.toLowerCase() === 'c') {
        etat.copierSelection();
      } else if (e.key.toLowerCase() === 'v') {
        e.preventDefault();
        etat.coller();
      }
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);

  return (
    <ReactFlow<NoeudUsine, LienUsine>
      className={modeSelection === SelectionMode.Partial ? 'selection-capture' : 'selection-fenetre'}
      nodes={noeuds}
      edges={liens}
      nodeTypes={typesNoeuds}
      edgeTypes={typesLiens}
      defaultEdgeOptions={{ type: 'lien' }}
      onNodesChange={appliquerChangementsNoeuds}
      onEdgesChange={appliquerChangementsLiens}
      onConnect={relier}
      isValidConnection={connexionValide}
      onReconnectStart={debutDeplacement}
      onReconnect={deplacement}
      onReconnectEnd={finDeplacement}
      onEdgeClick={clicLien}
      // Mode souple : nécessaire pour les jonctions (branchements sans sens fixe).
      // Le sens est contrôlé et remis à l'endroit par orienterConnexion.
      connectionMode={ConnectionMode.Loose}
      // Fenêtre de sélection : Ctrl (ou Maj, ou Cmd sur Mac) + glisser sur le fond. De gauche à droite : nœuds
      // entièrement dedans ; de droite à gauche : nœuds touchés aussi.
      // Ctrl / Maj + clic ajoute ou retire un nœud de la sélection.
      selectionKeyCode={TOUCHES_SELECTION}
      multiSelectionKeyCode={TOUCHES_SELECTION}
      selectionMode={modeSelection}
      onSelectionStart={debutSelection}
      onSelectionEnd={finSelection}
      deleteKeyCode="Delete"
      fitView
    >
      <Background gap={16} />
      <Controls />
      <MiniMap pannable zoomable />
      {!debits.stable && (
        <Panel position="top-center" className="avertissement">
          Une boucle empêche le calcul de se stabiliser : les débits affichés sont approchés.
        </Panel>
      )}
    </ReactFlow>
  );
}

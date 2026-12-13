import { useRef } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { BarreUsines } from './composants/BarreUsines';
import { BilanUsine } from './composants/BilanUsine';
import { CalculsSchema } from './composants/CalculsSchema';
import { Editeur } from './composants/Editeur';
import { PanneauAjout } from './composants/PanneauAjout';
import { RechercheRapide } from './composants/RechercheRapide';
import { VueCarte } from './composants/carte/VueCarte';
import { VuePlan } from './composants/plan/VuePlan';
import { useAffichage } from './etat/affichage';

/** Onglet « Schéma » : panneau d'ajout, éditeur de l'usine ouverte, bilan de l'usine. */
function VueSchema() {
  const zoneEditeur = useRef<HTMLDivElement>(null);
  return (
    <ReactFlowProvider>
      <PanneauAjout zoneEditeur={zoneEditeur} />
      <CalculsSchema>
        <main className="zone-editeur" ref={zoneEditeur}>
          <Editeur />
        </main>
        <BilanUsine />
      </CalculsSchema>
      <RechercheRapide zoneEditeur={zoneEditeur} />
    </ReactFlowProvider>
  );
}

export function App() {
  const onglet = useAffichage((s) => s.onglet);
  return (
    <div className="application">
      <BarreUsines />
      {onglet === 'schema' && <VueSchema />}
      {onglet === 'plan' && <VuePlan />}
      {onglet === 'carte' && <VueCarte />}
    </div>
  );
}

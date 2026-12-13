import { useMemo } from 'react';
import { materiauxUsine } from '../../calculs/materiaux';
import { chevauchements, disposerPlan, fondations } from '../../calculs/plan';
import { useUsine } from '../../etat/usine';
import { useEtageAffiche } from '../../etat/vuePlan';
import { PanneauMateriaux } from '../materiaux/PanneauMateriaux';
import { PanneauPlan } from './PanneauPlan';
import { PlanSol } from './PlanSol';

/** Onglet « Plan au sol » de l'usine ouverte : panneau à gauche, plan au centre, matériaux à droite. */
export function VuePlan() {
  const noeuds = useUsine((s) => s.noeuds);
  const liens = useUsine((s) => s.liens);
  const plan = useUsine((s) => s.plan);
  const etage = useEtageAffiche();
  const elements = useMemo(() => disposerPlan(noeuds, plan), [noeuds, plan]);
  const chevauche = useMemo(() => chevauchements(elements), [elements]);
  const chevauchants = useMemo(() => new Set(chevauche.flatMap((c) => [c.a, c.b])), [chevauche]);
  const parEtage = useMemo(() => fondations(elements, plan.etages), [elements, plan.etages]);
  const materiaux = useMemo(() => materiauxUsine({ noeuds, liens, plan }, elements), [noeuds, liens, plan, elements]);

  return (
    <>
      <PanneauPlan elements={elements} chevauchements={chevauche} fondations={parEtage} />
      <main className="zone-editeur zone-plan">
        <PlanSol
          elements={elements}
          chevauchants={chevauchants}
          fondationsEtage={parEtage.find((f) => f.etageId === etage)}
          etage={etage}
        />
      </main>
      <PanneauMateriaux liste={materiaux} fondations={parEtage} />
    </>
  );
}

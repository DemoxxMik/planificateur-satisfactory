import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { COTE_DEMI_CASE_M, COTE_FONDATION_M, coinAimante, type ElementPlan, type FondationsEtage } from '../../calculs/plan';
import { useUsine } from '../../etat/usine';
import { useVuePlan } from '../../etat/vuePlan';
import { dansUnChamp } from '../clavier';
import { cadrer, versEcran, versMonde, zoomer, type Camera } from './camera';
import { ElementSurPlan } from './ElementSurPlan';

/** En dessous de cette échelle (pixels par mètre), les traits des demi-cases ne sont plus dessinés. */
const ECHELLE_DEMI_CASES = 5;
/** Sensibilité de la molette pour le zoom. */
const VITESSE_ZOOM = 0.0015;
/** Déplacement du pointeur, en pixels, au-delà duquel un clic devient un glisser. */
const SEUIL_GLISSER = 3;

type Geste =
  | { type: 'vue'; x: number; y: number; depart: Camera; bouge: boolean }
  | { type: 'element'; element: ElementPlan; ecart: { x: number; y: number } };

type Props = {
  /** Tous les éléments, tous étages confondus. */
  elements: ElementPlan[];
  /** Éléments qui en chevauchent un autre. */
  chevauchants: Set<string>;
  /** Fondations de l'étage affiché (le rectangle est dessiné en pointillés). */
  fondationsEtage: FondationsEtage | undefined;
  etage: string;
};

/** Grille des fondations (8 m), et des demi-cases (4 m) si assez zoomé, dans la partie visible. */
function Grille({ camera, largeur, hauteur }: { camera: Camera; largeur: number; hauteur: number }) {
  const debut = versMonde(camera, 0, 0);
  const fin = versMonde(camera, largeur, hauteur);
  const pas = camera.echelle >= ECHELLE_DEMI_CASES ? COTE_DEMI_CASE_M : COTE_FONDATION_M;
  const parFondation = COTE_FONDATION_M / pas;
  const classe = (i: number) => (i === 0 ? 'grille-origine' : i % parFondation === 0 ? 'grille-fondation' : 'grille-fine');
  const lignes: { cle: string; x1: number; y1: number; x2: number; y2: number; classe: string }[] = [];
  for (let i = Math.ceil(debut.x / pas); i * pas <= fin.x; i++) {
    const x = versEcran(camera, i * pas, 0).x;
    lignes.push({ cle: `x${i}`, x1: x, y1: 0, x2: x, y2: hauteur, classe: classe(i) });
  }
  for (let i = Math.ceil(debut.y / pas); i * pas <= fin.y; i++) {
    const y = versEcran(camera, 0, i * pas).y;
    lignes.push({ cle: `y${i}`, x1: 0, y1: y, x2: largeur, y2: y, classe: classe(i) });
  }
  return (
    <g>
      {lignes.map((l) => (
        <line key={l.cle} className={l.classe} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
      ))}
    </g>
  );
}

const centre = (e: ElementPlan) => ({ x: e.emprise.x + e.emprise.largeur / 2, y: e.emprise.y + e.emprise.longueur / 2 });

/** Plan au sol dessiné en SVG : grille, liens du schéma, éléments de l'étage affiché, autres étages en transparence. */
export function PlanSol({ elements, chevauchants, fondationsEtage, etage }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ largeur: 0, hauteur: 0 });
  const [camera, setCamera] = useState<Camera | null>(null);
  const geste = useRef<Geste | null>(null);
  const liens = useUsine((s) => s.liens);
  const noeuds = useUsine((s) => s.noeuds);
  const placer = useUsine((s) => s.placer);
  const selection = useVuePlan((s) => s.selection);
  const selectionner = useVuePlan((s) => s.selectionner);

  // Taille de la zone de dessin ; la caméra est cadrée sur l'usine au premier affichage.
  const elementsAuDepart = useRef(elements);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const observer = new ResizeObserver(([entree]) => {
      const { width, height } = entree.contentRect;
      setDimensions({ largeur: width, hauteur: height });
      setCamera((c) => c ?? cadrer(elementsAuDepart.current.map((e) => e.emprise), width, height));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Molette : zoom autour du pointeur (écouteur non passif pour empêcher le défilement de la page).
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const surMolette = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setCamera((c) => c && zoomer(c, e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * VITESSE_ZOOM)));
    };
    el.addEventListener('wheel', surMolette, { passive: false });
    return () => el.removeEventListener('wheel', surMolette);
  }, []);

  // Échap : désélectionner.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dansUnChamp(e.target)) useVuePlan.getState().selectionner(null);
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, []);

  /** Position du pointeur en mètres. */
  function pointeur(e: { clientX: number; clientY: number }): { x: number; y: number } | null {
    const r = svg.current?.getBoundingClientRect();
    return camera && r ? versMonde(camera, e.clientX - r.left, e.clientY - r.top) : null;
  }

  function surAppuiFond(e: PointerEvent<SVGSVGElement>) {
    if (!camera || (e.button !== 0 && e.button !== 1)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    geste.current = { type: 'vue', x: e.clientX, y: e.clientY, depart: camera, bouge: false };
  }

  function surAppuiElement(element: ElementPlan, e: PointerEvent<SVGGElement>) {
    if (e.button !== 0) return;
    const m = pointeur(e);
    if (!m) return;
    e.stopPropagation();
    svg.current?.setPointerCapture(e.pointerId);
    selectionner(element.noeudId);
    const c = centre(element);
    geste.current = { type: 'element', element, ecart: { x: m.x - c.x, y: m.y - c.y } };
  }

  function surMouvement(e: PointerEvent<SVGSVGElement>) {
    const g = geste.current;
    if (!g) return;
    if (g.type === 'vue') {
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (Math.abs(dx) + Math.abs(dy) > SEUIL_GLISSER) g.bouge = true;
      setCamera({ ...g.depart, tx: g.depart.tx + dx, ty: g.depart.ty + dy });
      return;
    }
    const m = pointeur(e);
    if (!m) return;
    const coin = coinAimante(g.element.gabarit, { x: m.x - g.ecart.x, y: m.y - g.ecart.y });
    const actuel = useUsine.getState().plan.placements.find((p) => p.noeudId === g.element.noeudId);
    const ici = actuel ? { x: actuel.x_m, y: actuel.y_m } : { x: g.element.emprise.x, y: g.element.emprise.y };
    // L'élément ne passe « à la main » que s'il change vraiment de place.
    if (coin.x !== ici.x || coin.y !== ici.y) {
      placer({ noeudId: g.element.noeudId, etageId: g.element.etageId, x_m: coin.x, y_m: coin.y });
    }
  }

  function surRelache(e: PointerEvent<SVGSVGElement>) {
    const g = geste.current;
    geste.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    // Un clic sur le fond, sans glisser, désélectionne.
    if (g?.type === 'vue' && !g.bouge && e.button === 0) selectionner(null);
  }

  const parId = new Map(elements.map((el) => [el.noeudId, el]));
  const noeudsParId = new Map(noeuds.map((n) => [n.id, n]));
  const autres = elements.filter((el) => el.etageId !== etage);
  const ici = elements.filter((el) => el.etageId === etage);
  const rect = fondationsEtage?.rectangle;

  return (
    <>
      <svg
        ref={svg}
        className="plan-sol"
        onPointerDown={surAppuiFond}
        onPointerMove={surMouvement}
        onPointerUp={surRelache}
        onContextMenu={(e) => e.preventDefault()}
        // Le clic molette sert à déplacer la vue, pas au défilement automatique du navigateur.
        onMouseDown={(e) => {
          if (e.button === 1) e.preventDefault();
        }}
      >
        {camera && dimensions.largeur > 0 && (
          <>
            <Grille camera={camera} largeur={dimensions.largeur} hauteur={dimensions.hauteur} />
            {rect && (
              <rect
                className="rectangle-fondations"
                x={versEcran(camera, rect.x * COTE_FONDATION_M, 0).x}
                y={versEcran(camera, 0, rect.y * COTE_FONDATION_M).y}
                width={rect.colonnes * COTE_FONDATION_M * camera.echelle}
                height={rect.rangees * COTE_FONDATION_M * camera.echelle}
              />
            )}
            {autres.map((el) => (
              <ElementSurPlan key={el.noeudId} camera={camera} element={el} noeud={noeudsParId.get(el.noeudId)} classe="autre-etage" />
            ))}
            {liens.map((l) => {
              const a = parId.get(l.source);
              const b = parId.get(l.target);
              if (!a || !b || (a.etageId !== etage && b.etageId !== etage)) return null;
              const p = versEcran(camera, centre(a).x, centre(a).y);
              const q = versEcran(camera, centre(b).x, centre(b).y);
              const memeEtage = a.etageId === etage && b.etageId === etage;
              return (
                <line
                  key={l.id}
                  className={`lien-plan lien-plan-${l.data?.type ?? 'convoyeur'} ${memeEtage ? '' : 'vers-autre-etage'}`}
                  x1={p.x}
                  y1={p.y}
                  x2={q.x}
                  y2={q.y}
                />
              );
            })}
            {ici.map((el) => (
              <ElementSurPlan
                key={el.noeudId}
                camera={camera}
                element={el}
                noeud={noeudsParId.get(el.noeudId)}
                classe={[el.noeudId === selection ? 'selectionne' : '', chevauchants.has(el.noeudId) ? 'chevauche' : ''].join(' ')}
                onPointerDown={(e) => surAppuiElement(el, e)}
              />
            ))}
          </>
        )}
      </svg>
      <div className="commandes-plan">
        <button
          type="button"
          title="Montrer toute l'usine"
          onClick={() => setCamera(cadrer(elements.map((el) => el.emprise), dimensions.largeur, dimensions.hauteur))}
        >
          Recentrer
        </button>
      </div>
    </>
  );
}

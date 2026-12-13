import { describe, expect, it } from 'vitest';
import { exporterUsine, importerUsine, lireFichierUsine, MARQUE_FORMAT, nomDeFichier, VERSION_FORMAT } from './format';
import { creerLien } from '../etat/liens';
import { ID_PREMIER_ETAGE, planVide } from '../etat/plan';
import { usineVide, type ContenuUsine } from '../etat/usine';

const usine: ContenuUsine = {
  nom: 'Fer du nord',
  noeuds: [
    { id: 'f', type: 'extracteur', position: { x: 0, y: 10 }, data: { elementId: 'Build_MinerMk2_C', ressource: 'Desc_OreIron_C', purete: 'pur', horloge: 0.75 } },
    { id: 'm', type: 'machine', position: { x: 300, y: 10 }, data: { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' } },
    { id: 'r', type: 'repartiteur', position: { x: 600, y: 0 }, data: { elementId: 'Build_ConveyorAttachmentSplitter_C' } },
    { id: 'p', type: 'extracteur', position: { x: 0, y: 300 }, data: { elementId: 'Build_OilPump_C', ressource: 'Desc_LiquidOil_C', purete: 'normal' } },
    { id: 'j', type: 'jonction', position: { x: 300, y: 300 }, data: { elementId: 'Jonction_Tuyaux' } },
    { id: 'eu', type: 'entree_usine', position: { x: -300, y: 0 }, data: { elementId: 'Entree_Usine', typeLien: 'convoyeur', objet: 'Desc_Coal_C', debit: 15 } },
    { id: 'su', type: 'sortie_usine', position: { x: 900, y: 300 }, data: { elementId: 'Sortie_Usine', typeLien: 'tuyau', objet: 'Desc_Water_C', debit: 45.5 } },
    { id: 'g', type: 'generateur', position: { x: 600, y: 300 }, data: { elementId: 'Build_GeneratorCoal_C', carburant: 'Desc_Coal_C', horloge: 1.5 } },
  ],
  liens: [
    { ...creerLien({ source: 'f', sourceHandle: 's-convoyeur-0', target: 'm', targetHandle: 'e-convoyeur-0' }, 'l1', 2), data: { type: 'convoyeur', niveau: 2, longueur_m: 27.5 } },
    creerLien({ source: 'm', sourceHandle: 's-convoyeur-0', target: 'r', targetHandle: 'e-convoyeur-0' }, 'l2', 3),
    creerLien({ source: 'p', sourceHandle: 's-tuyau-0', target: 'j', targetHandle: 'j-0' }, 'l3', 2),
  ],
  plan: {
    etages: [
      { id: 'rdc', nom: 'Rez-de-chaussée', hauteur_m: 4 },
      { id: 'e1', nom: 'Étage 1', hauteur_m: 6.5, fondation: 'Build_Foundation_Concrete_8x4_C', fondationsEnPlus: 6 },
    ],
    placements: [
      { noeudId: 'f', etageId: 'rdc', x_m: 0, y_m: 0 },
      { noeudId: 'm', etageId: 'e1', x_m: 8, y_m: -16 },
      { noeudId: 'r', etageId: 'rdc', x_m: 28, y_m: 4 },
    ],
    ajouts: [
      { id: 'ajout-1', coutId: 'Build_ConveyorPole_C', quantite: 4 },
      { id: 'ajout-2', coutId: 'Build_PowerLine_C', quantite: 120 },
    ],
  },
};

/** Export, passage par le texte du fichier, puis import. */
function allerRetour(u: ContenuUsine) {
  return lireFichierUsine(JSON.stringify(exporterUsine(u)));
}

describe('export puis import', () => {
  it('redonne la même usine', () => {
    const r = allerRetour(usine);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.usine).toEqual(usine);
  });

  it('le fichier porte la version et l’identifiant du jeu de chaque élément', () => {
    const f = exporterUsine(usine);
    expect(f.format).toBe(MARQUE_FORMAT);
    expect(f.version).toBe(VERSION_FORMAT);
    expect(f.noeuds.map((n) => n.element)).toContain('Build_SmelterMk1_C');
  });

  it('un fichier de la version 1 reste lisible', () => {
    const v1 = { ...exporterUsine({ ...usine, noeuds: usine.noeuds.filter((n) => !n.data.elementId.endsWith('_Usine')) }), version: 1 };
    const r = importerUsine(v1);
    expect(r.ok).toBe(true);
  });

  it('une usine vide fait aussi l’aller-retour', () => {
    const vide = usineVide('Vide');
    expect(allerRetour(vide)).toEqual({ ok: true, usine: vide });
  });

  it('le plan au sol fait l’aller-retour (étages et éléments déplacés à la main)', () => {
    const r = allerRetour(usine);
    expect(r.ok && r.usine.plan).toEqual(usine.plan);
  });

  it('un fichier de la version 2 (sans plan au sol) se lit avec un plan vide', () => {
    // Fichier tel qu'il était écrit avant le plan au sol.
    const v2 = {
      format: MARQUE_FORMAT,
      version: 2,
      nom: 'Ancienne usine',
      noeuds: [
        { id: 'm', element: 'Build_SmelterMk1_C', position: { x: 0, y: 0 }, reglages: { recette: 'Recipe_IngotIron_C' } },
        { id: 'su', element: 'Sortie_Usine', position: { x: 300, y: 0 }, reglages: { typeLien: 'convoyeur', objet: 'Desc_IronIngot_C', debit: 30 } },
      ],
      liens: [
        { id: 'l1', source: 'm', sourceBranchement: 's-convoyeur-0', cible: 'su', cibleBranchement: 'e-convoyeur-0', type: 'convoyeur', niveau: 1 },
      ],
    };
    const r = lireFichierUsine(JSON.stringify(v2));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.usine.noeuds).toHaveLength(2);
    expect(r.usine.liens).toHaveLength(1);
    expect(r.usine.plan).toEqual(planVide());
    expect(r.usine.plan.etages[0].id).toBe(ID_PREMIER_ETAGE);
    // Réexporté, il passe à la version actuelle.
    expect(exporterUsine(r.usine).version).toBe(VERSION_FORMAT);
  });

  it('un fichier de la version 3 (plan avec rotation, tailles réelles) se lit : rotation oubliée, positions sur la grille', () => {
    const v3 = {
      ...exporterUsine(usine),
      version: 3,
      plan: {
        etages: [{ id: 'rdc', nom: 'Rez-de-chaussée', hauteur_m: 4 }],
        placements: [
          { noeud: 'f', etage: 'rdc', x_m: 3, y_m: -2, rotation: 90 },
          { noeud: 'r', etage: 'rdc', x_m: 13, y_m: 7, rotation: 0 },
        ],
      },
    };
    const r = importerUsine(v3);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.usine.plan.placements).toEqual([
      { noeudId: 'f', etageId: 'rdc', x_m: 0, y_m: 0 },
      { noeudId: 'r', etageId: 'rdc', x_m: 12, y_m: 8 },
    ]);
  });
});

describe('version 4', () => {
  it('un fichier de la version 4 (sans matériaux) se lit : longueurs calculées, fondations de 1 m, rien d’ajouté', () => {
    const f = structuredClone(exporterUsine(usine)) as unknown as Record<string, unknown> & {
      liens: Record<string, unknown>[];
      plan: { etages: Record<string, unknown>[]; ajouts?: unknown };
    };
    f.version = 4;
    for (const l of f.liens) delete l.longueur_m;
    for (const e of f.plan.etages) {
      delete e.fondation;
      delete e.fondationsEnPlus;
    }
    delete f.plan.ajouts;
    const r = importerUsine(f);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.usine.liens.every((l) => l.data?.longueur_m === undefined)).toBe(true);
    expect(r.usine.plan.etages.map((e) => e.fondation)).toEqual([undefined, undefined]);
    expect(r.usine.plan.ajouts).toEqual([]);
    expect(exporterUsine(r.usine).version).toBe(5);
  });
});

describe('fichier invalide refusé', () => {
  const valide = () => structuredClone(exporterUsine(usine)) as unknown as Record<string, unknown> & {
    noeuds: Record<string, unknown>[];
    liens: Record<string, unknown>[];
    plan: { etages: Record<string, unknown>[]; placements: Record<string, unknown>[]; ajouts: Record<string, unknown>[] };
  };
  const erreur = (contenu: unknown) => {
    const r = importerUsine(contenu);
    expect(r.ok).toBe(false);
    return r.ok ? '' : r.erreur;
  };

  it('pas du JSON', () => {
    const r = lireFichierUsine('{ pas du json');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreur).toMatch(/JSON/);
  });

  it('autre chose qu’une usine', () => {
    expect(erreur({ bonjour: 1 })).toMatch(/pas une usine/);
    expect(erreur([1, 2, 3])).toMatch(/pas une usine/);
  });

  it('version plus récente que l’outil', () => {
    expect(erreur({ ...valide(), version: VERSION_FORMAT + 1 })).toMatch(/plus récente/);
  });

  it('bâtiment inconnu', () => {
    const f = valide();
    f.noeuds[0].element = 'Build_Inconnu_C';
    expect(erreur(f)).toMatch(/Élément n° 1 : bâtiment inconnu « Build_Inconnu_C »/);
  });

  it('recette d’une autre machine', () => {
    const f = valide();
    f.noeuds[1].reglages = { recette: 'Recipe_IronPlate_C' };
    expect(erreur(f)).toMatch(/ne se fait pas dans ce bâtiment/);
  });

  it('horloge hors limites', () => {
    const f = valide();
    f.noeuds[0].reglages = { horloge: 3 };
    expect(erreur(f)).toMatch(/horloge invalide/);
  });

  it('carburant que le générateur n’accepte pas', () => {
    const f = valide();
    f.noeuds[7].reglages = { carburant: 'Desc_LiquidFuel_C' };
    expect(erreur(f)).toMatch(/carburant invalide/);
  });

  it('entrée d’usine : objet solide sur un tuyau', () => {
    const f = valide();
    f.noeuds[5].reglages = { typeLien: 'tuyau', objet: 'Desc_Coal_C', debit: 15 };
    expect(erreur(f)).toMatch(/ne passe pas par un tuyau/);
  });

  it('sortie d’usine : débit négatif', () => {
    const f = valide();
    f.noeuds[6].reglages = { typeLien: 'tuyau', objet: 'Desc_Water_C', debit: -1 };
    expect(erreur(f)).toMatch(/débit invalide/);
  });

  it('lien vers un élément absent', () => {
    const f = valide();
    f.liens[0].cible = 'fantome';
    expect(erreur(f)).toMatch(/Lien n° 1 : arrive sur un élément absent/);
  });

  it('lien convoyeur sur un tuyau', () => {
    const f = valide();
    f.liens[2].sourceBranchement = 's-convoyeur-0';
    f.liens[2].source = 'f';
    expect(erreur(f)).toMatch(/Lien n° 3 : branchement interdit/);
  });

  it('niveau de lien impossible', () => {
    const f = valide();
    f.liens[2].niveau = 3;
    expect(erreur(f)).toMatch(/niveau invalide \(Mk.1 à Mk.2/);
  });

  it('lien : longueur négative', () => {
    const f = valide();
    f.liens[0].longueur_m = -3;
    expect(erreur(f)).toMatch(/Lien n° 1 : longueur invalide/);
  });

  it('étage : modèle de fondation qui n’en est pas une', () => {
    const f = valide();
    f.plan.etages[1].fondation = 'Build_ConstructorMk1_C';
    expect(erreur(f)).toMatch(/modèle de fondation inconnu/);
  });

  it('étage : fondations en plus non entières', () => {
    const f = valide();
    f.plan.etages[0].fondationsEnPlus = 2.5;
    expect(erreur(f)).toMatch(/fondations en plus invalide/);
  });

  it('élément ajouté inconnu ou en quantité négative', () => {
    const f = valide();
    f.plan.ajouts[0].element = 'Build_Inconnu_C';
    f.plan.ajouts[1].quantite = -1;
    const e = erreur(f);
    expect(e).toMatch(/élément ajouté n° 1 : élément de construction inconnu/);
    expect(e).toMatch(/élément ajouté n° 2 : quantité invalide/);
  });

  it('plan au sol : aucun étage', () => {
    const f = valide();
    f.plan.etages = [];
    f.plan.placements = [];
    expect(erreur(f)).toMatch(/au moins un étage/);
  });

  it('plan au sol : hauteur d’étage invalide', () => {
    const f = valide();
    f.plan.etages[1].hauteur_m = 0;
    expect(erreur(f)).toMatch(/étage n° 2 : hauteur invalide/);
  });

  it('plan au sol : élément placé sur un étage inconnu', () => {
    const f = valide();
    f.plan.placements[0].etage = 'grenier';
    expect(erreur(f)).toMatch(/élément déplacé n° 1 : étage inconnu/);
  });

  it('plan au sol : élément placé deux fois', () => {
    const f = valide();
    f.plan.placements.push({ ...f.plan.placements[0], x_m: 48 });
    expect(erreur(f)).toMatch(/élément déplacé n° 4 : élément placé deux fois/);
  });

  it('plan au sol : élément absent du schéma', () => {
    const f = valide();
    f.plan.placements[0].noeud = 'fantome';
    expect(erreur(f)).toMatch(/élément déplacé n° 1 : élément absent du fichier/);
  });

  it('plan au sol : position invalide', () => {
    const f = valide();
    f.plan.placements[0].x_m = 'loin';
    expect(erreur(f)).toMatch(/position invalide/);
  });
});

describe('nomDeFichier', () => {
  it('reprend le nom de l’usine sans caractères interdits', () => {
    expect(nomDeFichier('Fer du nord')).toBe('Fer du nord.json');
    expect(nomDeFichier('Usine: A/B?')).toBe('Usine AB.json');
    expect(nomDeFichier('   ')).toBe('usine.json');
  });
});

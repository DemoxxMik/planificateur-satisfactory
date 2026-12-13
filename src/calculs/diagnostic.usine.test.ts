// Usine type « plaques de fer renforcées », avec les vraies recettes du jeu : la foreuse des plaques
// à 150 % (90 /min) derrière un convoyeur Mk.1 (60 /min) bride toute l'usine.
import { expect, it } from 'vitest';
import { debitsDuSchema, diagnosticsDuSchema } from './schema';
import { creerLien } from '../etat/liens';
import type { NoeudUsine, LienUsine, DonneesNoeud } from '../etat/types';
import type { Famille } from '../data/donnees';

const N: NoeudUsine[] = [];
const L: LienUsine[] = [];
const sortiesUtilisees = new Map<string, number>();
const entreesUtilisees = new Map<string, number>();
const n = (id: string, type: Famille, data: DonneesNoeud) => N.push({ id, type, position: { x: 0, y: 0 }, data });
const l = (a: string, b: string, entree?: number) => {
  const s = sortiesUtilisees.get(a) ?? 0; sortiesUtilisees.set(a, s + 1);
  const e = entree ?? (entreesUtilisees.get(b) ?? 0); entreesUtilisees.set(b, e + 1);
  L.push(creerLien({ source: a, sourceHandle: `s-convoyeur-${s}`, target: b, targetHandle: `e-convoyeur-${e}` }, `${a}>${b}`, 1));
};
const fonderie = (id: string) => n(id, 'machine', { elementId: 'Build_SmelterMk1_C', recetteId: 'Recipe_IngotIron_C' });
const cons = (id: string, r: string) => n(id, 'machine', { elementId: 'Build_ConstructorMk1_C', recetteId: r });
const rep = (id: string) => n(id, 'repartiteur', { elementId: 'Build_ConveyorAttachmentSplitter_C' });
const grp = (id: string) => n(id, 'groupeur', { elementId: 'Build_ConveyorAttachmentMerger_C' });

it('usine de plaques renforcées : débits et avertissements', () => {
  n('F1', 'extracteur', { elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal', horloge: 1.5 });
  rep('R1'); l('F1', 'R1');
  for (const i of [1, 2, 3]) { fonderie(`fo${i}`); l('R1', `fo${i}`); cons(`P${i}`, 'Recipe_IronPlate_C'); l(`fo${i}`, `P${i}`); rep(`Rp${i}`); l(`P${i}`, `Rp${i}`); }
  grp('G1'); grp('G2');
  l('Rp1', 'G1'); l('Rp1', 'G2'); l('Rp2', 'G1'); l('Rp2', 'G2'); l('Rp3', 'G1'); l('Rp3', 'G2');
  n('A1', 'machine', { elementId: 'Build_AssemblerMk1_C', recetteId: 'Recipe_IronPlateReinforced_C' });
  n('A2', 'machine', { elementId: 'Build_AssemblerMk1_C', recetteId: 'Recipe_IronPlateReinforced_C' });
  l('G1', 'A1', 0); l('G2', 'A2', 0);
  // Vis
  n('F2', 'extracteur', { elementId: 'Build_MinerMk1_C', ressource: 'Desc_OreIron_C', purete: 'normal' });
  fonderie('fb'); l('F2', 'fb'); rep('R2'); l('fb', 'R2');
  cons('BA', 'Recipe_IronRod_C'); cons('BB', 'Recipe_IronRod_C'); l('R2', 'BA'); l('R2', 'BB');
  rep('RbA'); rep('RbB'); grp('GB'); l('BA', 'RbA'); l('BB', 'RbB');
  cons('V1', 'Recipe_Screw_C'); cons('V2', 'Recipe_Screw_C'); cons('V3', 'Recipe_Screw_C');
  l('RbA', 'V1'); l('RbA', 'GB'); l('RbB', 'V3'); l('RbB', 'GB'); l('GB', 'V2');
  grp('Gv1'); grp('Gv2');
  for (const v of ['V1', 'V2', 'V3']) { rep(`R${v}`); l(v, `R${v}`); l(`R${v}`, 'Gv1'); l(`R${v}`, 'Gv2'); }
  l('Gv1', 'A1', 1); l('Gv2', 'A2', 1);
  grp('GP'); l('A1', 'GP'); l('A2', 'GP'); n('C', 'conteneur', { elementId: 'Build_StorageContainerMk1_C' }); l('GP', 'C');
  const calcul = (mk: number) => {
    const liens = L.map((x) => (x.id === 'F1>R1' ? { ...x, data: { type: 'convoyeur' as const, niveau: mk } } : x));
    const debits = debitsDuSchema(N, liens);
    return { total: (id: string) => debits.liens[id].total, sature: (id: string) => debits.liens[id].sature, diag: diagnosticsDuSchema(N, liens, debits) };
  };

  // Convoyeur Mk.1 : 60 minerais → 40 plaques → assembleuses à 2/3 → la ligne des vis ne prend que 20 minerais.
  const mk1 = calcul(1);
  expect(mk1.total('F1>R1')).toBeCloseTo(60);
  // C'est ce lien qui bride toute l'usine : il est signalé saturé (rouge).
  expect(mk1.sature('F1>R1')).toBe(true);
  expect(mk1.total('F2>fb')).toBeCloseTo(20);
  expect(mk1.total('GP>C')).toBeCloseTo(20 / 3);
  expect(mk1.diag.get('F1')?.motifs.map((m) => m.genre)).toEqual(['lien_trop_petit']);
  expect(mk1.diag.get('A1')?.motifs).toEqual([{ genre: 'manque', objet: 'Desc_IronPlate_C', disponible: 20, besoin: 30 }]);
  // Les constructeurs de vis reçoivent assez de barres : c'est l'aval qui les ralentit, pas un manque.
  expect(mk1.diag.get('V1')?.motifs.map((m) => m.genre)).toEqual(['sortie_bloquee']);

  // Convoyeur Mk.2 : tout tourne, 10 plaques renforcées /min ; la foreuse des vis n'est utilisée qu'à moitié.
  const mk2 = calcul(2);
  expect(mk2.total('GP>C')).toBeCloseTo(10);
  expect(Object.values(debitsDuSchema(N, L.map((x) => (x.id === 'F1>R1' ? { ...x, data: { type: 'convoyeur' as const, niveau: 2 } } : x))).liens).some((r) => r.sature)).toBe(false);
  expect(mk2.total('F2>fb')).toBeCloseTo(30);
  expect([...mk2.diag.keys()]).toEqual(['F2']);
  expect(mk2.diag.get('F2')?.niveau).toBe('info');
});

import { describe, expect, it } from 'vitest';
import { diagnostiquer, potentiels, type Diagnostic } from './diagnostic';
import { calculerDebits, type LienReseau, type NoeudReseau } from './reseau';

const lien = (id: string, source: string, target: string, capacite = 120, s = 's-convoyeur-0', t = 'e-convoyeur-0'): LienReseau => ({
  id, source, sourceBranchement: s, target, targetBranchement: t, capacite,
});
const foreuse = (id: string, debit: number, objet = 'Minerai'): NoeudReseau => ({ id, genre: 'extracteur', objet, debit });
const machine = (id: string, besoins: Record<string, number>, objet: string, debit: number): NoeudReseau => ({
  id, genre: 'machine', besoins, produits: [{ branchement: 's-convoyeur-0', objet, debit }],
});
const passage = (id: string): NoeudReseau => ({ id, genre: 'passage' });
const conteneur = (id: string): NoeudReseau => ({ id, genre: 'stockage' });

function diagnostics(noeuds: NoeudReseau[], liens: LienReseau[]): Map<string, Diagnostic> {
  return diagnostiquer(noeuds, liens, calculerDebits(noeuds, liens));
}
const genres = (d: Diagnostic | undefined) => d?.motifs.map((m) => m.genre);

describe('diagnostics', () => {
  it('tout tourne : aucun avertissement', () => {
    const d = diagnostics(
      [foreuse('f', 30), machine('m', { Minerai: 30 }, 'Lingot', 30), conteneur('c')],
      [lien('l1', 'f', 'm'), lien('l2', 'm', 'c')],
    );
    expect(d.size).toBe(0);
  });

  it('ingrédient insuffisant : ralentie, avec ce qui manque', () => {
    const d = diagnostics(
      [foreuse('f', 20), machine('m', { Minerai: 30 }, 'Lingot', 30), conteneur('c')],
      [lien('l1', 'f', 'm'), lien('l2', 'm', 'c')],
    );
    expect(d.get('m')).toEqual({
      niveau: 'ralenti',
      marche: expect.closeTo(2 / 3),
      motifs: [{ genre: 'manque', objet: 'Minerai', disponible: 20, besoin: 30 }],
    });
  });

  it('sortie non branchée : machine arrêtée, et l’amont bloqué', () => {
    const d = diagnostics([foreuse('f', 30), machine('m', { Minerai: 30 }, 'Lingot', 30)], [lien('l1', 'f', 'm')]);
    expect(d.get('m')?.niveau).toBe('arret');
    expect(d.get('m')?.motifs).toEqual([{ genre: 'sortie_non_branchee', objet: 'Lingot' }]);
    expect(d.get('f')?.niveau).toBe('arret');
    expect(d.get('f')?.motifs).toEqual([{ genre: 'extraction_partielle', objet: 'Minerai', possible: 30, utilise: 0, filon: false }]);
  });

  it('groupeur sans sortie', () => {
    const d = diagnostics([foreuse('f', 30), passage('g')], [lien('l1', 'f', 'g')]);
    expect(genres(d.get('g'))).toEqual(['sortie_non_branchee']);
    expect(d.get('f')?.niveau).toBe('arret');
  });

  it('minerai envoyé à la place des lingots : la cause est désignée, et le blocage en aval de l’autre branche aussi', () => {
    // Ligne des vis : foreuse → répartiteur → constructeur « barre » (veut des lingots !) → constructeur « vis ».
    // Ligne des plaques : foreuse → fonderie → constructeur « plaque » → répartiteur.
    // Les deux lignes arrivent sur une assembleuse, puis un conteneur.
    const noeuds: NoeudReseau[] = [
      foreuse('fv', 60),
      passage('rv'),
      machine('barre', { Lingot: 15 }, 'Barre', 15),
      machine('vis', { Barre: 10 }, 'Vis', 40),
      foreuse('fp', 30),
      machine('fonderie', { Minerai: 30 }, 'Lingot', 30),
      machine('plaque', { Lingot: 30 }, 'Plaque', 20),
      passage('rp'),
      machine('asm', { Plaque: 20, Vis: 40 }, 'Renforcee', 4),
      conteneur('c'),
    ];
    const liens = [
      lien('a', 'fv', 'rv'),
      lien('b', 'rv', 'barre'),
      lien('c1', 'barre', 'vis'),
      lien('d', 'vis', 'asm', 120, 's-convoyeur-0', 'e-convoyeur-1'),
      lien('e', 'fp', 'fonderie'),
      lien('f', 'fonderie', 'plaque'),
      lien('g', 'plaque', 'rp'),
      lien('h', 'rp', 'asm'),
      lien('i', 'asm', 'c'),
    ];
    const d = diagnostics(noeuds, liens);
    expect(d.get('barre')?.niveau).toBe('arret');
    expect(d.get('barre')?.motifs).toEqual([
      { genre: 'manque', objet: 'Lingot', disponible: 0, besoin: 15 },
      { genre: 'hors_recette', objet: 'Minerai' },
    ]);
    expect(d.get('vis')?.motifs).toEqual([{ genre: 'manque', objet: 'Barre', disponible: 0, besoin: 10 }]);
    expect(d.get('asm')?.motifs).toEqual([{ genre: 'manque', objet: 'Vis', disponible: 0, besoin: 40 }]);
    // La ligne des plaques pourrait tourner : elle est bloquée par l'assembleuse.
    expect(genres(d.get('plaque'))).toEqual(['sortie_bloquee']);
    expect(genres(d.get('fonderie'))).toEqual(['sortie_bloquee']);
    expect(d.get('plaque')?.niveau).toBe('arret');
  });

  it('sortie d’usine qui reçoit moins que prévu', () => {
    const d = diagnostics(
      [foreuse('f', 20), { id: 's', genre: 'consommateur', accepte: { Minerai: 50 }, attendu: true }],
      [lien('l', 'f', 's')],
    );
    expect(d.get('s')).toMatchObject({ niveau: 'ralenti', motifs: [{ genre: 'recoit_moins', objet: 'Minerai', recu: 20, attendu: 50 }] });
  });
});

describe('foreuse utilisée en partie', () => {
  it('simple information : ce qu’elle peut extraire, ce que l’usine utilise', () => {
    const d = diagnostics(
      [{ id: 'f', genre: 'extracteur', objet: 'Minerai', debit: 60, filon: true }, machine('m', { Minerai: 20 }, 'Lingot', 20), conteneur('c')],
      [lien('l1', 'f', 'm'), lien('l2', 'm', 'c')],
    );
    expect(d.get('f')).toEqual({
      niveau: 'info',
      marche: expect.closeTo(1 / 3),
      motifs: [{ genre: 'extraction_partielle', objet: 'Minerai', possible: 60, utilise: 20, filon: true }],
    });
    expect(d.has('m')).toBe(false);
  });
});

describe('potentiels', () => {
  it('un répartiteur partage à parts égales, chaque lien limité à sa capacité', () => {
    const p = potentiels(
      [foreuse('f', 90), passage('r'), conteneur('a'), conteneur('b')],
      [lien('l', 'f', 'r', 60), lien('x', 'r', 'a', 120, 's-convoyeur-0'), lien('y', 'r', 'b', 120, 's-convoyeur-1')],
    );
    expect(p.get('l')).toEqual({ Minerai: 60 });
    expect(p.get('x')).toEqual({ Minerai: 30 });
    expect(p.get('y')).toEqual({ Minerai: 30 });
  });
});

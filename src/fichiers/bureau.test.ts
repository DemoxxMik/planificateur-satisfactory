import { describe, expect, it } from 'vitest';
import { assemblerSauvegarde, decouperSauvegarde } from './bureau';

const sauvegarde = {
  version: 1,
  active: 'b',
  usines: [
    { id: 'b', fichier: { format: 'x', nom: 'Fer' } },
    { id: 'a', fichier: { format: 'x', nom: 'Cuivre' } },
  ],
  carte: { positions: { a: { x: 1, y: 2 } }, liaisons: [], externes: [] },
};

describe('sauvegarde en fichiers', () => {
  it('découpe puis recompose sans rien perdre, dans le même ordre', () => {
    const dossier = decouperSauvegarde(sauvegarde);
    expect(Object.keys(dossier.usines).sort()).toEqual(['a', 'b']);
    expect(JSON.parse(dossier.usines.a)).toEqual({ format: 'x', nom: 'Cuivre' });
    expect(assemblerSauvegarde(dossier)).toEqual(sauvegarde);
  });

  it('renvoie null quand le dossier est vide (premier lancement)', () => {
    expect(assemblerSauvegarde({ index: null, usines: {} })).toBeNull();
  });

  it('ajoute à la fin les usines déposées à la main et écarte les fichiers illisibles', () => {
    const dossier = decouperSauvegarde(sauvegarde);
    dossier.usines['Ma copie'] = JSON.stringify({ nom: 'Copie' });
    dossier.usines.casse = '{ pas du json';
    const s = assemblerSauvegarde(dossier);
    expect(s?.usines.map((u) => u.id)).toEqual(['b', 'a', 'Ma copie']);
  });

  it('relit les usines sans bibliotheque.json', () => {
    const s = assemblerSauvegarde({ index: null, usines: { z: '{"nom":"Z"}' } });
    expect(s).toEqual({ version: 1, active: '', usines: [{ id: 'z', fichier: { nom: 'Z' } }], carte: undefined });
  });
});

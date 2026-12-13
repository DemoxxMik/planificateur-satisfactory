import { describe, expect, it } from 'vitest';
import { formaterDebit, formaterHorloge, formaterMW, formaterNombre, lireNombre } from './format';

// Le séparateur des milliers en français est une espace fine insécable.
const sansEspaces = (s: string) => s.replace(/[  ]/g, ' ');

describe('format français', () => {
  it('virgule décimale et espace pour les milliers', () => {
    expect(formaterNombre(7.5)).toBe('7,5');
    expect(formaterNombre(2 / 3)).toBe('0,67');
    expect(sansEspaces(formaterNombre(1200))).toBe('1 200');
  });

  it('unités', () => {
    expect(formaterDebit(30, false)).toBe('30 /min');
    expect(formaterDebit(37.5, true)).toBe('37,5 m³/min');
    expect(sansEspaces(formaterHorloge(0.5))).toBe('50 %');
    expect(formaterMW(4 * 2.5 ** 1.3219)).toBe('13,4 MW');
  });

  it('lit « 33,5 », « 33.5 » et « 50 % »', () => {
    expect(lireNombre('33,5')).toBe(33.5);
    expect(lireNombre('33.5')).toBe(33.5);
    expect(lireNombre('50 %')).toBe(50);
    expect(lireNombre('abc')).toBeNull();
    expect(lireNombre('')).toBeNull();
  });
});

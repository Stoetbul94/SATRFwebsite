import { compareNames } from '@/lib/nameMatch';

describe('compareNames', () => {
  it.each([
    ['Jane Smith', ' jane  SMITH '],
    ['Mary-Ann Example', 'Mary Ann Example'],
    ['René O’Brien', "Rene O'Brien"],
    ['Piet van der Merwe', 'Piet vanderMerwe'],
  ])('%s and %s are the same name', (a, b) => expect(compareNames(a, b)).toBe('same'));

  it.each([
    ['Jane Smith', 'J Smith'],
    ['Jane Smith', 'Jane Smyth'],
    ['Johan Smith', 'John Smith'],
    ['Jane Smith', 'Smith Jane'],
    ['Jane Mary Smith', 'Jane Smith'],
    ['Christoffel Example', 'Kristoffel Example'],
  ])('%s and %s are worth a look', (a, b) => expect(compareNames(a, b)).toBe('similar'));

  it.each([
    ['Jane Smith', 'Peter Smith'],
    ['Jane Smith', 'Jane Botha'],
    ['Jane Lee', 'Jane Loo'],
    ['Smith', 'Jane Smith'],
    ['', 'Jane Smith'],
  ])('%s and %s are different people', (a, b) => expect(compareNames(a, b)).toBeNull());
});

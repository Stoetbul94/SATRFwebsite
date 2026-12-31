import { workOutFinalPlaces } from '@/lib/finalPlaces';
import { hasSeparateLadiesFinal, type FinalScore } from '@/lib/recomputeFinalRanks';

const shot = (id: string, total: number, finalRank?: number, category = 'open') =>
  ({ id, category, decimalTotal: total, finalRank, discipline: 'prone_50m', stage: 'prone_final' }) as FinalScore;
const places = (existing: FinalScore[], added: FinalScore[]) =>
  Object.fromEntries(workOutFinalPlaces(existing, added).changes);

describe('places in a final', () => {
  it('counts everyone in the final when shooters are added one at a time', () => {
    expect(places([shot('a', 250, 1)], [shot('b', 251)])).toEqual({ a: 2, b: 1 });
    expect(places([shot('a', 250, 1)], [shot('b', 249)])).toEqual({ b: 2 });
  });

  it('repairs a final where everyone was given first place', () => {
    expect(places([shot('a', 250, 1), shot('b', 252, 1)], [shot('c', 251)])).toEqual({ a: 3, c: 2 });
  });

  it('closes the gap after a score is deleted', () => {
    expect(places([shot('a', 252, 1), shot('c', 250, 3)], [])).toEqual({ c: 2 });
  });

  it('keeps the shoot-off order of equal totals', () => {
    expect(places([shot('a', 250, 2), shot('b', 250, 1)], [shot('c', 249)])).toEqual({ c: 3 });
  });

  it('never changes places that were typed by hand', () => {
    const typed = [shot('a', 252, 2), shot('b', 250, 1)];
    const result = workOutFinalPlaces(typed, [shot('c', 255)]);
    expect(Object.fromEntries(result.changes)).toEqual({ c: 3 });
    expect(result.needsCheck).toBe(true);
    expect(places([], [shot('a', 252, 2), shot('b', 250, 1)])).toEqual({});
  });

  it('keeps a separate ladies final separate', () => {
    const open = [shot('a', 252, 1), shot('b', 250, 2)];
    const ladies = [shot('x', 251, undefined, 'ladies'), shot('y', 249, undefined, 'ladies')];
    expect(places(open, ladies)).toEqual({ x: 1, y: 2 });

    const both = [...open, shot('x', 251, 1, 'ladies'), shot('y', 249, 2, 'ladies')];
    expect(hasSeparateLadiesFinal(both)).toBe(true);
    expect(places(both, [shot('z', 250, undefined, 'ladies')])).toEqual({ z: 2, y: 3 });
  });

  it('ranks open and ladies together when they shot one final', () => {
    const mixed = [shot('a', 252, 1), shot('x', 251, 2, 'ladies'), shot('b', 250, 3)];
    expect(hasSeparateLadiesFinal(mixed)).toBe(false);
    expect(places(mixed, [shot('y', 250.5, undefined, 'ladies')])).toEqual({ y: 3, b: 4 });
  });

  it('leaves qualification scores alone', () => {
    const qualification = { ...shot('a', 600), stage: 'qualification' } as FinalScore;
    expect(places([], [qualification])).toEqual({});
  });
});

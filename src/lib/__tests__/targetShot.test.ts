import { ringRadius, scoreShot, seriesTotal, sightAt } from '@/lib/targetShot';

describe('homepage target scoring', () => {
  it.each([
    [0, 10.9],
    [0.79, 10.9],
    [0.8, 10.8],
    [7.9, 10.0],
    [8, 9.9],
    [16, 8.9],
    [79.9, 1.0],
    [81, 0],
  ])('a shot %s mm from the centre scores %s', (distance, score) => {
    expect(scoreShot(distance, 0)).toBe(score);
    expect(scoreShot(0, -distance)).toBe(score);
  });

  it('uses the real 50 m ring sizes', () => {
    expect(ringRadius(10) * 2).toBeCloseTo(10.4);
    expect(ringRadius(1) * 2).toBeCloseTo(154.4);
  });

  it('adds a series without rounding errors', () => {
    expect(seriesTotal(Array(10).fill(10.9))).toBe(109);
    expect(seriesTotal([10.1, 10.2, 9.9])).toBe(30.2);
  });

  it('makes a ten possible but not certain', () => {
    const scores = Array.from({ length: 6000 }, (_, i) => sightAt(i / 100)).map((p) => scoreShot(p.x, p.y));
    const tens = scores.filter((s) => s >= 10).length / scores.length;
    expect(tens).toBeGreaterThan(0.15);
    expect(tens).toBeLessThan(0.6);
    expect(Math.min(...scores)).toBeGreaterThan(7);
    expect(Math.max(...scores)).toBeGreaterThan(10.7);
  });
});

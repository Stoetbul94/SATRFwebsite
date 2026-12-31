import { showNewYear } from '@/lib/newYear';

it('shows the New Year greeting until the end of 2 January in South Africa', () => {
  expect(showNewYear(Date.parse('2027-01-02T23:59:59+02:00'))).toBe(true);
  expect(showNewYear(Date.parse('2027-01-03T00:00:00+02:00'))).toBe(false);
});

import * as XLSX from 'xlsx';
import { buildEntryListWorkbook, entryListFileName, entryListRows } from '@/lib/entryListExport';
import { formatClosingTime, getRibbonStatus } from '@/lib/eventDisplay';
import type { EventRegistration } from '@/lib/registrations';

const entry = (over: Partial<EventRegistration>): EventRegistration => ({
  id: 'r1',
  eventId: 'e1',
  eventTitle: 'Test match',
  name: 'Example Shooter',
  email: 'shooter@example.com',
  club: 'Example Club',
  phone: '0820000000',
  discipline: 'prone_50m',
  createdAt: '2027-03-01T22:30:00.000Z',
  paid: false,
  isMember: true,
  memberId: 'u1',
  paymentMethod: 'eft',
  status: 'registered',
  ...over,
});

describe('entry list for Excel', () => {
  it('groups by discipline, then name, and uses South African time', () => {
    const rows = entryListRows([
      entry({ name: 'Zed' }),
      entry({ name: 'Three', discipline: 'three_position_50m' }),
      entry({ name: 'Anna', paid: true }),
    ]);
    const prone = rows.filter((r) => String(r[3]).toLowerCase().includes('prone'));
    expect(prone.map((r) => r[1])).toEqual(['Anna', 'Zed']);
    expect(rows.slice(1).map((r) => r[0])).toEqual([1, 2, 3]);
    expect(rows.find((r) => r[1] === 'Anna')).toEqual(
      expect.arrayContaining(['Yes', 'EFT', '2027-03-02 00:30'])
    );
  });

  it('keeps phone zeros and never writes a formula', async () => {
    const book = await buildEntryListWorkbook([entry({ name: '=1+1' })]);
    const file = XLSX.read(XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }));
    const sheet = file.Sheets.Entries;
    expect(sheet.B2).toMatchObject({ t: 's', v: '=1+1' });
    expect(sheet.B2.f).toBeUndefined();
    expect(sheet.F2).toMatchObject({ t: 's', v: '0820000000' });
  });

  it('makes a safe file name', () => {
    expect(entryListFileName('SATRF: Champs / 2027')).toBe('SATRF-Champs-2027-entries.xlsx');
    expect(entryListFileName('***')).toBe('Event-entries.xlsx');
  });
});

describe('closing time on event cards', () => {
  const ribbon = (registrationDeadline: Date | null) =>
    getRibbonStatus({ isPast: false, maxSpots: 0, currentSpots: 0, registrationDeadline });

  it('shows open, closing soon and closed', () => {
    const inDays = (d: number) => new Date(Date.now() + d * 86_400_000);
    expect(ribbon(null)).toBe('open');
    expect(ribbon(inDays(30))).toBe('open');
    expect(ribbon(inDays(3))).toBe('closing');
    expect(ribbon(inDays(-1))).toBe('closed');
  });

  it('writes the moment in South African time', () => {
    expect(formatClosingTime(new Date('2027-03-12T21:59:00Z'))).toBe('12 March 2027 at 23:59');
  });
});

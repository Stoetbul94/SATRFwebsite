import { disciplinePublicLabel } from '@/lib/eventDisciplines';
import type { EventRegistration } from '@/lib/registrations';
import type { Discipline } from '@/types/scores';

const PAYMENT_LABELS: Record<string, string> = { payfast: 'PayFast', eft: 'EFT', free: 'Free' };

const COLUMNS: { title: string; width: number }[] = [
  { title: 'No.', width: 5 },
  { title: 'Name', width: 26 },
  { title: 'Club', width: 20 },
  { title: 'Discipline', width: 22 },
  { title: 'Email', width: 30 },
  { title: 'Phone', width: 16 },
  { title: 'Member', width: 9 },
  { title: 'Paid', width: 7 },
  { title: 'Payment', width: 10 },
  { title: 'Entered on', width: 18 },
];

function enteredOn(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  // sv-SE gives 2027-03-12 14:05, which sorts correctly as text.
  return date.toLocaleString('sv-SE', {
    timeZone: 'Africa/Johannesburg',
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

/** Header row plus one row per entry, grouped by discipline and then by name. */
export function entryListRows(entries: EventRegistration[]): (string | number)[][] {
  const rows = entries
    .map((e) => ({
      entry: e,
      discipline: e.discipline ? disciplinePublicLabel(e.discipline as Discipline) : '',
    }))
    .sort(
      (a, b) =>
        a.discipline.localeCompare(b.discipline) || a.entry.name.localeCompare(b.entry.name)
    )
    .map(({ entry, discipline }, index) => [
      index + 1,
      entry.name,
      entry.club,
      discipline,
      entry.email,
      entry.phone ?? '',
      entry.isMember ? 'Yes' : 'No',
      entry.paid ? 'Yes' : 'No',
      PAYMENT_LABELS[entry.paymentMethod ?? ''] ?? '',
      enteredOn(entry.createdAt),
    ]);
  return [COLUMNS.map((c) => c.title), ...rows];
}

export function entryListFileName(eventTitle: string): string {
  const slug = eventTitle
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'Event'}-entries.xlsx`;
}

/** Text stays text in the file, so a name that starts with "=" can never run as a formula. */
export async function buildEntryListWorkbook(entries: EventRegistration[]) {
  const XLSX = await import('xlsx');
  const rows = entryListRows(entries);
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = COLUMNS.map((c) => ({ wch: c.width }));
  sheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: rows.length - 1, c: COLUMNS.length - 1 }),
  };
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Entries');
  return workbook;
}

export async function downloadEntryList(eventTitle: string, entries: EventRegistration[]) {
  const XLSX = await import('xlsx');
  XLSX.writeFile(await buildEntryListWorkbook(entries), entryListFileName(eventTitle));
}

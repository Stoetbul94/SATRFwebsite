import { render, screen } from './setup';
import RulesPage from '@/pages/rules';

jest.mock('next/router', () => ({
  useRouter: () => ({
    isReady: true,
    query: {},
    replace: jest.fn(),
    pathname: '/rules',
  }),
}));

jest.mock('@/components/layout/Layout', () => {
  return function MockLayout({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
  };
});

describe('Rules page', () => {
  it('has the search, answers with their rule, and keeps F-Class apart', () => {
    render(<RulesPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Rules');
    expect(screen.getByLabelText('Search the rule book')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Rule 6.11.9.3, page 251' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/rules\/view\?document=.*page=251/),
    );
    expect(screen.getByText(/The rule book decides/)).toBeInTheDocument();
    expect(screen.getByText(/F-Class Open and F-TR have their own rules/)).toBeInTheDocument();
  });

  it('opens and downloads the book that is in force, and marks the old one', () => {
    render(<RulesPage />);
    const file = '/documents/issf/issf-rule-book-2026-edition-2025-third-print-10-2026-effective-19-october-2026.pdf';
    expect(screen.getByRole('link', { name: 'Open the rule book' })).toHaveAttribute('href', file);
    const download = screen.getByRole('link', { name: 'Download it' });
    expect(download).toHaveAttribute('href', file);
    expect(download).toHaveAttribute('download');
    expect(screen.getByTestId('current-rulebook').textContent).not.toMatch(/First Print/i);
    expect(screen.getAllByText(/Old version, no longer in force/)).toHaveLength(2);
  });
});

import { render, screen } from '../../../__tests__/setup';
import HomeMatches from '@/components/home/HomeMatches';
import type { HomeEvent } from '@/lib/homeContent';

const match: HomeEvent = {
  id: 'e1',
  title: 'Example Prone Match',
  day: '6',
  month: 'Feb',
  dateLabel: '6 February 2027',
  location: 'Example Range',
  disciplines: ['Prone'],
  fee: 'R300',
  canEnter: true,
  statusLabel: 'Entries open',
};

describe('homepage next match', () => {
  it('links straight to entries when they are open', () => {
    render(<HomeMatches upcoming={[match]} />);
    expect(screen.getByRole('link', { name: 'Enter this match' })).toHaveAttribute(
      'href',
      '/events/e1#entries'
    );
  });

  it('does not offer entry when entries are closed', () => {
    render(<HomeMatches upcoming={[{ ...match, canEnter: false }]} />);
    expect(screen.queryByRole('link', { name: 'Enter this match' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View match details' })).toBeInTheDocument();
  });

  it('says so plainly when there are no dates', () => {
    render(<HomeMatches upcoming={[]} />);
    expect(screen.getByText(/No match dates are open right now/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See past matches' })).toHaveAttribute('href', '/events');
  });
});

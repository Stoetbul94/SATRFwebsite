import { fireEvent, render, screen } from '../../../__tests__/setup';
import TargetChallenge from '@/components/home/TargetChallenge';

describe('homepage target', () => {
  let now = 1000;
  beforeEach(() => {
    now = 1000;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => jest.restoreAllMocks());

  const shoot = () => {
    now += 1000;
    fireEvent.click(screen.getByRole('button', { name: 'Take the shot' }));
  };

  it('scores a ten-shot series, compares it and starts again', () => {
    render(<TargetChallenge best={{ score: 99.2, name: 'Example Shooter' }} />);
    expect(screen.getByText('Score to beat: 99.2, shot by Example Shooter.')).toBeInTheDocument();

    shoot();
    expect(screen.getByText('Shot 1 of 10')).toBeInTheDocument();
    for (let i = 0; i < 9; i += 1) shoot();

    expect(screen.getByText('Your series: 100.0')).toBeInTheDocument();
    expect(screen.getByText(/You beat Example Shooter's 99.2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Shoot again' }));
    expect(screen.getByText('Ten shots')).toBeInTheDocument();
  });

  it('counts a double tap as one shot, and also fires from the target itself', () => {
    render(<TargetChallenge best={null} />);
    now += 1000;
    fireEvent.click(screen.getByTestId('target'));
    fireEvent.click(screen.getByTestId('target'));
    expect(screen.getByText('Shot 1 of 10')).toBeInTheDocument();
  });
});

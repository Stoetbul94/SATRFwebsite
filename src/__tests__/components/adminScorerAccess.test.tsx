import { render, screen, waitFor } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import AdminLayout from '@/components/admin/AdminLayout';

let mockRole = 'admin';
let mockPath = '/admin/scores';
const mockPush = jest.fn();

jest.mock('next/router', () => ({ useRouter: () => ({ pathname: mockPath, push: mockPush, query: {} }) }));
jest.mock('@/lib/firebase', () => ({ auth: {} }));
jest.mock('@/hooks/useFiringLineEditorPermission', () => ({
  useFiringLineEditorPermission: () => ({ firingLineEditor: false }),
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', role: mockRole, email: 'u1@example.test', firstName: 'Example', lastName: 'Person' },
    isAuthenticated: true,
    isLoading: false,
    logout: jest.fn(),
  }),
}));

const open = (role: string, path: string) => {
  mockRole = role;
  mockPath = path;
  render(
    <ChakraProvider>
      <AdminLayout>page content</AdminLayout>
    </ChakraProvider>
  );
};

beforeEach(() => mockPush.mockReset());

it('shows a scorer only the score pages', () => {
  open('event_scorer', '/admin/scores');
  expect(screen.getByText('page content')).toBeInTheDocument();
  expect(screen.getAllByText('Scores')[0]).toBeInTheDocument();
  expect(screen.queryByText('Members')).not.toBeInTheDocument();
  expect(mockPush).not.toHaveBeenCalled();
});

it('sends a scorer away from the other admin pages', async () => {
  open('event_scorer', '/admin/users');
  expect(screen.queryByText('page content')).not.toBeInTheDocument();
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/dashboard'));
});

it('sends an ordinary member away from the score pages', async () => {
  open('user', '/admin/scores');
  expect(screen.queryByText('page content')).not.toBeInTheDocument();
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/dashboard'));
});

it('shows an admin the whole menu', () => {
  open('admin', '/admin/users');
  expect(screen.getAllByText('Members')[0]).toBeInTheDocument();
  expect(screen.getByText('page content')).toBeInTheDocument();
});

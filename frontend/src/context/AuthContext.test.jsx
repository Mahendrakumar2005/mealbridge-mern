import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

const { apiPostMock } = vi.hoisted(() => ({ apiPostMock: vi.fn() }));
vi.mock('../api/axios', () => ({ default: { post: apiPostMock } }));

import { AuthProvider, useAuth } from './AuthContext';

const LoginButton = () => {
  const { login } = useAuth();
  return <button onClick={() => login('a@b.com', 'secret1')}>Login</button>;
};

const UserProbe = () => {
  const { user } = useAuth();
  return <div>{user ? user.name : 'no-user'}</div>;
};

test('login stores token and user in localStorage and context', async () => {
  apiPostMock.mockResolvedValue({ data: { data: { user: { name: 'Test User' }, token: 'tok123' } } });
  render(
    <AuthProvider>
      <LoginButton />
      <UserProbe />
    </AuthProvider>
  );
  fireEvent.click(screen.getByText('Login'));
  await waitFor(() => expect(screen.getByText('Test User')).toBeInTheDocument());
  expect(localStorage.getItem('mealbridge_token')).toBe('tok123');
  expect(JSON.parse(localStorage.getItem('mealbridge_user'))).toEqual({ name: 'Test User' });
});

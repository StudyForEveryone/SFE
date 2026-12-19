import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ login: vi.fn(), loginWithGoogle: vi.fn() }),
}));

describe('LoginForm', () => {
  it('shows the Google button when a client id is configured', () => {
    render(<LoginForm googleClientId="cid.apps.googleusercontent.com" devLoginEnabled={false} />);
    expect(screen.getByLabelText('구글로 시작하기')).toBeInTheDocument();
    expect(screen.queryByLabelText('아이디')).not.toBeInTheDocument();
  });

  it('shows the dev login form only when enabled', () => {
    render(<LoginForm googleClientId={undefined} devLoginEnabled />);
    expect(screen.getByLabelText('아이디')).toBeInTheDocument();
    expect(screen.queryByLabelText('구글로 시작하기')).not.toBeInTheDocument();
  });

  it('says login is not ready when nothing is configured', () => {
    render(<LoginForm googleClientId={undefined} devLoginEnabled={false} />);
    expect(screen.getByText(/로그인을 준비하고 있어요/)).toBeInTheDocument();
  });
});

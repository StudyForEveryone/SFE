import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PrivacyPage from './privacy/page';
import TermsPage from './terms/page';
import { LoginForm } from './login/LoginForm';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ login: vi.fn(), loginWithGoogle: vi.fn() }),
}));

describe('privacy policy', () => {
  it('states what is collected, that email is not stored, overseas transfer, and the age limit', () => {
    render(<PrivacyPage />);
    expect(screen.getByRole('heading', { level: 1, name: '개인정보처리방침' })).toBeInTheDocument();
    expect(screen.getByText(/구글 계정 고유 식별자/)).toBeInTheDocument();
    expect(screen.getAllByText(/이메일 주소는 저장하지 않/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/싱가포르/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/만 14세 미만/).length).toBeGreaterThan(0);
    expect(screen.getByText(/시행일/)).toBeInTheDocument();
  });
});

describe('terms of service', () => {
  it('has the title, age limit, and prohibited conduct', () => {
    render(<TermsPage />);
    expect(screen.getByRole('heading', { level: 1, name: '이용약관' })).toBeInTheDocument();
    expect(screen.getAllByText(/만 14세 이상/).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /금지/ })).toBeInTheDocument();
  });
});

describe('login page legal notice', () => {
  it('links to the terms and the privacy policy', () => {
    render(<LoginForm googleClientId="cid.apps.googleusercontent.com" devLoginEnabled={false} />);
    expect(screen.getByRole('link', { name: '이용약관' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute('href', '/privacy');
  });
});

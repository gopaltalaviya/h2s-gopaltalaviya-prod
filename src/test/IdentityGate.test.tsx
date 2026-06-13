import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('@/lib/client/api', () => ({ apiClient: { identify: vi.fn() } }));

import { apiClient } from '@/lib/client/api';
import { IdentityGate } from '@/components/IdentityGate';

const identifyMock = vi.mocked(apiClient.identify);

const okIdentity = {
  ok: true as const,
  data: {
    identity: {
      studentId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      displayName: 'Jo',
      email: 'jo@example.com',
    },
  },
};

beforeEach(() => identifyMock.mockReset());

describe('IdentityGate', () => {
  it('defaults to log-in (email + password, no name field)', () => {
    render(<IdentityGate onIdentified={vi.fn()} />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/your name/i)).not.toBeInTheDocument();
  });

  it('reveals the name field in sign-up mode', () => {
    render(<IdentityGate onIdentified={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
  });

  it('logs in with valid credentials and reports the identity', async () => {
    identifyMock.mockResolvedValue(okIdentity);
    const onIdentified = vi.fn();
    const { container } = render(<IdentityGate onIdentified={onIdentified} />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'jo@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'super-secret-1' },
    });
    fireEvent.submit(container.querySelector('form')!);

    await waitFor(() => expect(onIdentified).toHaveBeenCalledTimes(1));
    expect(identifyMock).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'login', email: 'jo@example.com' }),
    );
  });

  it('blocks sign-up with a weak password (no network call)', () => {
    const { container } = render(<IdentityGate onIdentified={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'Jo' } });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'jo@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'short' } });
    fireEvent.submit(container.querySelector('form')!);

    expect(identifyMock).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8/i);
  });
});

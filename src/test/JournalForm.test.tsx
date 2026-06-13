import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { JournalForm } from '@/components/JournalForm';
import { makeEntry } from './factories';
import type { AnalyzeResponse } from '@/lib/client/api';
import type { ApiResponse } from '@/lib/domain/schemas';

const okResponse: ApiResponse<AnalyzeResponse> = {
  ok: true,
  data: {
    entry: makeEntry(),
    crisis: { isCrisis: false, helplines: [] },
    securityCompromiseDetected: false,
    downtrend: false,
  },
};

describe('JournalForm', () => {
  it('renders labelled controls', () => {
    render(<JournalForm onResult={vi.fn()} submit={vi.fn()} />);
    expect(screen.getByLabelText(/journal entry/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/mood/i)).toBeInTheDocument();
  });

  it('blocks submit on empty body and shows an alert', () => {
    const submit = vi.fn();
    render(<JournalForm onResult={vi.fn()} submit={submit} />);
    fireEvent.click(screen.getByRole('button', { name: /analyse my entry/i }));
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
  });

  it('submits a valid entry and reports the result', async () => {
    const submit = vi.fn().mockResolvedValue(okResponse);
    const onResult = vi.fn();
    render(<JournalForm onResult={onResult} submit={submit} />);

    fireEvent.change(screen.getByLabelText(/journal entry/i), {
      target: { value: 'I feel stressed about my exam tomorrow.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /analyse my entry/i }));

    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(1));
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('disables the submit button while loading', async () => {
    let resolve: (value: ApiResponse<AnalyzeResponse>) => void = () => {};
    const submit = vi.fn(
      () =>
        new Promise<ApiResponse<AnalyzeResponse>>((r) => {
          resolve = r;
        }),
    );
    render(<JournalForm onResult={vi.fn()} submit={submit} />);

    fireEvent.change(screen.getByLabelText(/journal entry/i), {
      target: { value: 'I feel stressed today.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /analyse my entry/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /analysing/i })).toBeDisabled(),
    );
    resolve(okResponse);
  });
});

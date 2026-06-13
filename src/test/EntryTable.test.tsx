import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EntryTable } from '@/components/EntryTable';
import type { EntriesQuery } from '@/lib/domain/schemas';
import { makeEntry, makeAnalysis } from './factories';

const query: EntriesQuery = { page: 1, pageSize: 10, sort: 'newest' };

function renderTable(overrides: Partial<Parameters<typeof EntryTable>[0]> = {}) {
  const onQueryChange = vi.fn();
  const onReanalyze = vi.fn();
  render(
    <EntryTable
      entries={[
        makeEntry({ id: '11111111-1111-1111-1111-111111111111' }),
        makeEntry({
          id: '22222222-2222-2222-2222-222222222222',
          analysis: makeAnalysis({ stressCategory: 'burnout' }),
        }),
      ]}
      query={query}
      total={2}
      totalPages={1}
      onQueryChange={onQueryChange}
      onReanalyze={onReanalyze}
      reanalyzingId={null}
      {...overrides}
    />,
  );
  return { onQueryChange, onReanalyze };
}

describe('EntryTable', () => {
  it('renders one expandable control per entry', () => {
    renderTable();
    expect(screen.getAllByRole('button', { name: /details/i })).toHaveLength(2);
  });

  it('updates the query when the category filter changes', () => {
    const { onQueryChange } = renderTable();
    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: 'burnout' },
    });
    expect(onQueryChange).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'burnout', page: 1 }),
    );
  });

  it('updates the query when searching', () => {
    const { onQueryChange } = renderTable();
    fireEvent.change(screen.getByLabelText(/search/i), {
      target: { value: 'exam' },
    });
    expect(onQueryChange).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'exam', page: 1 }),
    );
  });

  it('reflects the provided (filtered) result set', () => {
    renderTable({
      entries: [makeEntry({ id: '33333333-3333-3333-3333-333333333333' })],
      total: 1,
    });
    expect(screen.getAllByRole('button', { name: /details/i })).toHaveLength(1);
  });
});

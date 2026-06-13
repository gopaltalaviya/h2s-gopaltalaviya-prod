import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import { JournalForm } from '@/components/JournalForm';
import { EntryTable } from '@/components/EntryTable';
import { AnalyticsPanel } from '@/components/AnalyticsPanel';
import { TrendPanel } from '@/components/TrendPanel';
import { CompanionChat } from '@/components/CompanionChat';
import { IdentityGate } from '@/components/IdentityGate';
import { computeAnalytics } from '@/lib/domain/analytics';
import type { EntriesQuery } from '@/lib/domain/schemas';
import { makeEntry } from './factories';

/**
 * Wrap each component in proper landmarks + a single h1 so axe's page-level
 * rules (region, landmark-one-main, page-has-heading-one) are satisfied and we
 * are genuinely testing the component's own accessibility.
 */
function Page({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <header>
        <h1>MindGuard test harness</h1>
      </header>
      <main>{children}</main>
    </div>
  );
}

const query: EntriesQuery = { page: 1, pageSize: 10, sort: 'newest' };

describe('accessibility (jest-axe)', () => {
  it('JournalForm has no violations', async () => {
    const { container } = render(
      <Page>
        <JournalForm onResult={vi.fn()} submit={vi.fn()} />
      </Page>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('EntryTable has no violations', async () => {
    const { container } = render(
      <Page>
        <EntryTable
          entries={[makeEntry()]}
          query={query}
          total={1}
          totalPages={1}
          onQueryChange={vi.fn()}
          onReanalyze={vi.fn()}
          reanalyzingId={null}
        />
      </Page>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('AnalyticsPanel has no violations', async () => {
    const analytics = computeAnalytics([makeEntry()]);
    const { container } = render(
      <Page>
        <AnalyticsPanel analytics={analytics} />
      </Page>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('TrendPanel has no violations', async () => {
    const analytics = computeAnalytics([makeEntry()]);
    const { container } = render(
      <Page>
        <TrendPanel analytics={analytics} />
      </Page>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('CompanionChat has no violations', async () => {
    const { container } = render(
      <Page>
        <CompanionChat />
      </Page>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('IdentityGate has no violations', async () => {
    const { container } = render(
      <Page>
        <IdentityGate onIdentified={vi.fn()} />
      </Page>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

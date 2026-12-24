import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FinishSheet } from './FinishSheet.tsx';

// Intent: Finish on a workout with no logged sets says so, and does not sit on "Saving your sets".
describe('FinishSheet with nothing logged', () => {
  it('reads "No sets logged yet." once the summary has loaded empty', () => {
    render(
      <FinishSheet
        lines={[]}
        loading={false}
        offline={false}
        failed={false}
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('No sets logged yet.')).toBeVisible();
    expect(screen.queryByText(/Saving your sets/)).not.toBeInTheDocument();
  });
});

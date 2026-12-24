import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GoalAttachment, GoalDetail } from '@nee3/shared-types';
import { AxiosError } from 'axios';
import { AttachmentSection } from './AttachmentSection.tsx';

const createLink = vi.fn().mockResolvedValue({});
const deleteAttachment = vi.fn();
vi.mock('../../api/goalHooks.ts', () => ({
  useCreateLink: () => ({ mutateAsync: createLink, isPending: false }),
  useUploadFile: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteAttachment: () => ({ mutate: deleteAttachment }),
}));

const link: GoalAttachment = {
  id: 4,
  goalId: 1,
  kind: 'link',
  title: 'Hip mobility guide',
  localDate: '2026-12-01',
  url: 'https://example.com/hips',
  fileName: null,
  contentType: null,
  size: null,
  createdAt: '2026-12-01T10:00:00.000Z',
};
const pdf: GoalAttachment = {
  ...link,
  id: 5,
  kind: 'file',
  title: 'IR and ER assessment',
  localDate: null,
  url: null,
  fileName: 'assessment.pdf',
  contentType: 'application/pdf',
  size: 2048,
};
const goalOf = (attachments: GoalAttachment[], status = 'active') =>
  ({ id: 1, status, attachments }) as unknown as GoalDetail;

// AETE-32 plan, part goal-files-links: add a link, open a link or a file, delete one.
describe('AttachmentSection', () => {
  it('opens a link at its address and a file through the goal files route', () => {
    render(<AttachmentSection goal={goalOf([link, pdf])} />);
    expect(screen.getByRole('link', { name: 'Hip mobility guide' })).toHaveAttribute(
      'href',
      'https://example.com/hips',
    );
    expect(screen.getByRole('link', { name: 'IR and ER assessment' })).toHaveAttribute(
      'href',
      '/api/goals/1/files/5',
    );
  });

  it('adds a link with its optional date, null when left empty', async () => {
    const user = userEvent.setup();
    render(<AttachmentSection goal={goalOf([])} />);
    await user.click(screen.getByRole('button', { name: 'Add link' }));
    await user.type(screen.getByLabelText('Title'), 'Guide');
    await user.type(screen.getByLabelText('Web address'), 'https://example.com/g');
    await user.click(screen.getByRole('button', { name: 'Save link' }));
    await waitFor(() =>
      expect(createLink).toHaveBeenCalledWith({
        title: 'Guide',
        localDate: null,
        url: 'https://example.com/g',
      }),
    );
  });

  it("shows the server's own sentence when it refuses a link", async () => {
    const refusal = new AxiosError('Request failed with status code 400');
    refusal.response = {
      status: 400,
      data: { error: 'A link needs a web address starting with http or https.' },
    } as AxiosError['response'];
    createLink.mockRejectedValueOnce(refusal);
    const user = userEvent.setup();
    render(<AttachmentSection goal={goalOf([])} />);
    await user.click(screen.getByRole('button', { name: 'Add link' }));
    await user.type(screen.getByLabelText('Title'), 'Guide');
    await user.type(screen.getByLabelText('Web address'), 'ftp://example.com');
    await user.click(screen.getByRole('button', { name: 'Save link' }));
    expect(
      await screen.findByText('A link needs a web address starting with http or https.'),
    ).toBeInTheDocument();
  });

  it('deletes a link at once, by id', async () => {
    const user = userEvent.setup();
    deleteAttachment.mockClear();
    render(<AttachmentSection goal={goalOf([link])} />);
    await user.click(screen.getByRole('button', { name: 'Delete Hip mobility guide' }));
    expect(deleteAttachment).toHaveBeenCalledWith(4);
  });

  it('asks once before deleting a file, and keeps it when the person keeps it', async () => {
    const user = userEvent.setup();
    deleteAttachment.mockClear();
    render(<AttachmentSection goal={goalOf([pdf])} />);
    await user.click(screen.getByRole('button', { name: 'Delete IR and ER assessment' }));
    expect(deleteAttachment).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Keep' }));
    expect(deleteAttachment).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Delete IR and ER assessment' }));
    await user.click(screen.getByRole('button', { name: 'Delete file' }));
    expect(deleteAttachment).toHaveBeenCalledWith(5, expect.anything());
  });

  it('offers no add or delete on an ended goal', () => {
    render(<AttachmentSection goal={goalOf([pdf], 'achieved')} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('link', { name: 'IR and ER assessment' })).toBeInTheDocument();
  });
});

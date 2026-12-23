import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

const mockUseMediaQuery = vi.fn();
const mockUseAuth = vi.fn();
const mockNavigate = vi.fn();
const mockLogout = vi.fn();
const mockUseReviewDueCount = vi.fn();
const mockUseGoalSummary = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    children,
    onClick,
    'aria-label': ariaLabel,
  }: {
    to: string;
    children: ReactNode;
    onClick?: () => void;
    'aria-label'?: string;
  }) => (
    <a href={to} onClick={onClick} aria-label={ariaLabel}>
      {children}
    </a>
  ),
  useMatchRoute: () => () => false,
  useNavigate: () => mockNavigate,
}));

vi.mock('../AuthProvider.tsx', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../../styling/useMediaQuery.ts', () => ({
  useMediaQuery: () => mockUseMediaQuery(),
}));

// The rail's Review link reads its own count, and the rail is rendered here without the app's
// query provider around it - as every other module read in a shell test is.
vi.mock('../../modules/notes/api/reviewHooks.ts', () => ({
  useReviewDueCount: () => mockUseReviewDueCount(),
}));

vi.mock('../../modules/goals/api/goalHooks.ts', () => ({
  useGoalSummary: () => mockUseGoalSummary(),
}));

const { Nav } = await import('./Nav.tsx');

const loggedInUser = {
  id: 1,
  username: 'alice',
  email: 'alice@example.com',
  createdAt: '',
  updatedAt: '',
};

describe('Nav', () => {
  beforeEach(() => {
    mockUseMediaQuery.mockReset();
    mockUseAuth.mockReset();
    mockNavigate.mockReset();
    mockLogout.mockReset();
    mockUseReviewDueCount.mockReset();
    mockUseGoalSummary.mockReset();
    mockUseGoalSummary.mockReturnValue({ data: { openCheckInCount: 0 } });
    mockUseReviewDueCount.mockReturnValue({ data: { dueCount: 3 } });
    mockUseAuth.mockReturnValue({ user: loggedInUser, logout: mockLogout });
  });

  describe('below the mobile breakpoint', () => {
    beforeEach(() => {
      mockUseMediaQuery.mockReturnValue(true);
    });

    it('shows only the wordmark and hamburger toggle by default', () => {
      render(<Nav />);

      expect(screen.getByRole('link', { name: 'Aeternus' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Journal' })).not.toBeInTheDocument();
      expect(screen.queryByText('alice')).not.toBeInTheDocument();
    });

    it('opens the drawer on hamburger click, revealing links and the account block', async () => {
      render(<Nav />);

      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'Journal' })).toBeInTheDocument();
      });
      expect(screen.getByText('alice')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Close menu' })).toBeInTheDocument();
    });

    it('closes the drawer when the toggle is clicked again', async () => {
      render(<Nav />);

      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'Journal' })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));

      await waitFor(() => {
        expect(screen.queryByRole('link', { name: 'Journal' })).not.toBeInTheDocument();
      });
    });

    it('closes the drawer when a nav link inside it is clicked', async () => {
      render(<Nav />);

      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'Journal' })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('link', { name: 'Journal' }));

      await waitFor(() => {
        expect(screen.queryByRole('link', { name: 'Journal' })).not.toBeInTheDocument();
      });
    });

    it('shows the dev-only UI components link, gated the same way as today', async () => {
      render(<Nav />);

      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'UI components' })).toBeInTheDocument();
      });
    });

    it('shows username and log out for a logged-in user', async () => {
      render(<Nav />);

      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

      await waitFor(() => {
        expect(screen.getByText('alice')).toBeInTheDocument();
      });
      expect(screen.getByRole('link', { name: 'Log out' })).toBeInTheDocument();
    });

    it('shows log in and register links for a logged-out user', async () => {
      mockUseAuth.mockReturnValue({ user: null, logout: mockLogout });
      render(<Nav />);

      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
      });
      expect(screen.getByRole('link', { name: 'Register' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Journal' })).not.toBeInTheDocument();
    });
  });

  describe('at or above the mobile breakpoint', () => {
    beforeEach(() => {
      mockUseMediaQuery.mockReturnValue(false);
    });

    // Notes itself is a heading, not a destination: the module has no landing page, so the
    // rail leads straight to Read.
    it('files Read under a Notes heading rather than linking Notes itself', () => {
      render(<Nav />);

      expect(screen.getByText('Notes')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Notes' })).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Read' })).toHaveAttribute('href', '/notes/read');
    });

    // Topics is a page of the module like the other two, listed first because it is the
    // vocabulary the other two are filed under (#104).
    it('lists Topics, Read and Review under the Notes heading, in that order', () => {
      render(<Nav />);

      const hrefs = screen
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
        .filter((href) => href?.startsWith('/notes/'));

      expect(hrefs).toEqual(['/notes/topics', '/notes/read', '/notes/review']);
      expect(screen.getByRole('link', { name: 'Topics' })).toHaveAttribute('href', '/notes/topics');
    });

    it('puts Goals above Journal at the top of the rail', () => {
      render(<Nav />);

      const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));

      expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('href', '/goals');
      expect(hrefs.indexOf('/goals')).toBeLessThan(hrefs.indexOf('/journal'));
    });

    // The captain's plan: a "N to check in" pill on the Goals link that never shows a zero.
    it('badges Goals with the goals open for check-in this week', () => {
      mockUseGoalSummary.mockReturnValue({ data: { openCheckInCount: 2 } });
      render(<Nav />);

      expect(screen.getByRole('link', { name: 'Goals · 2 to check in' })).toHaveAttribute(
        'href',
        '/goals',
      );
    });

    it('shows no pill on Goals when nothing is open for check-in', () => {
      render(<Nav />);

      expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('href', '/goals');
    });

    it('badges Review with the notes that have never been answered', () => {
      render(<Nav />);

      expect(screen.getByRole('link', { name: 'Review · 3 due' })).toHaveAttribute(
        'href',
        '/notes/review',
      );
    });

    // Nothing accrues and nothing is overdue, so a count that has reached zero says so rather
    // than vanishing.
    it('badges Review with zero once nothing is left unanswered', () => {
      mockUseReviewDueCount.mockReturnValue({ data: { dueCount: 0 } });
      render(<Nav />);

      expect(screen.getByRole('link', { name: 'Review · 0 due' })).toBeInTheDocument();
    });

    it('leaves the Review badge off until the count has been read', () => {
      mockUseReviewDueCount.mockReturnValue({ data: undefined });
      render(<Nav />);

      expect(screen.getByRole('link', { name: 'Review' })).toBeInTheDocument();
    });

    it('renders the full desktop rail with no hamburger', () => {
      render(<Nav />);

      expect(screen.getByRole('link', { name: /Aeternus/ })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Journal' })).toBeInTheDocument();
      expect(screen.getByText('alice')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument();
    });
  });
});

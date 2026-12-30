import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MuscleArea } from '@nee3/shared-types';
import { MUSCLE_AREAS, expand } from '../../utils/muscles.ts';
import { BodyFigure } from './BodyFigure.tsx';

const bench = expand({
  main: ['chest-middle', 'chest-lower'],
  helps: ['chest-upper', 'front-shoulders', 'triceps'],
});
const paths = (container: HTMLElement, id: MuscleArea) =>
  Array.from(container.querySelectorAll(`path[data-muscle="${id}"]`));

// Intent: AETE-65 spec 3-6 - each muscle is main, helps or rest on both views, hovering or
// focusing a chip names it with an ink arrow label, a tap pins it on touch.
describe('BodyFigure', () => {
  it('draws main, helping and unworked muscles in their own state on both sides', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    const lower = paths(container, 'chest-lower');
    expect(lower).toHaveLength(2);
    lower.forEach((path) => expect(path).toHaveAttribute('data-state', 'main'));
    paths(container, 'chest-upper').forEach((path) =>
      expect(path).toHaveAttribute('data-state', 'helps'),
    );
    expect(paths(container, 'triceps-long').length).toBeGreaterThan(0);
    paths(container, 'triceps-long').forEach((path) =>
      expect(path).toHaveAttribute('data-state', 'helps'),
    );
    paths(container, 'calves-gastroc').forEach((path) =>
      expect(path).toHaveAttribute('data-state', 'rest'),
    );
  });

  it('draws every muscle and part on at least one view', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    MUSCLE_AREAS.forEach((id) => expect(paths(container, id).length).toBeGreaterThan(0));
    expect(paths(container, 'shins').length).toBeGreaterThan(0);
  });

  // Muscle parts request: a saved calves lights the gastrocnemius and soleus, never the shins.
  it('keeps the shins at rest when the calves are saved whole', () => {
    const { container } = render(
      <BodyFigure states={expand({ main: ['calves'], helps: [] })} height={280} />,
    );
    paths(container, 'shins').forEach((path) => expect(path).toHaveAttribute('data-state', 'rest'));
    paths(container, 'calves-soleus').forEach((path) =>
      expect(path).toHaveAttribute('data-state', 'main'),
    );
  });

  it('names the lit muscles of each view for a screen reader', () => {
    render(<BodyFigure states={bench} height={280} />);
    expect(
      screen.getByRole('img', {
        name: 'Front view. Main: Middle chest, Lower chest. Helps: Upper chest, Front shoulders, Triceps lateral head.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Back view. Helps: Triceps long head, Triceps medial head, Triceps lateral head.',
      }),
    ).toBeInTheDocument();
  });

  it('says no muscle is worked when none is', () => {
    render(<BodyFigure states={expand(null)} height={280} />);
    expect(screen.getAllByRole('img', { name: /No muscles worked\.$/ })).toHaveLength(2);
  });

  it('labels the muscle under the mouse with its name, hint and second line, and darkens it whole', async () => {
    const { container } = render(
      <BodyFigure
        states={expand({ main: ['adductors'], helps: [] })}
        height={280}
        describe={(id) => (id === 'adductors' ? 'Main in Copenhagen plank' : undefined)}
      />,
    );
    const [first] = paths(container, 'adductors');
    await userEvent.hover(first!);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Adductors · inner thigh');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Main in Copenhagen plank');
    paths(container, 'adductors').forEach((path) => {
      expect(path).toHaveAttribute('data-hot', 'true');
      expect(path.getAttribute('style')).toContain(
        'color-mix(in srgb, var(--chakra-colors-muscle-main) 80%, black)',
      );
    });
    expect(paths(container, 'quads-inner')[0]).not.toHaveAttribute('data-hot');
    expect(paths(container, 'quads-inner')[0]!.getAttribute('style')).not.toContain('color-mix');
    await userEvent.unhover(first!);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  // Muscle parts request: hovering a part names and darkens that part alone.
  it('names a part with its state and darkens only that part', async () => {
    const { container } = render(
      <BodyFigure
        states={bench}
        height={280}
        describe={(id) => (id === 'chest-upper' ? 'Helps' : undefined)}
      />,
    );
    await userEvent.hover(paths(container, 'chest-upper')[0]!);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Upper chest');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Helps');
    paths(container, 'chest-upper').forEach((path) =>
      expect(path).toHaveAttribute('data-hot', 'true'),
    );
    expect(paths(container, 'chest-lower')[0]).not.toHaveAttribute('data-hot');
  });

  it('darkens every part of a Muscle whose chip has the focus', () => {
    const { container } = render(<BodyFigure states={bench} height={280} focusedId="chest" />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Chest');
    ['chest-upper', 'chest-middle', 'chest-lower'].forEach((id) =>
      paths(container, id as MuscleArea).forEach((path) =>
        expect(path).toHaveAttribute('data-hot', 'true'),
      ),
    );
  });

  it('labels the muscle of a focused chip with no pointer involved', () => {
    const { rerender } = render(<BodyFigure states={bench} height={280} focusedId="triceps" />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Triceps');
    rerender(<BodyFigure states={bench} height={280} focusedId={null} />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('pins a label on a touch tap and clears it on a tap elsewhere', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    const [chest] = paths(container, 'chest-lower');
    fireEvent.pointerDown(chest!, { pointerType: 'touch' });
    fireEvent.click(chest!);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Lower chest');
    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('does not pin on a mouse click', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    const [chest] = paths(container, 'chest-lower');
    fireEvent.pointerDown(chest!, { pointerType: 'mouse' });
    fireEvent.click(chest!);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('hands a click to onCycle when editable and not otherwise', async () => {
    const onCycle = vi.fn();
    const { container, rerender } = render(
      <BodyFigure states={bench} height={280} onCycle={onCycle} />,
    );
    await userEvent.click(paths(container, 'chest-lower')[0]!);
    expect(onCycle).not.toHaveBeenCalled();
    rerender(<BodyFigure states={bench} height={280} onCycle={onCycle} editable />);
    await userEvent.click(paths(container, 'chest-lower')[0]!);
    expect(onCycle).toHaveBeenCalledWith('chest-lower');
  });

  // AETE-66's workout page keeps the figure in a 300 px column.
  it('fits a 300 px column at the heights the pages use', () => {
    [280, 300].forEach((height) => {
      const { container, unmount } = render(<BodyFigure states={bench} height={height} />);
      const widths = Array.from(container.querySelectorAll('svg')).map((svg) =>
        Number(svg.getAttribute('width')?.replace('px', '')),
      );
      expect(widths).toHaveLength(2);
      expect(widths[0]! + widths[1]! + 4).toBeLessThanOrEqual(300);
      unmount();
    });
  });

  // A 360 px phone's card gives the figure 254 px, which two 300 px views (282 px) would overflow.
  it('shrinks both views to fit a card narrower than they are', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(254);
    vi.stubGlobal(
      'ResizeObserver',
      // `new ResizeObserver()` needs a function; an arrow cannot be constructed.
      // eslint-disable-next-line prefer-arrow-callback
      vi.fn(function observer(onResize: () => void) {
        return { observe: () => onResize(), disconnect: vi.fn() };
      }),
    );
    const { container } = render(<BodyFigure states={bench} height={300} />);
    // (254 - 4 gap) / 2 = 125 px wide each; 125 / (644 / 1395) rounds down to 270 px tall.
    container
      .querySelectorAll('svg')
      .forEach((svg) => expect(svg).toHaveAttribute('height', '270px'));
    width.mockRestore();
    vi.unstubAllGlobals();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MUSCLES, type MuscleId } from '@nee3/shared-types';
import { statesOf } from '../../utils/muscles.ts';
import { BodyFigure } from './BodyFigure.tsx';

const bench = statesOf({ main: ['chest'], helps: ['front-shoulders', 'triceps'] });
const paths = (container: HTMLElement, id: MuscleId) =>
  Array.from(container.querySelectorAll(`path[data-muscle="${id}"]`));

// Intent: AETE-65 spec 3-6 - each muscle is main, helps or rest on both views, hovering or
// focusing a chip names it with an ink arrow label, a tap pins it on touch.
describe('BodyFigure', () => {
  it('draws main, helping and unworked muscles in their own state on both sides', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    const chest = paths(container, 'chest');
    expect(chest).toHaveLength(2);
    chest.forEach((path) => expect(path).toHaveAttribute('data-state', 'main'));
    expect(paths(container, 'triceps').length).toBeGreaterThan(0);
    paths(container, 'triceps').forEach((path) =>
      expect(path).toHaveAttribute('data-state', 'helps'),
    );
    paths(container, 'calves').forEach((path) =>
      expect(path).toHaveAttribute('data-state', 'rest'),
    );
  });

  it('draws every muscle id on at least one view', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    MUSCLES.forEach(({ id }) => expect(paths(container, id).length).toBeGreaterThan(0));
  });

  it('names the lit muscles of each view for a screen reader', () => {
    render(<BodyFigure states={bench} height={280} />);
    expect(
      screen.getByRole('img', {
        name: 'Front view. Main: Chest. Helps: Front shoulders, Triceps.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Back view. Helps: Triceps.' })).toBeInTheDocument();
  });

  it('says no muscle is worked when none is', () => {
    render(<BodyFigure states={statesOf(null)} height={280} />);
    expect(screen.getAllByRole('img', { name: /No muscles worked\.$/ })).toHaveLength(2);
  });

  it('labels the muscle under the mouse with its name, hint and second line, and darkens it whole', async () => {
    const { container } = render(
      <BodyFigure
        states={statesOf({ main: ['adductors'], helps: [] })}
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
    expect(paths(container, 'quads')[0]).not.toHaveAttribute('data-hot');
    expect(paths(container, 'quads')[0]!.getAttribute('style')).not.toContain('color-mix');
    await userEvent.unhover(first!);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('labels the muscle of a focused chip with no pointer involved', () => {
    const { rerender } = render(<BodyFigure states={bench} height={280} focusedId="triceps" />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Triceps');
    rerender(<BodyFigure states={bench} height={280} focusedId={null} />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('pins a label on a touch tap and clears it on a tap elsewhere', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    const [chest] = paths(container, 'chest');
    fireEvent.pointerDown(chest!, { pointerType: 'touch' });
    fireEvent.click(chest!);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Chest');
    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('does not pin on a mouse click', () => {
    const { container } = render(<BodyFigure states={bench} height={280} />);
    const [chest] = paths(container, 'chest');
    fireEvent.pointerDown(chest!, { pointerType: 'mouse' });
    fireEvent.click(chest!);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('hands a click to onCycle when editable and not otherwise', async () => {
    const onCycle = vi.fn();
    const { container, rerender } = render(
      <BodyFigure states={bench} height={280} onCycle={onCycle} />,
    );
    await userEvent.click(paths(container, 'chest')[0]!);
    expect(onCycle).not.toHaveBeenCalled();
    rerender(<BodyFigure states={bench} height={280} onCycle={onCycle} editable />);
    await userEvent.click(paths(container, 'chest')[0]!);
    expect(onCycle).toHaveBeenCalledWith('chest');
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

  // Intent: review finding figure-overflows-narrow-phones - on a 360 px phone the card gives
  // the figure 254 px, which two 300 px views (282 px) would overflow.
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

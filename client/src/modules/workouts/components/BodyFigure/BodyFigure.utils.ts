import { BODY_VIEWBOX, type BodyView, type MusclePath } from './bodyPaths.ts';

const [VIEW_X, VIEW_Y, VIEW_W, VIEW_H] = BODY_VIEWBOX.split(' ').map(Number) as [
  number,
  number,
  number,
  number,
];

// Width over height of one view.
export const VIEW_ASPECT = VIEW_W / VIEW_H;

// The gap between the front and back views, in pixels.
export const VIEW_GAP = 4;

// The middle of a path's bounding box, in drawing units. Paths are absolute, so every pair of
// numbers is a point (a curve's control points sit inside the box a muscle already spans).
export const centreOf = (d: string): { x: number; y: number } => {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
};

export const viewSize = (height: number): { width: number; height: number } => ({
  width: Math.round(height * VIEW_ASPECT),
  height,
});

// The tallest view, up to `height`, whose two views and gap fit in `room` pixels.
export const fitHeight = (room: number, height: number): number =>
  Math.min(height, Math.floor((room - VIEW_GAP) / 2 / VIEW_ASPECT));

// Where a path's centre sits in the figure, in pixels from its top left, with the front view
// on the left and the back view beside it.
export const anchorOf = (
  view: BodyView,
  path: MusclePath,
  height: number,
): { x: number; y: number } => {
  const { width } = viewSize(height);
  const c = centreOf(path.d);
  return {
    x: (view === 'front' ? 0 : width + VIEW_GAP) + ((c.x - VIEW_X) / VIEW_W) * width,
    y: ((c.y - VIEW_Y) / VIEW_H) * height,
  };
};

// The ids in the order they would stand after moving one a step; null when it is already at
// that end, so the caller sends nothing.
export const moveId = (ids: number[], id: number, step: -1 | 1): number[] | null => {
  const from = ids.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return null;
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
};

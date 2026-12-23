// The window for setting the year's goals runs from Dec 26 to Jan 10 (CONTEXT.md, Year start;
// fresh starts raise commitment, Dai, Milkman and Riis, 2014). It is the year being started that is returned, so
// a Dec 28 visit offers next year and a Jan 5 visit offers this one.
export const yearStartYear = (today: string): number | null => {
  const year = Number(today.slice(0, 4));
  const monthDay = today.slice(5);
  if (monthDay >= '12-26') return year + 1;
  if (monthDay <= '01-10') return year;
  return null;
};

// The look of a Topic wherever one appears: on a catalog card, on the Source header, inherited
// on a filed note, in the composer's tagger, and as a filter in the catalog's strip. One
// declaration rather than five, because a Topic has to be recognisable as the same thing in all
// of them - a cross-cutting label, read in the label rung like the module's other labels.
// A rust-tinted pill, the Chip's rust tone: rust is the design system's tag color, and a light
// tint rather than a fill keeps it from becoming the ground when a Topic is said many times on
// one page (docs/design/design-system.md).
export const TOPIC_CHIP = {
  textStyle: 'label',
  color: 'rust',
  bg: 'rust/10',
  borderRadius: 'pills',
  px: '2',
  py: '0.5',
  // Never wrapped mid-word: a Topic name is one token, and a name broken across two lines reads
  // as two Topics.
  whiteSpace: 'nowrap',
} as const;

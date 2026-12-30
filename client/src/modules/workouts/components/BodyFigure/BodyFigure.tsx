import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MuscleArea } from '@nee3/shared-types';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { covers, hintOf, nameOf, type AreaStates, type MuscleState } from '../../utils/muscles.ts';
import { BODY_OUTLINE, BODY_VIEWBOX, MUSCLE_PATHS, type BodyView } from './bodyPaths.ts';
import { VIEW_GAP, anchorOf, fitHeight, viewSize } from './BodyFigure.utils.ts';

const VIEWS: BodyView[] = ['front', 'back'];
const LABEL_GAP = 12;
// The phone's sticky header (MobileNav, 4rem) covers the top of the window, so a label that
// would reach it flips below the muscle.
const HEADER_HEIGHT = 64;

// The figure's colours are theme tokens (muscle.main, muscle.mainLine, ...); an SVG path takes
// them as CSS variables.
// WebKit ignores CSS filters on SVG, so the muscle under the pointer is drawn 20% darker by
// mixing its colour with black, which every engine draws.
const darker = (value: string): string => `color-mix(in srgb, ${value} 80%, black)`;

const color = (token: string): string =>
  `var(--chakra-colors-muscle-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)})`;

interface Spot {
  // The area under the pointer, or the first area of the Muscle a chip points at.
  id: MuscleArea;
  // What the label names and describes, and what darkens: the area, or the whole Muscle a chip
  // points at.
  label: MuscleArea;
  view: BodyView;
  index: number;
}

const ariaLabel = (view: BodyView, states: AreaStates): string => {
  const ids = [...new Set(MUSCLE_PATHS[view].map((path) => path.id))];
  const named = (state: MuscleState) =>
    ids
      .filter((id) => states[id] === state)
      .map(nameOf)
      .join(', ');
  const parts = [`${view === 'front' ? 'Front' : 'Back'} view.`];
  const main = named('main');
  const helps = named('helps');
  if (main) parts.push(`Main: ${main}.`);
  if (helps) parts.push(`Helps: ${helps}.`);
  if (!main && !helps) parts.push('No muscles worked.');
  return parts.join(' ');
};

export interface BodyFigureProps {
  states: AreaStates;
  // Each view's height in pixels; the two views sit side by side.
  height: number;
  // The second line of a muscle's label, such as "Main in Bench press".
  describe?: (id: MuscleArea) => string | undefined;
  // A muscle or part whose chip has the keyboard focus, labelled as if the mouse were over it.
  focusedId?: MuscleArea | null;
  editable?: boolean;
  onCycle?: (id: MuscleArea) => void;
}

// A man seen from the front and the back with each muscle shaded by how hard it works. A
// part the mouse is over (or a tap pins, on touch) darkens, with every piece of it, and an ink
// arrow label names it; a chip's whole Muscle darkens all its parts.
export function BodyFigure({
  states,
  height: wanted,
  describe,
  focusedId = null,
  editable = false,
  onCycle,
}: BodyFigureProps) {
  const [hover, setHover] = useState<Spot | null>(null);
  const [pinned, setPinned] = useState<Spot | null>(null);
  const lastPointer = useRef('mouse');
  const labelRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  // The width the card gives the figure; 0 until measured, and always in a test DOM.
  const [room, setRoom] = useState(0);
  const [labelBox, setLabelBox] = useState({ width: 0, height: 0, below: false });

  const focusSpot = (): Spot | null => {
    if (!focusedId) return null;
    const view = VIEWS.find((one) => MUSCLE_PATHS[one].some((path) => covers(focusedId, path.id)));
    if (!view) return null;
    const index = MUSCLE_PATHS[view].findIndex((path) => covers(focusedId, path.id));
    return { id: MUSCLE_PATHS[view][index]!.id, label: focusedId, view, index };
  };
  const spot = hover ?? pinned ?? focusSpot();
  // A card narrower than the two views (a 360 or 375 px phone) shrinks the figure to fit.
  const height = room > 0 ? fitHeight(room, wanted) : wanted;
  const { width } = viewSize(height);
  const totalWidth = width * 2 + VIEW_GAP;

  useEffect(() => {
    if (!pinned) return undefined;
    const clear = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.('[data-muscle]')) setPinned(null);
    };
    document.addEventListener('pointerdown', clear);
    return () => document.removeEventListener('pointerdown', clear);
  }, [pinned]);

  useLayoutEffect(() => {
    const box = roomRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(() => setRoom(box.clientWidth));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // The label flips below the muscle when it would leave the top of the window.
  const spotView = spot?.view;
  const spotIndex = spot?.index;
  useLayoutEffect(() => {
    if (spotView === undefined || spotIndex === undefined) return;
    if (!labelRef.current || !figureRef.current) return;
    const box = labelRef.current.getBoundingClientRect();
    const { y } = anchorOf(spotView, MUSCLE_PATHS[spotView][spotIndex]!, height);
    const top = figureRef.current.getBoundingClientRect().top + y;
    setLabelBox({
      width: box.width,
      height: box.height,
      below: top - box.height - LABEL_GAP < HEADER_HEIGHT,
    });
  }, [spotView, spotIndex, height]);

  const anchor = spot ? anchorOf(spot.view, MUSCLE_PATHS[spot.view][spot.index]!, height) : null;
  const left = anchor
    ? Math.max(0, Math.min(anchor.x - labelBox.width / 2, totalWidth - labelBox.width))
    : 0;
  const hint = spot ? hintOf(spot.label) : undefined;
  const second = spot ? describe?.(spot.label) : undefined;

  return (
    <Stack ref={roomRef} width="100%" justify="center">
      <Stack
        ref={figureRef}
        direction="column"
        position="relative"
        width={`${totalWidth}px`}
        maxW="100%"
      >
        <Stack gap={`${VIEW_GAP}px`}>
          {VIEWS.map((view) => (
            <Stack key={view} direction="column">
              <svg
                viewBox={BODY_VIEWBOX}
                width={`${width}px`}
                height={`${height}px`}
                style={{ display: 'block' }}
                role="img"
                aria-label={ariaLabel(view, states)}
                data-view={view}
              >
                <path
                  d={BODY_OUTLINE[view]}
                  style={{ fill: color('skin'), stroke: color('skinLine') }}
                  strokeLinejoin="round"
                />
                {MUSCLE_PATHS[view].map((path, index) => {
                  const state = states[path.id];
                  const hot = spot ? covers(spot.label, path.id) : false;
                  return (
                    <path
                      // eslint-disable-next-line react/no-array-index-key -- the drawing is fixed
                      key={index}
                      d={path.d}
                      strokeLinejoin="round"
                      data-muscle={path.id}
                      data-state={state}
                      data-hot={hot ? 'true' : undefined}
                      style={{
                        fill: hot ? darker(color(state)) : color(state),
                        stroke: hot ? darker(color(`${state}Line`)) : color(`${state}Line`),
                        cursor: editable ? 'pointer' : 'default',
                      }}
                      onPointerDown={(event) => {
                        lastPointer.current = event.pointerType;
                      }}
                      onPointerEnter={(event) => {
                        if (event.pointerType !== 'touch')
                          setHover({ id: path.id, label: path.id, view, index });
                      }}
                      onPointerLeave={() => setHover(null)}
                      onClick={() => {
                        if (editable) onCycle?.(path.id);
                        else if (lastPointer.current === 'touch') {
                          setPinned(
                            pinned?.id === path.id
                              ? null
                              : { id: path.id, label: path.id, view, index },
                          );
                        }
                      }}
                    />
                  );
                })}
              </svg>
              <Text variant="muted" textStyle="label" textAlign="center" mt="1">
                {view === 'front' ? 'Front' : 'Back'}
              </Text>
            </Stack>
          ))}
        </Stack>
        {spot && anchor && (
          <>
            <Stack
              position="absolute"
              left={`${anchor.x - 5}px`}
              top={`${anchor.y - 5}px`}
              w="10px"
              h="10px"
              borderRadius="full"
              bg="ink"
              border="2px solid white"
              boxSizing="border-box"
              pointerEvents="none"
            />
            <Stack
              ref={labelRef}
              direction="column"
              role="tooltip"
              position="absolute"
              left={`${left}px`}
              top={`${labelBox.below ? anchor.y + LABEL_GAP : anchor.y - LABEL_GAP}px`}
              transform={labelBox.below ? undefined : 'translateY(-100%)'}
              bg="ink"
              color="canvas"
              borderRadius="controls"
              px="2.5"
              py="1.5"
              fontFamily="ui"
              fontSize="13px"
              fontWeight="500"
              lineHeight="1.3"
              width="max-content"
              maxW={`${totalWidth}px`}
              pointerEvents="none"
              zIndex="1"
            >
              <Stack
                position="absolute"
                left={`${anchor.x - left - 5}px`}
                top={labelBox.below ? '-4px' : undefined}
                bottom={labelBox.below ? undefined : '-4px'}
                w="10px"
                h="10px"
                bg="ink"
                transform="rotate(45deg)"
              />
              <Stack position="relative" display="block">
                {nameOf(spot.label)}
                {hint ? ` · ${hint}` : ''}
              </Stack>
              {second && (
                <Stack position="relative" display="block" fontWeight="400" opacity={0.8}>
                  {second}
                </Stack>
              )}
            </Stack>
          </>
        )}
      </Stack>
    </Stack>
  );
}

import { useState } from 'react';
import type { WorkoutSide } from '@nee3/shared-types';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { dateText, repsText, weightGroups, weightText } from '../../utils/historyText.ts';
import {
  describeProgress,
  sideName,
  valueText,
  type Progress,
  type ProgressPoint,
} from '../../utils/progressSeries.ts';

const INK_BLUE = 'var(--chakra-colors-ink-blue)';
const MOSS = 'var(--chakra-colors-moss)';
const SURFACE = 'var(--chakra-colors-surface)';

const WIDTH = 320;
const PAD = 12;
const HEIGHT = { full: 120, compact: 44 };

const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const lineColor = (side: WorkoutSide): string => (side === 'right' ? MOSS : INK_BLUE);

// What was done on one day, as its tap callout reads it: each weight with its reps, or the
// reps alone for an exercise with no weight.
const dayText = (point: ProgressPoint, progress: Progress): string => {
  const each = progress.unit === 'lb each';
  if (progress.unit === 'lb' || each) {
    return weightGroups(point.sets)
      .map((group) => `${weightText(group.weight, each)} × ${repsText(group.sets)}`)
      .join(' · ');
  }
  return repsText(point.sets, progress.unit === 's' ? ' s' : '');
};

function Stat({ caption, text, big = false }: { caption: string; text: string; big?: boolean }) {
  return (
    <Stack direction="column" gap="0.5">
      <Text as="span" variant="muted" textStyle="label">
        {caption}
      </Text>
      <Text as="span" fontFamily="heading" fontSize={big ? '2rem' : '1.125rem'} lineHeight="1.1">
        {text}
      </Text>
    </Stack>
  );
}

export interface ProgressGraphProps {
  progress: Progress;
  // The graph's name for a screen reader, such as "Weight progress".
  label: string;
  variant?: 'full' | 'compact';
}

// One exercise's history, a point per finished workout, evenly spaced however many days lie
// between them (ADR 0019): a break draws no gap. The full variant adds the numbers and a
// tappable callout for each day; the compact one is the line alone.
export function ProgressGraph({ progress, label, variant = 'full' }: ProgressGraphProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const full = variant === 'full';
  const height = HEIGHT[variant];

  const days = progress.series
    .flatMap((one) => one.points)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const ids = [...new Set(days.map((point) => point.clientId))];
  const hasNext = progress.next !== null;
  const slots = ids.length + (hasNext ? 1 : 0);
  const xAt = (slot: number) =>
    slots === 1 ? WIDTH / 2 : PAD + (slot * (WIDTH - 2 * PAD)) / (slots - 1);

  const numbers = [
    ...days.map((point) => point.value),
    ...(progress.next === null ? [] : [progress.next]),
    ...(progress.target === null ? [] : [progress.target]),
  ];
  const low = Math.min(...numbers);
  const high = Math.max(...numbers);
  const top = PAD;
  const bottom = height - PAD;
  const yAt = (value: number) =>
    high === low ? (top + bottom) / 2 : bottom - ((value - low) / (high - low)) * (bottom - top);

  const callout = progress.series.flatMap(({ side, points }) => {
    const point = points.find((one) => one.clientId === picked);
    return point ? [{ side, point }] : [];
  });

  return (
    <Stack direction="column" gap="3">
      {full &&
        progress.series.map(({ side, points }) => (
          <Stack key={side} direction="column" gap="1">
            {progress.series.length > 1 && (
              <Text textStyle="label" variant="muted">
                {sideName(side)}
              </Text>
            )}
            <Stack gap="6" align="flex-end" wrap="wrap">
              <Stat
                caption="Started"
                text={valueText((points[0] as ProgressPoint).value, progress.unit)}
              />
              <Stat
                caption="Now"
                big
                text={valueText((points[points.length - 1] as ProgressPoint).value, progress.unit)}
              />
              {progress.next !== null && (
                <Stat caption="Next" text={valueText(progress.next, progress.unit)} />
              )}
            </Stack>
          </Stack>
        ))}
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        width="100%"
        role="img"
        aria-label={describeProgress(progress, label)}
        style={{ display: 'block', overflow: 'visible' }}
      >
        {progress.target !== null && (
          <line
            data-testid="target-line"
            x1={PAD}
            x2={WIDTH - PAD}
            y1={yAt(progress.target)}
            y2={yAt(progress.target)}
            stroke={MOSS}
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
        )}
        {progress.series.map(({ side, points }) => {
          const color = lineColor(side);
          const coords = points.map((point) => ({
            point,
            x: xAt(ids.indexOf(point.clientId)),
            y: yAt(point.value),
          }));
          const last = coords[coords.length - 1];
          return (
            <g key={side}>
              <polyline
                points={coords.map(({ x, y }) => `${x},${y}`).join(' ')}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {hasNext && last && progress.next !== null && (
                <>
                  <line
                    x1={last.x}
                    y1={last.y}
                    x2={xAt(slots - 1)}
                    y2={yAt(progress.next)}
                    stroke={color}
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <circle
                    data-testid="next-point"
                    cx={xAt(slots - 1)}
                    cy={yAt(progress.next)}
                    r="4"
                    fill={SURFACE}
                    stroke={color}
                    strokeWidth="2"
                  />
                </>
              )}
              {coords.map(({ point, x, y }) => (
                <g key={point.clientId}>
                  <circle
                    cx={x}
                    cy={y}
                    r={full || point === last?.point ? 3.5 : 2}
                    fill={color}
                    stroke={picked === point.clientId ? SURFACE : 'none'}
                    strokeWidth="1.5"
                  />
                  {full && (
                    <circle
                      cx={x}
                      cy={y}
                      r="11"
                      fill="transparent"
                      role="button"
                      tabIndex={0}
                      aria-label={`${dateText(point.startedAt)}: ${dayText(point, progress)}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setPicked(picked === point.clientId ? null : point.clientId)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setPicked(point.clientId);
                        }
                      }}
                    />
                  )}
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      {full && days[0] && (
        <>
          <Stack justify="space-between" gap="3">
            <Text as="span" variant="muted" textStyle="label">
              {shortDate(days[0].startedAt)}
            </Text>
            {days.length > 1 && (
              <Text as="span" variant="muted" textStyle="label">
                {shortDate((days[days.length - 1] as ProgressPoint).startedAt)}
              </Text>
            )}
          </Stack>
          {progress.target !== null && (
            <Text variant="muted" textStyle="label">
              Dashed line: target {valueText(progress.target, progress.unit)}
            </Text>
          )}
          {callout.length > 0 && (
            <Stack direction="column" gap="0.5" role="status">
              <Text textStyle="label">{dateText(callout[0]?.point.startedAt as string)}</Text>
              {callout.map(({ side, point }) => (
                <Text key={side}>
                  {[sideName(side), dayText(point, progress)].filter(Boolean).join(' ')}
                </Text>
              ))}
            </Stack>
          )}
        </>
      )}
    </Stack>
  );
}

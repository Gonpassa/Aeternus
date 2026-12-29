import type { WorkoutHistoryLine } from '@nee3/shared-types';
import { Grid } from '../../../../../atoms/Grid/Grid.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { repsText, weightGroups, weightText } from '../../../utils/historyText.ts';

const ROW_COLUMNS = 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.6fr)';

// From 1024 px each exercise is one list item of three lined-up columns: name, weight, reps. A
// line done at two weights keeps one item and takes a row per weight, the name on the first, so
// the hairline sits between exercises and not between a lift's weights.
export function DesktopLines({ lines }: { lines: WorkoutHistoryLine[] }) {
  return (
    <Stack as="ul" direction="column" gap="0" m="0" p="0" listStyleType="none">
      {lines.map((line) => (
        <Grid
          as="li"
          key={`${line.exerciseId}-${line.name}`}
          templateColumns={ROW_COLUMNS}
          columnGap="4"
          rowGap="1"
          alignItems="baseline"
          py="2"
          borderTopWidth="1px"
          borderColor="line"
          _first={{ borderTopWidth: '0', pt: '0' }}
        >
          {weightGroups(line.sets).flatMap((group, index) => [
            <Text as="span" key={`${group.weight}-name`} fontWeight="semibold">
              {index === 0 ? line.name : ''}
            </Text>,
            <Text as="span" key={`${group.weight}-weight`}>
              {weightText(group.weight, line.weightIsEach, line.kind) ?? ''}
            </Text>,
            <Text as="span" key={`${group.weight}-reps`} variant="muted">
              {repsText(group.sets, line.kind === 'hold' ? ' s' : '')}
            </Text>,
          ])}
        </Grid>
      ))}
    </Stack>
  );
}

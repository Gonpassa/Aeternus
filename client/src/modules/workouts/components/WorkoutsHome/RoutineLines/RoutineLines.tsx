import type { Exercise, Routine } from '@nee3/shared-types';
import { Grid } from '../../../../../atoms/Grid/Grid.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { weightText } from '../../../utils/historyText.ts';
import { planChip } from '../../../utils/planChip.ts';

// The same columns as the Past workouts rows, so the two pages line up.
const ROW_COLUMNS = 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.6fr)';

export interface RoutineLinesProps {
  routine: Routine;
  exercises: Exercise[];
  // From 1280px the columns fit; between 1024 and 1279px weight and sets share a second line.
  columns: boolean;
}

// The exercises of the first routine, in turn order, one row each. A hold has no weight, so its
// weight is left empty.
export function RoutineLines({ routine, exercises, columns }: RoutineLinesProps) {
  return (
    <Stack as="ul" direction="column" gap="0" m="0" p="0" listStyleType="none">
      {routine.slots.map((slot) => {
        const exercise = exercises.find((one) => one.id === slot.exerciseId);
        if (!exercise) return null;
        const weight = weightText(exercise.weight, exercise.weightIsEach, exercise.kind);
        const sets = planChip(exercise, false);
        return (
          <Grid
            as="li"
            key={slot.id}
            templateColumns={columns ? ROW_COLUMNS : 'minmax(0, 1fr)'}
            columnGap="4"
            rowGap="0"
            alignItems="baseline"
            py="2"
            borderTopWidth="1px"
            borderColor="line"
            _first={{ borderTopWidth: '0', pt: '0' }}
          >
            <Text as="span" fontWeight="semibold">
              {exercise.name}
            </Text>
            {columns ? (
              <>
                <Text as="span">{weight ?? ''}</Text>
                <Text as="span" variant="muted">
                  {sets}
                </Text>
              </>
            ) : (
              <Text as="span" variant="muted">
                {[weight, sets].filter(Boolean).join(' · ')}
              </Text>
            )}
          </Grid>
        );
      })}
    </Stack>
  );
}

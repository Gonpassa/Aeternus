import { useState } from 'react';
import { AxiosError } from 'axios';
import { Link, useNavigate } from '@tanstack/react-router';
import { CircleCheck, Pencil, Undo2 } from 'lucide-react';
import type { CloseGoalRequest } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCloseGoal, useCreateCheckIn, useGoal, useUpdateGoal } from '../../api/goalHooks.ts';
import { fieldProgress, milestoneProgress, progressName } from '../../utils/goalProgress.ts';
import { goalTimeLabel } from '../../utils/goalTime.ts';
import { formatDate } from '../../utils/goalDates.ts';
import { CheckInForm } from '../CheckInForm/CheckInForm.tsx';
import { CheckInHistory } from '../CheckInHistory/CheckInHistory.tsx';
import { CloseGoalForm } from '../CloseGoalForm/CloseGoalForm.tsx';
import { GoalForm } from '../GoalForm/GoalForm.tsx';
import { HomeControl } from '../HomeControl/HomeControl.tsx';
import { GoalProgressBar } from '../GoalProgressBar/GoalProgressBar.tsx';
import { TrackerSection } from '../TrackerSection/TrackerSection.tsx';
import { AttachmentSection } from '../AttachmentSection/AttachmentSection.tsx';
import { MilestoneList } from '../MilestoneList/MilestoneList.tsx';
import { toIsoDate } from '../../../../utils/dateUtils.ts';

type Panel = 'edit' | 'check-in' | CloseGoalRequest['status'] | null;

// One goal in full: why it matters, what the user can do with it, where it stands, its
// milestones, its plan and its history. An ended goal keeps all of it and offers no action,
// so it stays readable as a decision made (ADR 0019).
export function GoalView({ goalId }: { goalId: number }) {
  const goal = useGoal(goalId);
  const [panel, setPanel] = useState<Panel>(null);
  const update = useUpdateGoal(goalId);
  const close = useCloseGoal(goalId);
  const checkIn = useCreateCheckIn(goalId);
  const navigate = useNavigate();

  if (goal.isPending) return <LoadingGate minH="30vh" />;
  if (goal.isError || !goal.data) {
    return (
      <Stack direction="column" gap="3" align="flex-start">
        <Text variant="muted">
          {goal.error instanceof AxiosError && goal.error.response?.status === 404
            ? 'That goal is not here.'
            : 'That goal could not be loaded.'}
        </Text>
        <Button asChild variant="outline">
          <Link to="/goals">Back to Goals</Link>
        </Button>
      </Stack>
    );
  }

  const g = goal.data;
  const today = toIsoDate(new Date());
  const time = goalTimeLabel(g, today);
  const fieldReading = g.progress ? fieldProgress(g.progress) : null;
  const milestoneReading = milestoneProgress(g.milestones);
  const active = g.status === 'active';

  if (panel === 'edit') {
    return (
      <GoalForm
        goal={g}
        thisYear={Number(today.slice(0, 4))}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await update.mutateAsync(input);
          setPanel(null);
        }}
        onDiscard={() => setPanel(null)}
      />
    );
  }

  return (
    <Stack direction="column" gap="6">
      <Stack direction="column" gap="2">
        <Stack align="center" gap="2" wrap="wrap">
          <Chip tone="inkBlue">{g.year ?? 'Someday'}</Chip>
          {g.status === 'achieved' && <Chip tone="moss">Achieved</Chip>}
          {g.status === 'let_go' && <Chip>Let go</Chip>}
          {time && (
            <Text textStyle="label" color="inkBlue">
              {time}
            </Text>
          )}
        </Stack>
        <Heading as="h1" variant="page">
          {g.title}
        </Heading>
        {g.targetDate && (
          <Text variant="muted">
            {g.targetName ? `${g.targetName}: ` : 'Target date: '}
            {formatDate(g.targetDate)}
          </Text>
        )}
        {g.why && <Text whiteSpace="pre-wrap">{g.why}</Text>}
      </Stack>

      {!active && g.statusNote && (
        <Card>
          <Stack direction="column" gap="1">
            <Heading as="h2" variant="card">
              {g.status === 'achieved' ? 'Achieved' : 'Let go'}
              {g.statusAt ? ` on ${formatDate(toIsoDate(new Date(g.statusAt)))}` : ''}
            </Heading>
            <Text whiteSpace="pre-wrap">{g.statusNote}</Text>
          </Stack>
        </Card>
      )}

      {active && panel === null && (
        <Stack gap="3" wrap="wrap" aria-label="Actions" role="group">
          <Button onClick={() => setPanel('check-in')}>
            <CircleCheck size={16} aria-hidden="true" /> Check in
          </Button>
          <Button variant="outline" onClick={() => setPanel('edit')}>
            <Pencil size={16} aria-hidden="true" /> Edit
          </Button>
          <Button variant="outline" onClick={() => setPanel('achieved')}>
            Mark achieved
          </Button>
          <Button variant="ghost" onClick={() => setPanel('let_go')}>
            <Undo2 size={16} aria-hidden="true" /> Let go
          </Button>
        </Stack>
      )}

      {active && panel === null && <HomeControl goalId={goalId} />}

      {panel === 'check-in' && (
        <CheckInForm
          goal={g}
          localDate={today}
          onCancel={() => setPanel(null)}
          onSubmit={async (input) => {
            await checkIn.mutateAsync(input);
            setPanel(null);
          }}
        />
      )}
      {(panel === 'achieved' || panel === 'let_go') && (
        <CloseGoalForm
          status={panel}
          onCancel={() => setPanel(null)}
          onSubmit={async (note) => {
            await close.mutateAsync({ status: panel, note });
            setPanel(null);
          }}
        />
      )}

      {(fieldReading || milestoneReading) && (
        <Stack as="section" direction="column" gap="3" aria-label="Progress">
          <Heading as="h2" variant="section">
            Progress
          </Heading>
          {fieldReading && g.progress && (
            <GoalProgressBar reading={fieldReading} name={progressName(g.progress)} showName />
          )}
          {milestoneReading && (
            <GoalProgressBar reading={milestoneReading} name="Milestones" showName />
          )}
        </Stack>
      )}

      {g.trackers.length > 0 && (
        <Stack as="section" direction="column" gap="5" aria-label="Trackers">
          <Heading as="h2" variant="section">
            Trackers
          </Heading>
          {g.trackers.map((tracker) => (
            <TrackerSection key={tracker.id} goal={g} tracker={tracker} localDate={today} />
          ))}
        </Stack>
      )}

      {(active || g.milestones.length > 0) && (
        <Stack as="section" direction="column" gap="3" aria-label="Milestones">
          <Heading as="h2" variant="section">
            Milestones
          </Heading>
          <MilestoneList goal={g} />
        </Stack>
      )}

      {(active || g.attachments.length > 0) && (
        <Stack as="section" direction="column" gap="3" aria-label="Files and links">
          <Heading as="h2" variant="section">
            Files and links
          </Heading>
          <AttachmentSection goal={g} />
        </Stack>
      )}

      {g.quote && (
        <Stack as="section" direction="column" gap="2" aria-label="Quote">
          <Text
            as="blockquote"
            fontStyle="italic"
            whiteSpace="pre-wrap"
            borderLeftWidth="2px"
            borderColor="line"
            pl="4"
          >
            {g.quote}
          </Text>
        </Stack>
      )}

      <Stack as="section" direction="column" gap="3" aria-label="Check-ins">
        <Heading as="h2" variant="section">
          Check-ins
        </Heading>
        <CheckInHistory checkIns={g.checkIns} />
      </Stack>

      <Button variant="ghost" alignSelf="flex-start" onClick={() => navigate({ to: '/goals' })}>
        All goals
      </Button>
    </Stack>
  );
}

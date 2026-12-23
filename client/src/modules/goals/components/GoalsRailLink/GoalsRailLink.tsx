import { Target } from 'lucide-react';
import { RailLink } from '../../../../shell/navigation/RailLink.tsx';
import { toIsoDate } from '../../../../utils/dateUtils.ts';
import { useGoalSummary } from '../../api/goalHooks.ts';

// The rail's Goals link, carrying "N to check in" for the goals not yet checked in on since
// Sunday. The server holds the Sunday rule, so the count resets each week and can never exceed
// the number of active goals; at zero there is no pill, because nothing here is a backlog
// (ADR 0019).
export function GoalsRailLink({ onClick }: { onClick?: () => void }) {
  const summary = useGoalSummary(toIsoDate(new Date()));
  const open = summary.data?.openCheckInCount ?? 0;

  return (
    <RailLink
      to="/goals"
      icon={Target}
      onClick={onClick}
      badge={open > 0 ? `${open} to check in` : undefined}
    >
      Goals
    </RailLink>
  );
}

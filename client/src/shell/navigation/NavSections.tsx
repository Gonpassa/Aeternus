import { BookMarked, BookOpen, Component, Dumbbell, Moon, Tags } from 'lucide-react';
import { useAuth } from '../AuthProvider.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { RailLink } from './RailLink.tsx';
import { GoalsRailLink } from '../../modules/goals/components/GoalsRailLink/GoalsRailLink.tsx';
import { ReviewRailLink } from '../../modules/notes/components/ReviewRailLink/ReviewRailLink.tsx';

export function NavSections({ onLinkClick }: { onLinkClick?: () => void }) {
  const { user } = useAuth();

  return (
    <>
      {user && (
        <Stack direction="column" gap="1">
          {/* Goals carries the Sunday check-in count, so it asks the module for the link. */}
          <GoalsRailLink onClick={onLinkClick} />
          <RailLink to="/journal" icon={BookOpen} onClick={onLinkClick}>
            Journal
          </RailLink>
          <RailLink to="/dreams" icon={Moon} onClick={onLinkClick}>
            Dream Journal
          </RailLink>
          <RailLink to="/workouts" icon={Dumbbell} onClick={onLinkClick}>
            Workouts
          </RailLink>
          {/* Notes is a heading rather than a link: the module has no landing page of its
              own, and its pages - Topics, Read and Review - are destinations in their own
              right. Topics is an entry like the other two rather than a link beside the
              heading, where it read as a different kind of thing from the pages below it
              (#104). */}
          <Text textStyle="label" color="muted" px="3" pt="4" pb="1">
            Notes
          </Text>
          <RailLink to="/notes/topics" icon={Tags} onClick={onLinkClick}>
            Topics
          </RailLink>
          <RailLink to="/notes/read" icon={BookMarked} onClick={onLinkClick}>
            Read
          </RailLink>
          {/* Review carries the badge, so it asks the module for the link rather than the
              other way round. */}
          <ReviewRailLink onClick={onLinkClick} />
        </Stack>
      )}

      {import.meta.env.DEV && (
        <Stack direction="column" gap="1">
          <RailLink to="/dev/components" icon={Component} onClick={onLinkClick}>
            UI components
          </RailLink>
        </Stack>
      )}
    </>
  );
}

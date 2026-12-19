import type { LucideIcon } from 'lucide-react';
import { Link, useMatchRoute } from '@tanstack/react-router';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';

export function RailLink({
  to,
  children,
  icon: Icon,
  badge,
  onClick,
}: {
  to: string;
  children: string;
  icon: LucideIcon;
  // A count the destination carries, drawn as a pill after the label: Notes > Review reads
  // "Review" with a "3 due" pill, and the link's accessible name says "Review · 3 due".
  badge?: string;
  onClick?: () => void;
}) {
  const matchRoute = useMatchRoute();
  const isActive = Boolean(matchRoute({ to, fuzzy: true }));

  return (
    <Stack
      asChild
      alignItems="center"
      gap="3"
      textStyle="button"
      color={isActive ? 'inkBlue' : 'muted'}
      bg={isActive ? 'inkBlue/10' : 'transparent'}
      px="3"
      py="2.5"
      borderRadius="controls"
      _hover={{ color: 'inkBlue', bg: isActive ? 'inkBlue/10' : 'subtle' }}
    >
      {/* The badge is a span of its own, and because an accessible name joins spans without
          the space the margin draws, the whole label is named here rather than computed
          from them. */}
      <Link
        to={to}
        onClick={onClick}
        aria-label={badge === undefined ? undefined : `${children} · ${badge}`}
      >
        <Icon size={18} aria-hidden="true" />
        {children}
        {badge !== undefined && (
          <Text
            as="span"
            textStyle="label"
            ml="auto"
            px="2"
            py="0.5"
            borderRadius="pills"
            bg={isActive ? 'inkBlue' : 'subtle'}
            color={isActive ? 'surface' : 'inkBlue'}
          >
            {badge}
          </Text>
        )}
      </Link>
    </Stack>
  );
}

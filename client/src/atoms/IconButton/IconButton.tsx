/* eslint-disable prefer-arrow-callback, @typescript-eslint/no-shadow, react/jsx-props-no-spreading --
   `forwardRef` is named `function IconButton` for React DevTools/component
   stack display, which arrow functions can't provide and which necessarily
   shadows the outer `IconButton` binding; remaining props are forwarded via
   `{...props}` to the underlying Chakra primitive, which is the point of a
   thin wrapper like this one. */
import { forwardRef, type CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  IconButton as ChakraIconButton,
  type ButtonProps as ChakraButtonProps,
} from '@chakra-ui/react';
import type { ButtonVariant } from '../Button/Button.tsx';
import { useRipple } from '../../hooks/useRipple.ts';
import styles from './IconButton.module.css';

export type IconButtonSize = 'default' | 'xs' | 'sm' | 'lg';

const SQUARE_DIMENSION: Record<IconButtonSize, string> = {
  xs: '7',
  sm: '9',
  default: '10',
  lg: '12',
};

const ICON_PIXEL_SIZE: Record<IconButtonSize, number> = {
  xs: 12,
  sm: 16,
  default: 18,
  lg: 20,
};

export interface IconButtonProps extends Omit<ChakraButtonProps, 'variant' | 'size'> {
  icon: LucideIcon;
  'aria-label': string;
  variant?: ButtonVariant;
  size?: IconButtonSize;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, variant = 'default', size = 'default', onClick, className, ...props },
  ref,
) {
  const dimension = SQUARE_DIMENSION[size];
  const { ripple, handleClick, clearRipple } = useRipple<HTMLButtonElement>(onClick);

  return (
    <ChakraIconButton
      ref={ref}
      variant={variant as ChakraButtonProps['variant']}
      h={dimension}
      w={dimension}
      px="0"
      className={[styles.button, className].filter(Boolean).join(' ')}
      onClick={handleClick}
      {...props}
    >
      <Icon size={ICON_PIXEL_SIZE[size]} />
      {ripple && (
        <span
          key={ripple.key}
          className={styles.ripple}
          style={{ left: ripple.x, top: ripple.y } as CSSProperties}
          onAnimationEnd={clearRipple}
          aria-hidden="true"
        />
      )}
    </ChakraIconButton>
  );
});

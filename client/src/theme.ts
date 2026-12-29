import { createSystem, defaultConfig, defineConfig, defineRecipe } from '@chakra-ui/react';

const buttonRecipe = defineRecipe({
  base: {
    display: 'inline-flex',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2',
    borderRadius: 'controls',
    textStyle: 'button',
    whiteSpace: 'nowrap',
    transitionProperty: 'background-color, border-color, color',
    transitionDuration: '150ms',
    transitionTimingFunction: 'ease-out',
    outline: 'none',
    cursor: 'pointer',
    _disabled: { pointerEvents: 'none', opacity: 0.5 },
  },
  variants: {
    variant: {
      default: { bg: 'primary', color: 'primaryForeground', _hover: { bg: 'primary/90' } },
      destructive: {
        bg: 'destructive',
        color: 'primaryForeground',
        _hover: { bg: 'destructive/90' },
      },
      outline: {
        borderWidth: '1px',
        borderColor: 'line',
        bg: 'surface',
        color: 'ink',
        _hover: { bg: 'subtle' },
      },
      ghost: { color: 'muted', _hover: { bg: 'subtle', color: 'ink' } },
      link: {
        color: 'accent',
        textUnderlineOffset: '4px',
        _hover: { textDecoration: 'underline' },
      },
    },
    size: {
      default: { h: '10', px: '4', py: '2', textStyle: 'button' },
      xs: { h: '7', gap: '1', px: '2.5', textStyle: 'button' },
      sm: { h: '9', gap: '1.5', px: '3', textStyle: 'button' },
      lg: { h: '12', px: '6', textStyle: 'button' },
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export const textRecipe = defineRecipe({
  base: {},
  variants: {
    variant: {
      default: {},
      eyebrow: {
        textStyle: 'label',
      },
      muted: {
        color: 'muted',
      },
      error: {
        color: 'rust',
      },
      formError: {
        color: 'red.600',
      },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export const headingRecipe = defineRecipe({
  base: {},
  variants: {
    variant: {
      default: {},
      page: {
        textStyle: 'pageTitle',
        color: 'ink',
      },
      section: {
        textStyle: 'sectionHeading',
        color: 'ink',
      },
      card: {
        textStyle: 'cardTitle',
        color: 'ink',
      },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export const inputRecipe = defineRecipe({
  base: {
    bg: 'surface',
    borderWidth: '1px',
    borderColor: 'line',
    borderRadius: 'controls',
    fontFamily: 'ui',
    color: 'ink',
    _placeholder: { color: 'muted' },
    _focusVisible: { borderColor: 'inkBlue', boxShadow: 'focusRing', outline: 'none' },
    _invalid: { borderColor: 'rust' },
  },
  variants: {
    variant: {
      default: {},
      title: {
        borderWidth: '0',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderColor: 'line',
        borderRadius: '0',
        bg: 'transparent',
        px: '0',
        pb: '2',
        fontFamily: 'heading',
        fontWeight: 'medium',
        fontSize: '2xl',
        color: 'ink',
        _focusVisible: { borderColor: 'inkBlue', boxShadow: 'none' },
      },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const config = defineConfig({
  theme: {
    tokens: {
      colors: {
        warmWhite: { value: '#FAF7F2' },
        white: { value: '#FFFFFF' },
        sand: { value: '#F3EEE6' },
        sandLine: { value: '#E6DFD2' },
        charcoal: { value: '#1C1A17' },
        inkMuted: { value: '#645E55' },
        inkBlue: { value: '#2C3E52' },
        moss: { value: '#55684A' },
        rust: { value: '#A8532F' },
        moodAnxious: { value: '#5C4A72' },
        moodAngry: { value: '#7A2E1E' },
        moodCalm: { value: '#C9743A' },
        moodSteady: { value: '#B8860B' },
        // The body figure: main work, helping work, an unworked muscle and the skin around
        // them, each with the line that draws it. Rust stays for errors.
        muscle: {
          main: { value: '#C4473A' },
          mainLine: { value: '#A63A2F' },
          helps: { value: '#EDB9AF' },
          helpsLine: { value: '#D79A8F' },
          rest: { value: '#E6DFD2' },
          restLine: { value: '#CEC4B4' },
          skin: { value: '#F4F0EA' },
          skinLine: { value: '#D8CFC1' },
        },
      },
      fonts: {
        heading: { value: "'Fraunces', ui-serif, serif" },
        body: { value: "'Newsreader', ui-serif, serif" },
        ui: { value: "'Inter', ui-sans-serif, system-ui, sans-serif" },
        mono: { value: "'IBM Plex Mono', ui-monospace, monospace" },
      },
      radii: {
        controls: { value: '10px' },
        cards: { value: '16px' },
        pills: { value: '9999px' },
        // Chakra's own scale points at the three roles, so a primitive that asks for `md`
        // or `lg` (a select menu, a drawer) follows the system instead of its default.
        sm: { value: '6px' },
        md: { value: '{radii.controls}' },
        lg: { value: '{radii.cards}' },
        xl: { value: '{radii.cards}' },
      },
      shadows: {
        card: { value: '0 1px 2px rgba(60, 45, 25, 0.06), 0 4px 16px rgba(60, 45, 25, 0.06)' },
        floating: {
          value: '0 2px 6px rgba(40, 30, 15, 0.08), 0 12px 32px rgba(40, 30, 15, 0.16)',
        },
        focusRing: { value: '0 0 0 3px rgba(44, 62, 82, 0.18)' },
      },
    },
    textStyles: {
      pageTitle: {
        value: {
          fontFamily: 'heading',
          fontSize: '2.25rem',
          fontWeight: '600',
          lineHeight: '1.15',
        },
      },
      sectionHeading: {
        value: { fontFamily: 'heading', fontSize: '1.5rem', fontWeight: '600', lineHeight: '1.25' },
      },
      cardTitle: {
        value: {
          fontFamily: 'heading',
          fontSize: '1.125rem',
          fontWeight: '500',
          lineHeight: '1.3',
        },
      },
      body: {
        value: { fontFamily: 'body', fontSize: '1.0625rem', fontWeight: '400', lineHeight: '1.6' },
      },
      button: {
        value: {
          fontFamily: 'ui',
          fontSize: '0.875rem',
          fontWeight: '500',
          lineHeight: '1',
          letterSpacing: '0',
        },
      },
      label: {
        value: {
          fontFamily: 'ui',
          fontSize: '0.8125rem',
          fontWeight: '500',
          lineHeight: '1.2',
          letterSpacing: '0',
        },
      },
    },
    semanticTokens: {
      // Chakra's own md and lg are semantic tokens, which a base token of the same name loses
      // to; the two floating roles are pinned here so every primitive that asks for either
      // draws the one floating shadow.
      shadows: {
        md: { value: '{shadows.floating}' },
        lg: { value: '{shadows.floating}' },
      },
      colors: {
        canvas: { value: '{colors.warmWhite}' },
        surface: { value: '{colors.white}' },
        subtle: { value: '{colors.sand}' },
        line: { value: '{colors.sandLine}' },
        ink: { value: '{colors.charcoal}' },
        muted: { value: '{colors.inkMuted}' },
        primary: { value: '{colors.inkBlue}' },
        primaryForeground: { value: '{colors.white}' },
        secondary: { value: 'transparent' },
        secondaryForeground: { value: '{colors.inkBlue}' },
        destructive: { value: '{colors.rust}' },
        accent: { value: '{colors.moss}' },
        accentForeground: { value: '{colors.white}' },
        ring: { value: '{colors.inkBlue}' },
        background: { value: '{colors.warmWhite}' },
        border: { value: '{colors.sandLine}' },
      },
    },
    recipes: {
      button: buttonRecipe,
    },
  },
  globalCss: {
    body: {
      bg: 'canvas',
      color: 'ink',
    },
    '.entry-content p': {
      marginBottom: '1em',
    },
    '.entry-content h1, .entry-content h2, .entry-content h3': {
      fontFamily: 'heading',
      marginTop: '1.5em',
      marginBottom: '0.5em',
    },
    '.entry-content em': {
      fontStyle: 'italic',
    },
    '.entry-content ul, .entry-content ol': {
      marginBottom: '1em',
      paddingLeft: '1.5em',
    },
    '.entry-content ul': {
      listStyleType: 'disc',
    },
    '.entry-content ol': {
      listStyleType: 'decimal',
    },
  },
});

export const system = createSystem(defaultConfig, config);

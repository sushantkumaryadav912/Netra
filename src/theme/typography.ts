export const typography = {
  display: {
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1,
  },
  heading1: {
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  heading2: {
    fontFamily: 'SpaceGrotesk-SemiBold',
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  title: {
    fontFamily: 'SpaceGrotesk-SemiBold',
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: 0,
  },
  body: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMedium: {
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  caption: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  label: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  button: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.3,
  },
} as const;

export type TypographyToken = keyof typeof typography;

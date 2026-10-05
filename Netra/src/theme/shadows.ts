import { Platform } from 'react-native';

type ShadowStyle = Record<'sm' | 'md' | 'lg' | 'xl', Record<string, unknown>>;

const iosShadows: ShadowStyle = {
  sm: { shadowColor: '#1B4965', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3 },
  md: { shadowColor: '#1B4965', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
  lg: { shadowColor: '#1B4965', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 16 },
  xl: { shadowColor: '#1B4965', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 24 },
};

const androidElevation: ShadowStyle = {
  sm: { elevation: 2 },
  md: { elevation: 4 },
  lg: { elevation: 8 },
  xl: { elevation: 16 },
};

export const shadows: ShadowStyle = Platform.select({
  ios: iosShadows,
  android: androidElevation,
  default: iosShadows,
}) as ShadowStyle;

export type ShadowToken = keyof typeof shadows;

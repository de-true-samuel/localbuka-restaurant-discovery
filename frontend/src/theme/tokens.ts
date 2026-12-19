export const colors = {
  // Primary warm terracotta / jollof accent (contrast >= 4.5:1 on white)
  primary: '#C2410C',
  primaryPressed: '#9A3412',
  primarySoft: '#FFF7ED',

  // Neutrals
  background: '#F8F6F3',
  surface: '#FFFFFF',
  border: '#E5E0D8',
  text: '#1C1917',
  textMuted: '#57534E', // ~7.1:1 on white
  textSubtle: '#68625B', // >= 5.5:1 on white

  // Status
  success: '#166534',
  successSoft: '#DCFCE7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  warning: '#92400E',
  warningSoft: '#FEF3C7',
  star: '#B45309', // 5.02:1 on white, 4.66:1 on background
  starInactive: '#78716C', // 4.80:1 on white for unfilled star icons
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  heading: { fontSize: 17, fontWeight: '700' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  badge: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16 },
} as const;

export const layout = {
  minTapTarget: 44,
  webMaxWidth: 480,
} as const;

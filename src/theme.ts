export const PALETTE = {
  emerald50: '#F0FDF4',
  emerald100: '#DCFCE7',
  emerald200: '#BBF7D0',
  emerald500: '#00A651',
  emerald600: '#008A43',
  emerald700: '#006B2E',
  emerald900: '#0C1510',
  vivid500: '#00C85A',
  vivid600: '#00A84A',
  orange400: '#FF8C5A',
  orange500: '#FF6B35',
  red500: '#DC2626',
  red100: '#FEE2E2',
  amber600: '#D97706',
  amber100: '#FEF3C7',
  blue500: '#3B82F6',
  white: '#FFFFFF',
  ink50: '#F8FAF8',
  ink100: '#E2EDE6',
  ink200: '#C5D9CC',
  ink400: '#8BA898',
  ink500: '#4A6358',
  ink900: '#0D1B12',
  dark50: '#0C1510',
  dark100: '#111D16',
  dark200: '#162219',
  dark300: '#1E2E24',
  dark400: '#243B2C',
  dark500: '#2D4A37',
};

export const lightTheme = {
  colors: {
    primary: PALETTE.emerald500,
    primaryDark: PALETTE.emerald700,
    primaryLight: PALETTE.emerald100,
    primaryMuted: '#E6F7EE',
    accent: PALETTE.orange500,
    accentLight: '#FFF0EA',

    background: PALETTE.ink50,
    backgroundAlt: '#EFF5F1',
    surface: PALETTE.white,
    surfaceElevated: PALETTE.white,

    text: PALETTE.ink900,
    textSecondary: PALETTE.ink500,
    textTertiary: PALETTE.ink400,

    border: PALETTE.ink100,
    borderStrong: PALETTE.ink200,

    error: PALETTE.red500,
    errorLight: PALETTE.red100,
    success: PALETTE.emerald500,
    warning: PALETTE.amber600,
    warningLight: PALETTE.amber100,

    white: PALETTE.white,
    card: PALETTE.white,

    // Legacy aliases used by existing delivery screens
    secondary: PALETTE.orange500,
    infoLight: '#EFF6FF',
    successLight: '#F0FDF4',
    status: {
      online: '#16A34A',
      offline: '#94A3B8',
      busy: '#DC2626',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
    pill: 999,
  },
  shadows: {
    none: {},
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 5,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
      elevation: 10,
    },
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    modal: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 8,
    },
    floating: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
      elevation: 16,
    },
    sheet: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
      elevation: 24,
    },
  },
  typography: {
    display: {
      fontSize: 32,
      fontWeight: '800' as const,
      lineHeight: 40,
      letterSpacing: -0.8,
    },
    h1: {
      fontSize: 26,
      fontWeight: '800' as const,
      lineHeight: 34,
      letterSpacing: -0.5,
    },
    h2: {
      fontSize: 20,
      fontWeight: '700' as const,
      lineHeight: 28,
      letterSpacing: -0.3,
    },
    h3: {
      fontSize: 17,
      fontWeight: '600' as const,
      lineHeight: 24,
      letterSpacing: -0.2,
    },
    body: {
      fontSize: 15,
      fontWeight: '400' as const,
      lineHeight: 22,
    },
    bodyMd: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 20,
    },
    small: {
      fontSize: 13,
      fontWeight: '400' as const,
      lineHeight: 18,
    },
    caption: {
      fontSize: 11,
      fontWeight: '500' as const,
      lineHeight: 15,
    },
    label: {
      fontSize: 10,
      fontWeight: '700' as const,
      lineHeight: 14,
      letterSpacing: 1.2,
    },
    button: {
      fontSize: 15,
      fontWeight: '700' as const,
      letterSpacing: 0.2,
    },
  },
  fonts: {
    regular: 'Inter_400Regular',
    heading: 'PlusJakartaSans_700Bold',
  },
};

export const darkTheme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    primary: PALETTE.vivid500,
    primaryDark: PALETTE.vivid600,
    primaryLight: '#0D2E1A',
    primaryMuted: '#0A2016',
    accent: PALETTE.orange400,
    accentLight: '#2A1A10',

    background: PALETTE.dark50,
    backgroundAlt: PALETTE.dark100,
    surface: PALETTE.dark200,
    surfaceElevated: PALETTE.dark300,

    text: '#E8F2EC',
    textSecondary: '#8BA898',
    textTertiary: '#5A7A68',

    border: PALETTE.dark400,
    borderStrong: PALETTE.dark500,

    error: '#F87171',
    errorLight: '#2D1515',
    success: PALETTE.vivid500,
    warning: '#FBBF24',
    warningLight: '#2D2010',

    card: PALETTE.dark200,
    secondary: PALETTE.orange400,
    infoLight: '#1A243A',
    successLight: '#0F2416',
    white: PALETTE.white,
  },
  shadows: {
    ...lightTheme.shadows,
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 2,
    },
    floating: {
      shadowColor: PALETTE.emerald900,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.6,
      shadowRadius: 24,
      elevation: 16,
    },
  },
};

export const theme = lightTheme;

export const applyShadow = (s: typeof lightTheme.shadows.card) => s;

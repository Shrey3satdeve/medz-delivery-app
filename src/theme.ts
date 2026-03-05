export const theme = {
    colors: {
        primary: '#0C831F', // Blinkit Green
        secondary: '#F8CB46', // Yellow (Attention/Earnings)
        background: '#F7F9FC', // Clean sublte background
        card: '#FFFFFF',
        text: '#111827', // Deep charcoal
        textSecondary: '#6B7280', // Muted slate
        border: '#E5E7EB',
        error: '#DC2626',
        success: '#16A34A',
        warning: '#D97706',
        white: '#FFFFFF',
        primaryLight: '#F0FDF4',

        // Semantic Accents
        successLight: '#F0FDF4',
        errorLight: '#FEF2F2',
        infoLight: '#EFF6FF',
        warningLight: '#FFFBEB',

        status: {
            online: '#16A34A',
            offline: '#94A3B8',
            busy: '#DC2626'
        }
    },
    spacing: {
        xs: 4,
        s: 8,
        m: 12,
        l: 16,
        xl: 24,
        xxl: 32
    },
    borderRadius: {
        s: 8,
        m: 16,
        l: 24,
        xl: 32,
        full: 9999
    },
    shadows: {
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
        }
    },
    typography: {
        header: {
            fontSize: 26,
            fontWeight: '800' as const,
            color: '#111827',
            letterSpacing: -0.5,
        },
        subHeader: {
            fontSize: 18,
            fontWeight: '700' as const,
            color: '#111827',
            letterSpacing: -0.3,
        },
        body: {
            fontSize: 15,
            color: '#374151',
            lineHeight: 22,
        },
        caption: {
            fontSize: 13,
            color: '#6B7280',
            fontWeight: '500' as const,
        }
    }
};

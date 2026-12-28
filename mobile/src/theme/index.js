import { Platform } from 'react-native';

export const colors = {
    primary: '#1677FF',
    primaryDark: '#0956C7',
    primarySoft: '#E8F1FF',
    text: '#172B4D',
    textSecondary: '#718096',
    border: '#E5EEFA',
    background: '#F5F9FF',
    surface: '#FFFFFF',
    white: '#FFFFFF',
    success: '#12B76A',
    successSoft: '#E7F8F0',
    warning: '#F79009',
    warningSoft: '#FEF3E2',
    danger: '#F04438',
    dangerSoft: '#FEECEB',
    purple: '#7A5AF8',
    purpleSoft: '#F0ECFE',
    overlay: 'rgba(23, 43, 77, 0.45)',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const shadow = Platform.select({
    ios: {
        shadowColor: '#0956C7',
        shadowOpacity: 0.08,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
    },
    default: {}, // Android: elevation solma animasyonunda gri kutu gösteriyor
});

export const font = {
    h1: { fontSize: 26, fontWeight: '800', color: colors.text },
    h2: { fontSize: 20, fontWeight: '700', color: colors.text },
    h3: { fontSize: 16, fontWeight: '700', color: colors.text },
    body: { fontSize: 15, color: colors.text },
    small: { fontSize: 13, color: colors.textSecondary },
    label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
};

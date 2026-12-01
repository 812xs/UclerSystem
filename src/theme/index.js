import colors from './colors';
import typography from './typography';

export const radius = { md: 14, lg: 20, xl: 28 };

export const shadow = {
  soft: {
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
  },
};

export { colors, typography };

// Yavaş ve yumuşak animasyon süreleri (ms)
export const motion = {
    enter: 750,
    stagger: 120,
    screen: 600,
    toast: 500,
    press: 220,
};

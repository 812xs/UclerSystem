import React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

import colors from '../../theme/colors';

// Bilgilendirme ikonu - SVG.
export default function InfoIcon({ size = 40, color = colors.primary, strokeWidth = 2 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeWidth} />
      <Line
        x1="12"
        y1="16.5"
        x2="12"
        y2="11"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Circle cx="12" cy="7.8" r="1.1" fill={color} />
    </Svg>
  );
}

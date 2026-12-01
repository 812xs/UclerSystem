import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import colors from '../../theme/colors';

/** Çizgi stilli SVG ikonların ortak tabanı. */
export default function StrokeIcon({ paths, dots = [], size = 24, color = colors.primary, strokeWidth = 2 }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            {paths.map((d) => (
                <Path
                    key={d}
                    d={d}
                    stroke={color}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            ))}
            {dots.map(([cx, cy]) => (
                <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.1} fill={color} />
            ))}
        </Svg>
    );
}

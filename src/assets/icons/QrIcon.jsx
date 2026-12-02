import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/**
 * @param {{ size?: number, color?: string }} props
 */
export default function QrIcon({ size = 20, color = '#000' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={2} />
            <Rect x="14" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={2} />
            <Rect x="3" y="14" width="7" height="7" rx="1" stroke={color} strokeWidth={2} />
            <Path d="M14 14h2v2h-2zM18 14h3v2h-3zM14 18h2v3h-2zM18 18h3v3h-3z" fill={color} />
        </Svg>
    );
}

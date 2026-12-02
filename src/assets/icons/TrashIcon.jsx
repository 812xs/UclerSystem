import React from 'react';
import Svg, { Path, Polyline } from 'react-native-svg';

/**
 * @param {{ size?: number, color?: string }} props
 */
export default function TrashIcon({ size = 20, color = '#000' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Polyline
                points="3 6 5 6 21 6"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M10 11v6M14 11v6"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}
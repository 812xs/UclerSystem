import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

import { motion } from '../theme';

/** İçeriği yavaşça belirir ve hafifçe yukarı kayar. */
export default function FadeInView({ children, delay = 0, duration = motion.enter, offset = 24, style }) {
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(progress, {
            toValue: 1,
            duration,
            delay,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [progress, delay, duration]);

    const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });

    return (
        <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
            {children}
        </Animated.View>
    );
}

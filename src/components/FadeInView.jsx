import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

import { motion } from '../theme';

/**
 * İçeriği yavaşça belirtir ve hafifçe yukarı kaydırır.
 * İçerik animasyon başlayana kadar tamamen görünmez kalır.
 */
export default function FadeInView({ children, delay = 0, duration = motion.enter, offset = 20, style }) {
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(offset)).current;

    useEffect(() => {
        const anim = Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration,
                delay,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration,
                delay,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]);
        anim.start();
        return () => anim.stop();
    }, []);

    return (
        <Animated.View
            style={[
                style,
                {
                    opacity,
                    transform: [{ translateY }],
                },
            ]}
        >
            {children}
        </Animated.View>
    );
}

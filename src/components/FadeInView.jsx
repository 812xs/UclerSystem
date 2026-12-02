import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * İçeriği fade-in + yukarıdan aşağı animasyonuyla gösterir.
 * opacity 0 iken layout alanı kaplamaz (pointerEvents none + overflow hidden değil,
 * ancak translateY aşağıdan başlayarak görünür alana girer).
 */
export default function FadeInView({ children, delay = 0, duration = 350, style }) {
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(12)).current;

    useEffect(() => {
        const anim = Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration,
                delay,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration,
                delay,
                easing: Easing.out(Easing.quad),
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

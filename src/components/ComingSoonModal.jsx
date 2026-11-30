import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import InfoIcon from '../assets/icons/InfoIcon';
import { colors, radius, shadow, typography } from '../theme';
import PrimaryButton from './PrimaryButton';

const DURATION = 220;

export default function ComingSoonModal({ visible, onClose }) {
  const { width } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: DURATION,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: DURATION,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, progress]);

  const cardScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const cardWidth = Math.min(width - 48, 380);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <Animated.View
          style={[
            styles.card,
            shadow.soft,
            { width: cardWidth, opacity: progress, transform: [{ scale: cardScale }] },
          ]}
        >
          <View style={styles.iconWrap}>
            <InfoIcon size={40} color={colors.primary} />
          </View>
          <Text style={styles.title}>YAKINDA</Text>
          <Text style={styles.description}>Bu özellik çok yakında kullanıma sunulacaktır.</Text>
          <PrimaryButton title="Tamam" onPress={onClose} style={styles.button} />
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    ...typography.heading,
    color: colors.text,
    textAlign: 'center',
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 28,
  },
  button: {
    alignSelf: 'stretch',
    minWidth: 160,
  },
});

import React, { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import WaveIcon from '../assets/icons/WaveIcon';
import ComingSoonModal from '../components/ComingSoonModal';
import PrimaryButton from '../components/PrimaryButton';
import { colors, typography } from '../theme';

export default function HomeScreen() {
  const [modalVisible, setModalVisible] = useState(false);
  const { width } = useWindowDimensions();

  const compact = width < 360;
  const titleStyle = compact ? typography.titleSmall : typography.title;
  const contentWidth = Math.min(width - 48, 420);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={[styles.content, { width: contentWidth }]}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, titleStyle]}>Tekrardan Hoş Geldin!</Text>
            <View style={styles.icon}>
              <WaveIcon size={compact ? 26 : 32} color={colors.primary} />
            </View>
          </View>
          <Text style={styles.description}>Devam etmek için giriş yapabilirsin.</Text>
          <PrimaryButton
            title="Giriş Yap"
            onPress={() => setModalVisible(true)}
            style={styles.button}
          />
        </View>
      </View>
      <ComingSoonModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  title: {
    color: colors.text,
    textAlign: 'center',
  },
  icon: {
    marginLeft: 8,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 36,
  },
  button: {
    alignSelf: 'stretch',
    minWidth: 220,
  },
});

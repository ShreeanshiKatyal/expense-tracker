import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { colors, radius } from '../theme';
import TerraceArt from './TerraceArt';
import { RoundButton, T } from './ui';

export default function AuthScreen({ title, subtitle, children }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.forestDeep }}>
      <TerraceArt seed={3} palette="teal" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.head}>
            <RoundButton icon="chevron-back" glass onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} />
            <View style={styles.logo}><Ionicons name="wallet" size={20} color={colors.forest} /></View>
          </View>
          <View style={styles.sheet}>
            <T v="h1">{title}</T>
            <T v="small" style={{ marginTop: 2, marginBottom: 20 }}>{subtitle}</T>
            <View style={{ gap: 14 }}>{children}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'space-between', paddingTop: 60 },
  head: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, paddingBottom: 60 },
  logo: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    backgroundColor: colors.bg, borderTopLeftRadius: 36, borderTopRightRadius: 36,
    padding: 26, paddingBottom: 36,
  },
});

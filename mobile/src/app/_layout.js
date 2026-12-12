import {
  Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '../auth';
import { Loading } from '../components/ui';
import { colors } from '../theme';

function PhoneFrame({ children }) {
  if (Platform.OS !== 'web') return children;
  return (
    <View style={styles.webBg}>
      <View style={styles.webPhone}>{children}</View>
    </View>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  if (!loaded) return <Loading />;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PhoneFrame>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
        </PhoneFrame>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webBg: { flex: 1, backgroundColor: colors.forestDeep, alignItems: 'center' },
  webPhone: { flex: 1, width: '100%', maxWidth: 430, backgroundColor: colors.bg, overflow: 'hidden' },
});

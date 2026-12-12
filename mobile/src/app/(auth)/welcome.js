import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import TerraceArt from '../../components/TerraceArt';
import { T } from '../../components/ui';
import { colors, fonts } from '../../theme';

export default function Welcome() {
  return (
    <View style={styles.wrap}>
      <TerraceArt seed={3} palette="teal" />
      <View style={styles.top}>
        <T v="display" color={colors.white} center>Spend Smart,{'\n'}Save More</T>
        <T v="body" color="rgba(255,255,255,0.85)" center style={{ marginTop: 10 }}>Track every rupee. Plan every week.</T>
      </View>
      <View style={styles.bottom}>
        <Pressable onPress={() => router.push('/register')} style={styles.slider}>
          <Ionicons name="chevron-up" size={22} color="rgba(255,255,255,0.8)" style={{ marginBottom: 4 }} />
          <View style={styles.go}><Text style={styles.goText}>Go</Text></View>
        </Pressable>
        <Pressable onPress={() => router.push('/login')} hitSlop={10} style={{ marginTop: 18 }}>
          <T v="body" color={colors.white}>Already have an account? <Text style={{ fontFamily: fonts.semibold, textDecorationLine: 'underline' }}>Log in</Text></T>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.forestDeep, justifyContent: 'space-between', paddingVertical: 90 },
  top: { alignItems: 'center', paddingHorizontal: 30 },
  bottom: { alignItems: 'center', paddingBottom: 10 },
  slider: {
    width: 76, paddingTop: 14, paddingBottom: 8, borderRadius: 38, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  go: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  goText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
});

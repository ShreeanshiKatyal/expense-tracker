import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { useAuth } from '../../auth';
import { Loading } from '../../components/ui';
import { colors } from '../../theme';

// Active tab = black round button, like the reference
const icon = (name) => ({ focused }) => (
  <View style={[styles.item, focused && styles.itemActive]}>
    <Ionicons name={focused ? name : `${name}-outline`} size={22} color={focused ? colors.white : colors.teal} />
  </View>
);

export default function TabsLayout() {
  const { ready, token } = useAuth();
  if (!ready) return <Loading />;
  if (!token) return <Redirect href="/welcome" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute', left: 20, right: 20, bottom: 18, height: 68,
          backgroundColor: colors.white, borderTopWidth: 0, borderRadius: 34,
          paddingTop: 10, paddingBottom: 10, paddingHorizontal: 8,
          boxShadow: '0px 10px 30px rgba(1, 92, 107, 0.2)',
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="expenses" options={{ title: 'Expenses', tabBarIcon: icon('receipt') }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarIcon: icon('add-circle') }} />
      <Tabs.Screen name="budget" options={{ title: 'Budget', tabBarIcon: icon('pie-chart') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  item: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  itemActive: { backgroundColor: colors.deep },
});

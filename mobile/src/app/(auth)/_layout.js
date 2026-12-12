import { Redirect, Stack } from 'expo-router';

import { useAuth } from '../../auth';
import { Loading } from '../../components/ui';
import { colors } from '../../theme';

export default function AuthLayout() {
  const { ready, token } = useAuth();
  if (!ready) return <Loading />;
  if (token) return <Redirect href="/home" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}

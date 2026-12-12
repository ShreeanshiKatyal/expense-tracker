import { Redirect } from 'expo-router';

import { useAuth } from '../auth';
import { Loading } from '../components/ui';

export default function Index() {
  const { ready, token } = useAuth();
  if (!ready) return <Loading />;
  return <Redirect href={token ? '/home' : '/welcome'} />;
}

import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAuth } from '../../auth';
import AuthScreen from '../../components/AuthScreen';
import { Button, ErrorBanner, Input } from '../../components/ui';
import { colors } from '../../theme';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError('');
    if (!email.trim() || !password) return setError('Enter your email and password.');
    setLoading(true);
    try {
      await login(email, password); // the layout moves you to the home screen
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  }

  return (
    <AuthScreen title="Welcome back 👋" subtitle="Log in to see your spending">
      <Input icon="mail-outline" placeholder="Email" value={email} onChangeText={setEmail}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Input
        icon="lock-closed-outline" placeholder="Password" value={password} onChangeText={setPassword}
        secureTextEntry={!showPassword} onSubmitEditing={submit}
        right={(
          <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={10}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.faint} />
          </Pressable>
        )}
      />
      <ErrorBanner message={error} />
      <Button title="Log in" onPress={submit} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 4 }}>
        <Text style={{ color: colors.sub, fontFamily: 'Poppins_400Regular' }}>New here? </Text>
        <Link href="/register" replace><Text style={{ color: colors.forest, fontWeight: '700' }}>Create an account</Text></Link>
      </View>
    </AuthScreen>
  );
}

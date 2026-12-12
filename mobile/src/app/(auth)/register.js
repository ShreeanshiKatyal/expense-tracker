import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAuth } from '../../auth';
import AuthScreen from '../../components/AuthScreen';
import { Button, ErrorBanner, Input } from '../../components/ui';
import { colors } from '../../theme';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError('');
    if (!name.trim()) return setError('Enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    setLoading(true);
    try {
      await register(name, email, password);
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  }

  return (
    <AuthScreen title="Create your account" subtitle="Takes less than a minute">
      <Input icon="person-outline" placeholder="Your name" value={name} onChangeText={setName} autoComplete="name" />
      <Input icon="mail-outline" placeholder="Email" value={email} onChangeText={setEmail}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Input icon="lock-closed-outline" placeholder="Password (6+ characters)" value={password}
        onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />
      <ErrorBanner message={error} />
      <Button title="Create account" onPress={submit} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 4 }}>
        <Text style={{ color: colors.sub, fontFamily: 'Poppins_400Regular' }}>Already have an account? </Text>
        <Link href="/login" replace><Text style={{ color: colors.forest, fontWeight: '700' }}>Log in</Text></Link>
      </View>
    </AuthScreen>
  );
}

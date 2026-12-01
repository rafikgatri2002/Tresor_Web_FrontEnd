import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { publicApi, storage, teacherApi } from '@/api';
import { Button, Card, ErrorText, Input, Screen, Title } from '@/ui';

export default function TeacherLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Déjà connecté ?
  useEffect(() => {
    teacherApi
      .get('/auth/me')
      .then(() => router.replace('/teacher'))
      .catch(() => undefined);
  }, [router]);

  async function login() {
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.post<{ token: string }>('/auth/login', { email: email.trim(), password });
      await storage.setTeacherToken(res.token);
      router.replace('/teacher');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Title sub="Connectez-vous pour gérer vos jeux et suivre vos apprenants.">Connexion enseignant</Title>
      <Card>
        <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Input label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={login} />
        <ErrorText>{error}</ErrorText>
        <Button title="Se connecter" loading={loading} disabled={!email || !password} onPress={login} />
      </Card>
    </Screen>
  );
}

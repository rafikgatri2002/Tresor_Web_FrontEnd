import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text } from 'react-native';

import { ApiError, storage, teacherApi, type Game } from '@/api';
import { Button, Card, ErrorText, Input, Loading, Row, Screen, Title, styles } from '@/ui';

export default function TeacherDashboard() {
  const router = useRouter();
  const [games, setGames] = useState<Game[] | null>(null);
  const [error, setError] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const load = useCallback(async () => {
    try {
      setGames(await teacherApi.get<Game[]>('/teacher/games'));
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return router.replace('/teacher/login');
      setError((e as Error).message);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function create() {
    try {
      const g = await teacherApi.post<Game>('/teacher/games', { title: newTitle.trim() });
      setNewTitle('');
      router.push({ pathname: '/teacher/game/[id]', params: { id: g.id } });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function logout() {
    await storage.setTeacherToken(null);
    router.replace('/');
  }

  if (!games) return error ? <Screen><ErrorText>{error}</ErrorText></Screen> : <Loading />;

  return (
    <Screen>
      <Title sub="Vos chasses au trésor">Tableau de bord</Title>
      <Row>
        <Button small variant="secondary" title="👥 Apprenants inscrits" onPress={() => router.push('/teacher/students')} />
        <Button small variant="ghost" title="Se déconnecter" onPress={logout} />
      </Row>
      <ErrorText>{error}</ErrorText>

      {games.map((g) => (
        <Pressable key={g.id} onPress={() => router.push({ pathname: '/teacher/game/[id]', params: { id: g.id } })}>
          <Card>
            <Text style={styles.h2}>{g.title}</Text>
            {g.description ? <Text style={styles.muted}>{g.description}</Text> : null}
            <Text style={styles.muted}>
              {g.question_count} question(s) · {g.participant_count} apprenant(s) invité(s)
            </Text>
          </Card>
        </Pressable>
      ))}

      <Card>
        <Text style={styles.h2}>Nouveau jeu</Text>
        <Input placeholder="Titre du jeu" value={newTitle} onChangeText={setNewTitle} />
        <Button title="Créer" disabled={!newTitle.trim()} onPress={create} />
      </Card>
    </Screen>
  );
}

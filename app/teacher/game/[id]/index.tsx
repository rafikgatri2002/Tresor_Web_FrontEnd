import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { teacherApi, type Game, type Question } from '@/api';
import { confirm } from '@/confirm';
import { Button, Card, ErrorText, Input, Loading, Row, Screen, colors, styles } from '@/ui';

export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const [game, setGame] = useState<Game | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [form, setForm] = useState({ title: '', description: '', course_text: '', treasure_message: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [g, qs] = await Promise.all([
        teacherApi.get<Game>(`/teacher/games/${id}`),
        teacherApi.get<Question[]>(`/teacher/games/${id}/questions`),
      ]);
      setGame(g);
      setQuestions(qs);
      setForm({ title: g.title, description: g.description, course_text: g.course_text, treasure_message: g.treasure_message });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (game) navigation.setOptions({ title: game.title });
  }, [game, navigation]);

  async function save() {
    setSaving(true);
    setError('');
    try {
      setGame(await teacherApi.patch<Game>(`/teacher/games/${id}`, form));
      setInfo('Enregistré ✓');
      setTimeout(() => setInfo(''), 2000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function summarize() {
    setSummarizing(true);
    setError('');
    try {
      if (form.course_text !== game?.course_text) await save();
      const r = await teacherApi.post<{ summary: string }>(`/teacher/games/${id}/summary`, { lang: 'fr' });
      setGame((g) => (g ? { ...g, summaries: { ...(g.summaries ?? {}), fr: r.summary } } : g));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSummarizing(false);
    }
  }

  async function removeQuestion(q: Question) {
    if (!(await confirm('Supprimer la question ?', q.text))) return;
    await teacherApi.del(`/teacher/questions/${q.id}`).catch((e) => setError(e.message));
    load();
  }

  async function removeGame() {
    if (!(await confirm('Supprimer ce jeu ?', 'Les questions et toutes les participations seront supprimées.'))) return;
    await teacherApi.del(`/teacher/games/${id}`);
    router.back();
  }

  if (!game) return error ? <Screen><ErrorText>{error}</ErrorText></Screen> : <Loading />;

  return (
    <Screen>
      <Row>
        <Button small title="📨 Invitations & résultats" onPress={() => router.push({ pathname: '/teacher/game/[id]/results', params: { id } })} />
        <Button small variant="secondary" title="📊 Statistiques" onPress={() => router.push({ pathname: '/teacher/game/[id]/stats', params: { id } })} />
      </Row>

      <Text style={[styles.h2, { marginTop: 8 }]}>Questions ({questions.length})</Text>
      <Text style={styles.muted}>Elles sont présentées dans un ordre aléatoire différent pour chaque apprenant.</Text>
      {questions.map((q, i) => (
        <Card key={q.id}>
          <Pressable onPress={() => router.push({ pathname: '/teacher/game/[id]/question', params: { id, qid: q.id } })}>
            <Text style={styles.body}>
              <Text style={{ fontWeight: '800' }}>{i + 1}. </Text>
              {q.text}
            </Text>
            <Text style={[styles.muted, { color: colors.olive }]}>
              {q.type === 'mcq'
                ? `QCM · réponse : ${q.choices[q.correct_index ?? 0]}`
                : `Réponse libre · acceptées : ${q.accepted_answers.join(' / ')}`}
            </Text>
          </Pressable>
          <Row>
            <Button small variant="ghost" title="Modifier" onPress={() => router.push({ pathname: '/teacher/game/[id]/question', params: { id, qid: q.id } })} />
            <Button small variant="ghost" title="Supprimer" onPress={() => removeQuestion(q)} />
          </Row>
        </Card>
      ))}
      <Button title="+ Ajouter une question" onPress={() => router.push({ pathname: '/teacher/game/[id]/question', params: { id } })} />

      <Text style={[styles.h2, { marginTop: 16 }]}>Paramètres du jeu</Text>
      <Card>
        <Input label="Titre" value={form.title} onChangeText={(title) => setForm({ ...form, title })} />
        <Input label="Description" value={form.description} onChangeText={(description) => setForm({ ...form, description })} multiline />
        <Input
          label="Message du trésor (affiché si ≥ 80 %)"
          placeholder="Laissez vide pour le message par défaut"
          value={form.treasure_message}
          onChangeText={(treasure_message) => setForm({ ...form, treasure_message })}
          multiline
        />
        <Input
          label="Texte du cours (source du résumé IA)"
          value={form.course_text}
          onChangeText={(course_text) => setForm({ ...form, course_text })}
          multiline
          style={{ minHeight: 180 }}
        />
        <ErrorText>{error}</ErrorText>
        {info ? <Text style={[styles.muted, { color: colors.olive }]}>{info}</Text> : null}
        <Button title="Enregistrer" loading={saving} onPress={save} />
      </Card>

      <Card>
        <Text style={styles.h2}>Résumé IA du cours</Text>
        <Text style={styles.muted}>
          Généré automatiquement pour les apprenants (dans leur langue à la demande). Vous pouvez le prévisualiser ici.
        </Text>
        {game.summaries?.fr ? <Text style={styles.body}>{game.summaries.fr}</Text> : null}
        <Button
          variant="secondary"
          title={game.summaries?.fr ? 'Régénérer le résumé' : 'Générer le résumé'}
          loading={summarizing}
          disabled={!form.course_text.trim()}
          onPress={summarize}
        />
      </Card>

      <View style={{ marginTop: 16 }}>
        <Button variant="danger" title="Supprimer ce jeu" onPress={removeGame} />
      </View>
    </Screen>
  );
}

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { teacherApi, type Question } from '@/api';
import { Button, Card, ErrorText, Input, Loading, Row, Screen, colors, styles } from '@/ui';

/** Création / modification d'une question et de sa (ses) bonne(s) réponse(s). */
export default function QuestionEditor() {
  const { id, qid } = useLocalSearchParams<{ id: string; qid?: string }>();
  const router = useRouter();
  const [loaded, setLoaded] = useState(!qid);
  const [text, setText] = useState('');
  const [type, setType] = useState<'mcq' | 'text'>('mcq');
  const [choices, setChoices] = useState<string[]>(['', '', '', '']);
  const [correct, setCorrect] = useState<number | null>(null);
  const [accepted, setAccepted] = useState('');
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!qid) return;
    teacherApi.get<Question[]>(`/teacher/games/${id}/questions`).then((qs) => {
      const q = qs.find((x) => x.id === qid);
      if (q) {
        setText(q.text);
        setType(q.type);
        if (q.type === 'mcq') setChoices(q.choices);
        setCorrect(q.correct_index);
        setAccepted(q.accepted_answers.join('\n'));
        setExplanation(q.explanation);
      }
      setLoaded(true);
    });
  }, [id, qid]);

  async function save() {
    setSaving(true);
    setError('');
    // Les choix vides sont retirés : on recalcule l'indice de la bonne réponse.
    const kept = choices.map((c, i) => ({ c: c.trim(), i })).filter((x) => x.c);
    const body = {
      text: text.trim(),
      type,
      choices: type === 'mcq' ? kept.map((x) => x.c) : [],
      correct_index: type === 'mcq' ? kept.findIndex((x) => x.i === correct) : null,
      accepted_answers: type === 'text' ? accepted.split('\n').map((a) => a.trim()).filter(Boolean) : [],
      explanation: explanation.trim(),
    };
    if (type === 'mcq' && (body.correct_index ?? -1) < 0) {
      setSaving(false);
      return setError('Sélectionnez la bonne réponse (un choix non vide).');
    }
    try {
      if (qid) await teacherApi.put(`/teacher/questions/${qid}`, body);
      else await teacherApi.post(`/teacher/games/${id}/questions`, body);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return <Loading />;

  return (
    <Screen>
      <Card>
        <Input label="Énoncé de la question" value={text} onChangeText={setText} multiline />
        <Text style={styles.label}>Type de réponse</Text>
        <Row>
          <Button small variant={type === 'mcq' ? 'primary' : 'ghost'} title="Choix multiples (QCM)" onPress={() => setType('mcq')} />
          <Button small variant={type === 'text' ? 'primary' : 'ghost'} title="Réponse libre" onPress={() => setType('text')} />
        </Row>
      </Card>

      {type === 'mcq' ? (
        <Card>
          <Text style={styles.label}>Choix (touchez le rond pour marquer la bonne réponse)</Text>
          {choices.map((c, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => setCorrect(i)}
                accessibilityRole="radio"
                accessibilityState={{ selected: correct === i }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  borderWidth: 2,
                  borderColor: colors.olive,
                  backgroundColor: correct === i ? colors.olive : '#FFF',
                  marginBottom: 12,
                }}
              />
              <View style={{ flex: 1 }}>
                <Input
                  placeholder={`Choix ${String.fromCharCode(65 + i)}`}
                  value={c}
                  onChangeText={(v) => setChoices(choices.map((x, j) => (j === i ? v : x)))}
                />
              </View>
            </View>
          ))}
          {choices.length < 6 ? <Button small variant="ghost" title="+ Ajouter un choix" onPress={() => setChoices([...choices, ''])} /> : null}
        </Card>
      ) : (
        <Card>
          <Input
            label="Réponses acceptées (une par ligne)"
            placeholder={'Téboursouk\nTeboursouk'}
            value={accepted}
            onChangeText={setAccepted}
            multiline
          />
          <Text style={styles.muted}>La correction ignore les majuscules, les accents et la ponctuation.</Text>
        </Card>
      )}

      <Card>
        <Input
          label="Explication (facultative, affichée après la réponse)"
          value={explanation}
          onChangeText={setExplanation}
          multiline
        />
      </Card>
      <ErrorText>{error}</ErrorText>
      <Button title={qid ? 'Enregistrer' : 'Créer la question'} loading={saving} disabled={!text.trim()} onPress={save} />
    </Screen>
  );
}

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { formatDuration, teacherApi, type Report } from '@/api';
import { Card, ErrorText, Loading, Screen, Stat, Title, colors, styles } from '@/ui';

type Detail = {
  student_name: string;
  status: string;
  report: Report | null;
  answers: {
    question_id: string;
    question: string;
    correct_answer: string | null;
    correct: boolean;
    time_seconds: number | null;
    attempts: { label: string; correct: boolean }[];
  }[];
};

/** Réponses fournies par un apprenant, tentative par tentative. */
export default function ParticipationDetail() {
  const { pid } = useLocalSearchParams<{ pid: string }>();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    teacherApi.get<Detail>(`/teacher/participations/${pid}`).then(setData).catch((e) => setError(e.message));
  }, [pid]);

  if (error) return <Screen><ErrorText>{error}</ErrorText></Screen>;
  if (!data) return <Loading />;
  const r = data.report;

  return (
    <Screen>
      <Title sub={data.status === 'finished' ? 'Partie terminée' : 'Partie en cours'}>{data.student_name}</Title>
      {r ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat label="Questions" value={r.total_questions} />
          <Stat label="Correctes" value={r.correct} />
          <Stat label="Incorrectes" value={r.incorrect} />
          <Stat label="Réussite" value={`${r.percent} %`} />
          <Stat label="Temps total" value={formatDuration(r.total_time_seconds)} />
          <Stat label="Trésor" value={r.treasure_status} />
        </View>
      ) : null}
      {data.answers.map((a, i) => (
        <Card key={a.question_id} style={{ borderLeftWidth: 5, borderLeftColor: a.correct ? colors.olive : colors.danger }}>
          <Text style={styles.body}>
            <Text style={{ fontWeight: '800' }}>{i + 1}. </Text>
            {a.question}
          </Text>
          {a.attempts.map((t, k) => (
            <Text key={k} style={[styles.muted, { color: t.correct ? colors.olive : colors.danger }]}>
              Tentative {k + 1} : {t.label} {t.correct ? '✓' : '✗'}
            </Text>
          ))}
          {!a.correct && a.correct_answer ? <Text style={styles.muted}>Bonne réponse : {a.correct_answer}</Text> : null}
          <Text style={styles.muted}>⏱ {formatDuration(a.time_seconds)}</Text>
        </Card>
      ))}
    </Screen>
  );
}

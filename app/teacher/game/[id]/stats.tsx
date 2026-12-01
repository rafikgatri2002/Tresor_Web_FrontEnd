import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { formatDuration, teacherApi } from '@/api';
import { Card, ErrorText, Loading, Screen, Stat, Title, colors, styles } from '@/ui';

type Stats = {
  invited: number;
  in_progress: number;
  finished: number;
  average_percent: number | null;
  average_time_seconds: number | null;
  treasure_unlocked: number;
  unlock_rate_percent: number | null;
  questions: {
    id: string;
    text: string;
    answered: number;
    success_percent: number | null;
    average_attempts: number | null;
    average_time_seconds: number | null;
  }[];
};

export default function StatsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    teacherApi.get<Stats>(`/teacher/games/${id}/stats`).then(setStats).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Screen><ErrorText>{error}</ErrorText></Screen>;
  if (!stats) return <Loading />;
  const pct = (v: number | null) => (v == null ? '—' : `${v} %`);

  return (
    <Screen>
      <Title sub="Calculées sur les parties terminées.">Statistiques générales</Title>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Invités" value={stats.invited} />
        <Stat label="En cours" value={stats.in_progress} />
        <Stat label="Parties terminées" value={stats.finished} />
        <Stat label="Réussite moyenne" value={pct(stats.average_percent)} />
        <Stat label="Temps moyen" value={formatDuration(stats.average_time_seconds)} />
        <Stat label="Trésors débloqués" value={`${stats.treasure_unlocked} (${pct(stats.unlock_rate_percent)})`} />
      </View>

      <Text style={[styles.h2, { marginTop: 12 }]}>Par question</Text>
      {stats.questions.map((q) => (
        <Card key={q.id}>
          <Text style={styles.body}>{q.text}</Text>
          <View style={{ height: 8, backgroundColor: colors.stone, borderRadius: 4, overflow: 'hidden' }}>
            <View style={{ width: `${q.success_percent ?? 0}%`, height: '100%', backgroundColor: colors.olive }} />
          </View>
          <Text style={styles.muted}>
            Réussite {pct(q.success_percent)} · {q.average_attempts ?? '—'} tentative(s) en moyenne · ⏱{' '}
            {formatDuration(q.average_time_seconds)} · {q.answered} réponse(s)
          </Text>
        </Card>
      ))}
    </Screen>
  );
}

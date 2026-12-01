import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';

import { formatDuration, teacherApi, type Participation, type Student } from '@/api';
import { confirm } from '@/confirm';
import { Button, Card, ErrorText, Loading, Row, Screen, Title, colors, styles } from '@/ui';

const STATUS = {
  invited: { label: 'Invité', color: colors.muted },
  in_progress: { label: 'En cours', color: colors.gold },
  finished: { label: 'Terminé', color: colors.olive },
};

export default function ResultsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [parts, setParts] = useState<Participation[] | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        teacherApi.get<Participation[]>(`/teacher/games/${id}/participations`),
        teacherApi.get<Student[]>('/teacher/students'),
      ]);
      setParts(p);
      setStudents(s);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function invite() {
    try {
      await teacherApi.post(`/teacher/games/${id}/invitations`, { student_ids: selected });
      setSelected([]);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function shareLink(p: Participation) {
    const message = `Bonjour ${p.student_name}, voici votre lien personnel pour la chasse au trésor : ${p.link}\n(code : ${p.code}). Il ne peut être utilisé qu'une seule fois.`;
    if (Platform.OS === 'web') {
      await navigator.clipboard?.writeText(message);
      window.alert('Message copié dans le presse-papiers.');
    } else {
      await Share.share({ message });
    }
  }

  async function reset(p: Participation) {
    if (!(await confirm('Autoriser une nouvelle participation ?', `Les réponses de ${p.student_name} seront effacées et un nouveau lien généré.`))) return;
    await teacherApi.post(`/teacher/participations/${p.id}/reset`).catch((e) => setError(e.message));
    load();
  }

  if (!parts) return <Loading />;
  const invitedIds = new Set(parts.map((p) => p.student_id));
  const notInvited = students.filter((s) => !invitedIds.has(s.id));

  return (
    <Screen>
      <Title sub="Chaque apprenant reçoit un lien personnel, utilisable une seule fois.">Invitations & résultats</Title>
      <ErrorText>{error}</ErrorText>

      {notInvited.length ? (
        <Card>
          <Text style={styles.h2}>Inviter des apprenants</Text>
          <Row>
            {notInvited.map((s) => {
              const on = selected.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setSelected(on ? selected.filter((x) => x !== s.id) : [...selected, s.id])}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: on ? colors.terracotta : colors.border,
                    backgroundColor: on ? '#F9E2D3' : '#FFF',
                  }}
                >
                  <Text style={{ color: colors.ink }}>{on ? '✓ ' : ''}{s.name}</Text>
                </Pressable>
              );
            })}
          </Row>
          <Row>
            <Button small variant="ghost" title="Tout sélectionner" onPress={() => setSelected(notInvited.map((s) => s.id))} />
            <Button small title={`Générer ${selected.length || ''} lien(s)`} disabled={!selected.length} onPress={invite} />
          </Row>
        </Card>
      ) : students.length === 0 ? (
        <Card>
          <Text style={styles.body}>Aucun apprenant inscrit pour l'instant.</Text>
          <Button small variant="secondary" title="Inscrire des apprenants" onPress={() => router.push('/teacher/students')} />
        </Card>
      ) : null}

      {parts.map((p) => {
        const st = STATUS[p.status];
        return (
          <Card key={p.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.h2}>{p.student_name}</Text>
              <Text style={[styles.badge, { backgroundColor: st.color, color: '#FFF' }]}>{st.label}</Text>
            </Row>
            {p.report ? (
              <View>
                <Text style={styles.body}>
                  ✅ {p.report.correct} · ❌ {p.report.incorrect} · {p.report.percent} % · ⏱ {formatDuration(p.report.total_time_seconds)}
                </Text>
                <Text style={[styles.muted, { color: p.report.treasure_unlocked ? colors.olive : colors.danger }]}>
                  Trésor {p.report.treasure_status}
                </Text>
              </View>
            ) : p.status === 'in_progress' ? (
              <Text style={styles.muted}>Progression : {p.answered}/{p.total}</Text>
            ) : (
              <Text style={styles.muted} selectable>
                Lien : {p.link}
              </Text>
            )}
            <Row>
              {p.status === 'invited' ? <Button small variant="secondary" title="Envoyer le lien" onPress={() => shareLink(p)} /> : null}
              {p.status !== 'invited' ? (
                <Button small variant="ghost" title="Voir les réponses" onPress={() => router.push({ pathname: '/teacher/participation/[pid]', params: { pid: p.id } })} />
              ) : null}
              {p.status !== 'invited' ? <Button small variant="ghost" title="Réinitialiser" onPress={() => reset(p)} /> : null}
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

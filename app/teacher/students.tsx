import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { teacherApi, type Student } from '@/api';
import { confirm } from '@/confirm';
import { Button, Card, ErrorText, Input, Loading, Row, Screen, Title, styles } from '@/ui';

export default function StudentsScreen() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setStudents(await teacherApi.get<Student[]>('/teacher/students'));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    setError('');
    try {
      await teacherApi.post('/teacher/students', { name: name.trim(), email: email.trim() });
      setName('');
      setEmail('');
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(s: Student) {
    if (!(await confirm('Supprimer cet apprenant ?', `${s.name} et ses résultats seront supprimés.`))) return;
    await teacherApi.del(`/teacher/students/${s.id}`).catch((e) => setError(e.message));
    load();
  }

  if (!students) return <Loading />;

  return (
    <Screen>
      <Title sub={`${students.length} apprenant(s). Invitez-les ensuite depuis la page d'un jeu.`}>Apprenants inscrits</Title>
      <Card>
        <Text style={styles.h2}>Inscrire un apprenant</Text>
        <Input label="Nom complet" value={name} onChangeText={setName} />
        <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <ErrorText>{error}</ErrorText>
        <Button title="Ajouter" disabled={!name.trim() || !email.trim()} onPress={add} />
      </Card>
      {students.map((s) => (
        <Card key={s.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.h2}>{s.name}</Text>
              <Text style={styles.muted}>
                {s.email} · {s.participations} jeu(x)
              </Text>
            </View>
            <Button small variant="ghost" title="Supprimer" onPress={() => remove(s)} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}

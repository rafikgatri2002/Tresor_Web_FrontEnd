import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { studentApi, storage, type PlayState } from '@/api';
import { useLang } from '@/i18n';
import { Button, Card, Input, Screen, Title, colors, styles } from '@/ui';

export default function Home() {
  const router = useRouter();
  const { t } = useLang();
  const [code, setCode] = useState('');
  const [resume, setResume] = useState<PlayState | null>(null);

  // Partie déjà commencée sur cet appareil ?
  useFocusEffect(
    useCallback(() => {
      (async () => {
        if (!(await storage.getStudentToken())) return setResume(null);
        try {
          setResume(await studentApi.get<PlayState>('/play/state'));
        } catch {
          setResume(null);
        }
      })();
    }, []),
  );

  return (
    <Screen>
      <View style={{ alignItems: 'center', paddingVertical: 16 }}>
        <Text style={{ fontSize: 56 }}>🏛️</Text>
        <Title sub={t('home.hero.sub')}>{t('home.hero.title')}</Title>
      </View>

      {resume ? (
        <Card style={{ borderColor: colors.gold }}>
          <Text style={styles.h2}>{t('home.resume.hello', { name: resume.student_name })}</Text>
          <Text style={styles.body}>
            {resume.status === 'finished'
              ? t('home.resume.finished')
              : t('home.resume.inProgress', { index: (resume.index ?? 0) + 1, total: resume.total })}
          </Text>
          <Button
            title={resume.status === 'finished' ? t('home.resume.seeResult') : t('home.resume.resume')}
            onPress={() => router.push(resume.status === 'finished' ? '/play/result' : '/play/game')}
          />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.h2}>{t('home.student.title')}</Text>
        <Text style={styles.muted}>{t('home.student.desc')}</Text>
        <Input
          placeholder={t('home.student.placeholder')}
          autoCapitalize="characters"
          autoCorrect={false}
          value={code}
          onChangeText={setCode}
        />
        <Button
          title={t('home.student.start')}
          disabled={code.trim().length < 4}
          onPress={() => {
            const c = code.trim().replace(/\/$/, '').split('/').pop() ?? '';
            router.push({ pathname: '/play/[code]', params: { code: c } });
          }}
        />
      </Card>

      <Card>
        <Text style={styles.h2}>{t('home.teacher.title')}</Text>
        <Text style={styles.muted}>{t('home.teacher.desc')}</Text>
        <Button title={t('home.teacher.cta')} variant="secondary" onPress={() => router.push('/teacher/login')} />
      </Card>
    </Screen>
  );
}

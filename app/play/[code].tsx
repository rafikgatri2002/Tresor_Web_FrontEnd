import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { publicApi, storage } from '@/api';
import { useLang } from '@/i18n';
import { Button, Card, ErrorText, Loading, Screen, styles } from '@/ui';

/** Point d'entrée du lien personnel : thugga://play/<CODE> */
export default function JoinScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const { t } = useLang();
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const device_id = await storage.getDeviceId();
        const res = await publicApi.post<{ token: string; status: string }>('/play/join', { code, device_id });
        await storage.setStudentToken(res.token);
        router.replace(res.status === 'finished' ? '/play/result' : '/play/game');
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, [code, router]);

  if (!error) return <Loading />;
  return (
    <Screen>
      <Card>
        <Text style={styles.h2}>{t('join.errorTitle')}</Text>
        <ErrorText>{error}</ErrorText>
        <Button title={t('common.backHome')} variant="ghost" onPress={() => router.replace('/')} />
      </Card>
    </Screen>
  );
}

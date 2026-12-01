import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { useSpeech } from '@/ai';
import { studentApi } from '@/api';
import { rtlText, useLang } from '@/i18n';
import { Button, Card, ErrorText, Loading, Screen, Title, styles } from '@/ui';

/** Résumé du cours généré par l'agent IA, dans la langue choisie, avec lecture vocale. */
export default function SummaryScreen() {
  const { t, lang, isRTL } = useLang();
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState('');
  const { speaking, speak, stop } = useSpeech();

  useEffect(() => {
    let cancelled = false;
    setSummary(null);
    setError('');
    stop();
    studentApi
      .get<{ summary: string }>(`/play/summary?lang=${lang}`)
      .then((r) => !cancelled && setSummary(r.summary))
      .catch((e) => !cancelled && setError((e as Error).message));
    return () => {
      cancelled = true;
    };
  }, [lang, stop]);

  return (
    <Screen>
      <Title sub={t('summary.sub')}>{t('summary.title')}</Title>
      <ErrorText>{error}</ErrorText>
      {summary === null && !error ? (
        <Loading />
      ) : summary ? (
        <Card>
          <Button small variant="secondary" title={speaking ? t('game.stopListen') : t('summary.listen')} onPress={() => (speaking ? stop() : speak(summary, lang))} />
          <Text style={[styles.body, rtlText(isRTL)]}>{summary}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}

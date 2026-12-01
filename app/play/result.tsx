import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { studentApi, formatDuration, type Report } from '@/api';
import { rtlText, useLang } from '@/i18n';
import { Button, Card, ErrorText, Loading, Screen, Stat, colors, styles } from '@/ui';

/** Rapport de fin de partie + trésor (débloqué à partir de 80 %). */
export default function ResultScreen() {
  const router = useRouter();
  const { t, isRTL } = useLang();
  const [report, setReport] = useState<Report | null>(null);
  const [treasure, setTreasure] = useState<{ title: string; message: string } | null>(null);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    studentApi
      .get<Report>('/play/result')
      .then(async (r) => {
        setReport(r);
        if (r.treasure_unlocked) setTreasure(await studentApi.get('/play/treasure'));
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  if (error) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
        <Button title={t('common.home')} variant="ghost" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  if (!report) return <Loading />;
  const units = { min: t('time.min'), sec: t('time.sec'), none: t('time.none') };

  // Le message est reconstruit ici, dans la langue choisie (le backend renvoie aussi un texte en FR).
  const message = report.treasure_unlocked
    ? t('result.msgUnlocked', { correct: report.correct, total: report.total_questions, percent: report.percent })
    : t('result.msgLocked', {
        correct: report.correct,
        total: report.total_questions,
        percent: report.percent,
        threshold: report.threshold_percent,
        required: report.required_correct,
      });

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 64 }}>{report.treasure_unlocked ? (opened ? '💰' : '🧰') : '🔒'}</Text>
        <Text style={[styles.title, { textAlign: 'center' }]}>{report.treasure_unlocked ? t('result.unlocked') : t('result.locked')}</Text>
        <Text style={[styles.body, { textAlign: 'center' }, rtlText(isRTL)]}>{message}</Text>
      </View>

      {report.treasure_unlocked && treasure ? (
        opened ? (
          <Card style={{ borderColor: colors.gold, backgroundColor: '#FFF4D6' }}>
            <Text style={[styles.h2, { color: colors.terracottaDark }]}>{treasure.title}</Text>
            <Text style={styles.body}>{treasure.message}</Text>
          </Card>
        ) : (
          <Button title={t('result.open')} onPress={() => setOpened(true)} />
        )
      ) : null}

      <Text style={[styles.h2, { marginTop: 8 }]}>{t('result.report')}</Text>
      <Card>
        <Text style={styles.body}>
          {t('result.student')} : <Text style={{ fontWeight: '700' }}>{report.student_name}</Text>
        </Text>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label={t('result.stat.questions')} value={report.total_questions} />
        <Stat label={t('result.stat.correct')} value={report.correct} />
        <Stat label={t('result.stat.incorrect')} value={report.incorrect} />
        <Stat label={t('result.stat.success')} value={`${report.percent} %`} />
        <Stat label={t('result.stat.time')} value={formatDuration(report.total_time_seconds, units)} />
        <Stat label={t('result.stat.treasure')} value={report.treasure_unlocked ? t('result.status.unlocked') : t('result.status.locked')} />
      </View>
      {!report.treasure_unlocked ? (
        <Text style={[styles.muted, rtlText(isRTL)]}>
          {t('result.condition', { threshold: report.threshold_percent, required: report.required_correct, total: report.total_questions })}
        </Text>
      ) : null}
      <Button title={t('common.home')} variant="ghost" onPress={() => router.replace('/')} />
    </Screen>
  );
}

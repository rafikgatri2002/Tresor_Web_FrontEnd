import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { translateTexts, useSpeech } from '@/ai';
import { ApiError, studentApi, type AnswerResult, type PlayState } from '@/api';
import { rtlText, useLang } from '@/i18n';
import { Button, Card, ErrorText, Input, Loading, Row, Screen, colors, styles } from '@/ui';

export default function GameScreen() {
  const router = useRouter();
  const { t, lang, isRTL } = useLang();
  const [state, setState] = useState<PlayState | null>(null);
  const [error, setError] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<AnswerResult | null>(null);
  const [sending, setSending] = useState(false);
  // Contenu traduit : [énoncé, ...choix, explication]. null = afficher le français d'origine.
  const [tr, setTr] = useState<string[] | null>(null);
  const [translating, setTranslating] = useState(false);
  const { speaking, speak, stop } = useSpeech();

  const load = useCallback(async () => {
    try {
      const s = await studentApi.get<PlayState>('/play/state');
      if (s.status === 'finished') return router.replace('/play/result');
      setState(s);
      setChoice(null);
      setText('');
      setFeedback(null);
      setTr(null);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const q = state?.question;
  const explanation = feedback?.explanation ?? '';

  // Traduit l'énoncé, les choix et l'explication dès qu'ils changent ou que la langue change.
  useEffect(() => {
    if (!q || lang === 'fr') return setTr(null);
    let cancelled = false;
    setTranslating(true);
    translateTexts([q.text, ...q.choices, explanation || '—'], lang)
      .then((out) => !cancelled && setTr(out))
      .catch((e) => !cancelled && setError((e as Error).message))
      .finally(() => !cancelled && setTranslating(false));
    return () => {
      cancelled = true;
    };
  }, [q, lang, explanation]);

  if (error && !state) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
        <Button title={t('common.home')} variant="ghost" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  if (!state || !q) return <Loading />;

  const attemptsLeft = feedback ? feedback.attempts_left : state.attempts_left ?? state.max_attempts;
  const done = feedback?.question_done ?? false;
  const qText = tr?.[0] ?? q.text;
  const choiceText = (i: number) => tr?.[i + 1] ?? q.choices[i];
  const explText = tr ? tr[q.choices.length + 1] : explanation;

  async function submit() {
    if (!q) return;
    setSending(true);
    setError('');
    try {
      const res = await studentApi.post<AnswerResult>('/play/answer', {
        question_id: q.id,
        answer: q.type === 'mcq' ? choice : text,
      });
      setFeedback(res);
      if (!res.question_done) {
        setChoice(null);
        setText('');
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) load();
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  function next() {
    stop();
    if (feedback?.finished) router.replace('/play/result');
    else load();
  }

  const listen = () => {
    if (speaking) return stop();
    const parts = [qText, ...q.choices.map((_, i) => `${String.fromCharCode(65 + i)}. ${choiceText(i)}`)];
    speak(parts.join('. '), lang);
  };

  const progress = ((state.index ?? 0) + (done ? 1 : 0)) / state.total;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.muted}>{t('game.progress', { index: (state.index ?? 0) + 1, total: state.total })}</Text>
        {state.game.has_course ? <Button small variant="ghost" title={t('game.courseSummary')} onPress={() => router.push('/play/summary')} /> : null}
      </Row>
      <View style={{ height: 8, backgroundColor: colors.stone, borderRadius: 4, overflow: 'hidden' }}>
        <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: colors.gold }} />
      </View>

      <Card>
        <Text style={styles.muted}>{t('game.aiLabel')}</Text>
        <Button small variant="secondary" title={speaking ? t('game.stopListen') : t('game.listen')} onPress={listen} />
      </Card>

      <Card>
        <Text style={[styles.h2, { fontSize: 20, lineHeight: 28 }, rtlText(isRTL)]}>{qText}</Text>
        {tr ? <Text style={styles.muted}>{t('game.original', { text: q.text })}</Text> : null}
        {translating ? <Text style={styles.muted}>{t('game.translating')}</Text> : null}

        {q.type === 'mcq' ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            {q.choices.map((c, i) => {
              const selected = choice === i;
              return (
                <Pressable
                  key={i}
                  disabled={done}
                  onPress={() => setChoice(i)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: selected ? colors.terracotta : colors.border,
                    backgroundColor: selected ? '#F9E2D3' : '#FFF',
                  }}
                >
                  <Text style={[styles.body, rtlText(isRTL)]}>
                    <Text style={{ fontWeight: '800' }}>{String.fromCharCode(65 + i)}. </Text>
                    {choiceText(i)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View>
            <Input placeholder={t('game.answerPlaceholder')} value={text} onChangeText={setText} editable={!done} onSubmitEditing={submit} />
            <Text style={styles.muted}>{t('game.answerHint')}</Text>
          </View>
        )}

        <Text style={[styles.muted, { marginTop: 4 }]}>
          {t('game.attemptsLeft')} : {'🏺'.repeat(Math.max(attemptsLeft, 0))} ({attemptsLeft}/{state.max_attempts})
        </Text>

        {feedback && !feedback.question_done ? <Text style={[styles.body, { color: colors.danger }]}>{t('game.wrongRetry')}</Text> : null}
        {done ? (
          <View style={{ gap: 4 }}>
            <Text style={[styles.h2, { color: feedback?.correct ? colors.olive : colors.danger }]}>
              {feedback?.correct ? t('game.correct') : t('game.noMoreAttempts')}
            </Text>
            {feedback?.correct_answer ? <Text style={styles.body}>{t('game.correctWas', { answer: feedback.correct_answer })}</Text> : null}
            {explText && explText !== '—' ? <Text style={[styles.muted, rtlText(isRTL)]}>{explText}</Text> : null}
          </View>
        ) : null}
        <ErrorText>{error}</ErrorText>

        {done ? (
          <Button title={feedback?.finished ? t('game.finish') : t('game.next')} onPress={next} />
        ) : (
          <Button title={t('common.validate')} loading={sending} disabled={q.type === 'mcq' ? choice === null : !text.trim()} onPress={submit} />
        )}
      </Card>
    </Screen>
  );
}

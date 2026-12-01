import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

import { studentApi } from './api';
import { LANGS, type LangCode } from './i18n';

export { LANGS, isRtl, type LangCode } from './i18n';

/**
 * Lecture vocale sur l'appareil (expo-speech), dans la langue choisie.
 * Aucune donnée n'est envoyée à un service externe : le téléphone fait la synthèse.
 * On choisit, si elle existe, une voix installée correspondant à la langue.
 */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const voices = useRef<Speech.Voice[]>([]);

  useEffect(() => {
    Speech.getAvailableVoicesAsync()
      .then((v) => (voices.current = v))
      .catch(() => undefined);
    return () => {
      Speech.stop();
    };
  }, []);

  const speak = useCallback(async (text: string, lang: LangCode) => {
    await Speech.stop();
    const target = LANGS.find((l) => l.code === lang)?.voice ?? 'fr-FR';
    const prefix = target.split('-')[0];
    const match =
      voices.current.find((v) => v.language === target) ??
      voices.current.find((v) => v.language?.toLowerCase().startsWith(prefix));
    setSpeaking(true);
    Speech.speak(text.slice(0, Speech.maxSpeechInputLength - 1), {
      language: match?.language ?? target,
      voice: match?.identifier,
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }, []);

  const stop = useCallback(async () => {
    await Speech.stop();
    setSpeaking(false);
  }, []);

  return { speaking, speak, stop };
}

/** Traduction via l'agent IA du backend. Le français est renvoyé tel quel (langue source). */
export async function translateTexts(texts: string[], lang: LangCode): Promise<string[]> {
  if (lang === 'fr' || texts.length === 0) return texts;
  const res = await studentApi.post<{ texts: string[] }>('/play/translate', { texts, target_lang: lang });
  return res.texts;
}

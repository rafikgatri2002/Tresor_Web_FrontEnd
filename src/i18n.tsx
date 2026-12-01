import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager, Modal, Pressable, Text, View } from 'react-native';

import { colors } from './ui';

// Langues proposées dans toute l'application (code interne + code vocal BCP-47 du téléphone).
export const LANGS = [
  { code: 'fr', label: 'Français', flag: '🇫🇷', voice: 'fr-FR' },
  { code: 'en', label: 'English', flag: '🇬🇧', voice: 'en-US' },
  { code: 'ar', label: 'العربية', flag: '🇹🇳', voice: 'ar' },
  { code: 'es', label: 'Español', flag: '🇪🇸', voice: 'es-ES' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪', voice: 'de-DE' },
  { code: 'it', label: 'Italiano', flag: '🇮🇹', voice: 'it-IT' },
] as const;

export type LangCode = (typeof LANGS)[number]['code'];
export const isRtl = (lang: LangCode) => lang === 'ar';
const STORAGE_KEY = 'thugga.lang';

// Dictionnaire de l'interface. Chaque clé est traduite dans les 6 langues ; {var} = variable.
const T: Record<string, Record<LangCode, string>> = {
  'app.name': { fr: 'Trésor de Thugga', en: 'Thugga Treasure', ar: 'كنز دقة', es: 'Tesoro de Thugga', de: 'Schatz von Thugga', it: 'Tesoro di Thugga' },
  'nav.join': { fr: 'Connexion au jeu', en: 'Joining the game', ar: 'الدخول إلى اللعبة', es: 'Acceso al juego', de: 'Spiel beitreten', it: 'Accesso al gioco' },
  'nav.game': { fr: 'Chasse au trésor', en: 'Treasure hunt', ar: 'البحث عن الكنز', es: 'Búsqueda del tesoro', de: 'Schatzsuche', it: 'Caccia al tesoro' },
  'nav.summary': { fr: 'Résumé du cours', en: 'Course summary', ar: 'ملخّص الدرس', es: 'Resumen del curso', de: 'Kurszusammenfassung', it: 'Riassunto del corso' },
  'nav.result': { fr: 'Résultat', en: 'Result', ar: 'النتيجة', es: 'Resultado', de: 'Ergebnis', it: 'Risultato' },

  'common.home': { fr: 'Accueil', en: 'Home', ar: 'الرئيسية', es: 'Inicio', de: 'Startseite', it: 'Home' },
  'common.backHome': { fr: "Retour à l'accueil", en: 'Back to home', ar: 'العودة إلى الرئيسية', es: 'Volver al inicio', de: 'Zurück zur Startseite', it: 'Torna alla home' },
  'common.validate': { fr: 'Valider', en: 'Submit', ar: 'تأكيد', es: 'Enviar', de: 'Bestätigen', it: 'Conferma' },
  'common.loading': { fr: 'Chargement…', en: 'Loading…', ar: '…جارٍ التحميل', es: 'Cargando…', de: 'Wird geladen…', it: 'Caricamento…' },
  'common.chooseLang': { fr: 'Choisir la langue', en: 'Choose language', ar: 'اختر اللغة', es: 'Elegir idioma', de: 'Sprache wählen', it: 'Scegli la lingua' },

  'home.hero.title': { fr: 'Chasse au trésor à Dougga', en: 'Treasure hunt at Dougga', ar: 'البحث عن الكنز في دقة', es: 'Búsqueda del tesoro en Dougga', de: 'Schatzsuche in Dougga', it: 'Caccia al tesoro a Dougga' },
  'home.hero.sub': {
    fr: "Révisez votre cours, répondez aux énigmes et découvrez le trésor caché de l'antique Thugga.",
    en: 'Review your course, solve the riddles and discover the hidden treasure of ancient Thugga.',
    ar: 'راجع درسك، أجب عن الألغاز واكتشف الكنز المخبّأ في دقة الأثرية.',
    es: 'Repasa tu curso, resuelve los enigmas y descubre el tesoro oculto de la antigua Thugga.',
    de: 'Wiederhole deinen Kurs, löse die Rätsel und entdecke den verborgenen Schatz des antiken Thugga.',
    it: 'Ripassa il corso, risolvi gli enigmi e scopri il tesoro nascosto dell’antica Thugga.',
  },
  'home.resume.hello': { fr: 'Bonjour {name}', en: 'Hello {name}', ar: 'مرحبًا {name}', es: 'Hola {name}', de: 'Hallo {name}', it: 'Ciao {name}' },
  'home.resume.finished': { fr: 'Votre partie est terminée.', en: 'Your game is finished.', ar: 'انتهت لعبتك.', es: 'Tu partida ha terminado.', de: 'Dein Spiel ist beendet.', it: 'La tua partita è terminata.' },
  'home.resume.inProgress': { fr: 'Partie en cours : question {index}/{total}.', en: 'Game in progress: question {index}/{total}.', ar: 'لعبة جارية: سؤال {index}/{total}.', es: 'Partida en curso: pregunta {index}/{total}.', de: 'Laufendes Spiel: Frage {index}/{total}.', it: 'Partita in corso: domanda {index}/{total}.' },
  'home.resume.seeResult': { fr: 'Voir mon résultat', en: 'See my result', ar: 'عرض نتيجتي', es: 'Ver mi resultado', de: 'Mein Ergebnis ansehen', it: 'Vedi il mio risultato' },
  'home.resume.resume': { fr: 'Reprendre la partie', en: 'Resume game', ar: 'استئناف اللعبة', es: 'Reanudar la partida', de: 'Spiel fortsetzen', it: 'Riprendi la partita' },
  'home.student.title': { fr: 'Je suis étudiant', en: 'I am a student', ar: 'أنا طالب', es: 'Soy estudiante', de: 'Ich bin Schüler', it: 'Sono uno studente' },
  'home.student.desc': {
    fr: 'Ouvrez le lien personnel reçu de votre enseignant, ou collez-le ici avec votre code. Il ne peut être utilisé qu’une seule fois, sur un seul appareil.',
    en: 'Open the personal link from your teacher, or paste it here with your code. It can be used only once, on a single device.',
    ar: 'افتح الرابط الشخصي الذي أرسله معلّمك، أو ألصقه هنا مع رمزك. يُستعمل مرّة واحدة فقط وعلى جهاز واحد.',
    es: 'Abre el enlace personal de tu profesor, o pégalo aquí con tu código. Solo puede usarse una vez, en un único dispositivo.',
    de: 'Öffne den persönlichen Link deines Lehrers oder füge ihn hier mit deinem Code ein. Er kann nur einmal auf einem Gerät benutzt werden.',
    it: 'Apri il link personale del tuo insegnante o incollalo qui con il codice. Si può usare una sola volta, su un solo dispositivo.',
  },
  'home.student.placeholder': { fr: "Code ou lien d'invitation", en: 'Code or invitation link', ar: 'الرمز أو رابط الدعوة', es: 'Código o enlace de invitación', de: 'Code oder Einladungslink', it: 'Codice o link d’invito' },
  'home.student.start': { fr: "Commencer l'aventure", en: 'Start the adventure', ar: 'ابدأ المغامرة', es: 'Comenzar la aventura', de: 'Das Abenteuer beginnen', it: 'Inizia l’avventura' },
  'home.teacher.title': { fr: 'Je suis enseignant', en: 'I am a teacher', ar: 'أنا معلّم', es: 'Soy profesor', de: 'Ich bin Lehrer', it: 'Sono un insegnante' },
  'home.teacher.desc': { fr: 'Gérez les questions, les apprenants et suivez les résultats.', en: 'Manage questions, learners and track results.', ar: 'أدِر الأسئلة والمتعلّمين وتابع النتائج.', es: 'Gestiona las preguntas, los alumnos y sigue los resultados.', de: 'Verwalte Fragen, Lernende und verfolge die Ergebnisse.', it: 'Gestisci domande, studenti e segui i risultati.' },
  'home.teacher.cta': { fr: 'Espace enseignant', en: 'Teacher area', ar: 'فضاء المعلّم', es: 'Área del profesor', de: 'Lehrerbereich', it: 'Area insegnante' },

  'join.errorTitle': { fr: 'Accès impossible', en: 'Access failed', ar: 'تعذّر الدخول', es: 'Acceso imposible', de: 'Zugang nicht möglich', it: 'Accesso impossibile' },

  'game.progress': { fr: 'Question {index} / {total}', en: 'Question {index} / {total}', ar: 'سؤال {index} / {total}', es: 'Pregunta {index} / {total}', de: 'Frage {index} / {total}', it: 'Domanda {index} / {total}' },
  'game.courseSummary': { fr: '📜 Résumé du cours', en: '📜 Course summary', ar: '📜 ملخّص الدرس', es: '📜 Resumen del curso', de: '📜 Kurszusammenfassung', it: '📜 Riassunto del corso' },
  'game.aiLabel': { fr: 'Agent IA : traduire et écouter', en: 'AI agent: translate and listen', ar: 'الوكيل الذكي: الترجمة والاستماع', es: 'Agente IA: traducir y escuchar', de: 'KI-Agent: übersetzen und anhören', it: 'Agente IA: tradurre e ascoltare' },
  'game.listen': { fr: '🔊 Écouter la question', en: '🔊 Listen to the question', ar: '🔊 استمع إلى السؤال', es: '🔊 Escuchar la pregunta', de: '🔊 Frage anhören', it: '🔊 Ascolta la domanda' },
  'game.stopListen': { fr: '⏹ Arrêter la lecture', en: '⏹ Stop reading', ar: '⏹ إيقاف القراءة', es: '⏹ Detener la lectura', de: '⏹ Vorlesen stoppen', it: '⏹ Ferma la lettura' },
  'game.original': { fr: 'Texte original : {text}', en: 'Original text: {text}', ar: 'النص الأصلي: {text}', es: 'Texto original: {text}', de: 'Originaltext: {text}', it: 'Testo originale: {text}' },
  'game.translating': { fr: 'Traduction en cours…', en: 'Translating…', ar: '…جارٍ الترجمة', es: 'Traduciendo…', de: 'Übersetzung läuft…', it: 'Traduzione in corso…' },
  'game.answerPlaceholder': { fr: 'Votre réponse', en: 'Your answer', ar: 'إجابتك', es: 'Tu respuesta', de: 'Deine Antwort', it: 'La tua risposta' },
  'game.answerHint': { fr: '✍️ La réponse est attendue en français.', en: '✍️ The answer is expected in French.', ar: '✍️ الإجابة مطلوبة بالفرنسية.', es: '✍️ La respuesta se espera en francés.', de: '✍️ Die Antwort wird auf Französisch erwartet.', it: '✍️ La risposta è attesa in francese.' },
  'game.attemptsLeft': { fr: 'Tentatives restantes', en: 'Attempts left', ar: 'المحاولات المتبقية', es: 'Intentos restantes', de: 'Verbleibende Versuche', it: 'Tentativi rimasti' },
  'game.wrongRetry': { fr: "Ce n'est pas la bonne réponse. Réessayez !", en: 'That is not the right answer. Try again!', ar: 'ليست الإجابة الصحيحة. حاول مجدّدًا!', es: '¡No es la respuesta correcta. Inténtalo de nuevo!', de: 'Das ist nicht richtig. Versuch es noch einmal!', it: 'Non è la risposta giusta. Riprova!' },
  'game.correct': { fr: '✅ Bonne réponse !', en: '✅ Correct answer!', ar: '✅ إجابة صحيحة!', es: '✅ ¡Respuesta correcta!', de: '✅ Richtige Antwort!', it: '✅ Risposta corretta!' },
  'game.noMoreAttempts': { fr: '❌ Plus de tentatives', en: '❌ No attempts left', ar: '❌ لا محاولات متبقية', es: '❌ Sin intentos', de: '❌ Keine Versuche mehr', it: '❌ Nessun tentativo' },
  'game.correctWas': { fr: 'La bonne réponse était : {answer}', en: 'The correct answer was: {answer}', ar: 'الإجابة الصحيحة كانت: {answer}', es: 'La respuesta correcta era: {answer}', de: 'Die richtige Antwort war: {answer}', it: 'La risposta corretta era: {answer}' },
  'game.next': { fr: 'Question suivante →', en: 'Next question →', ar: '← السؤال التالي', es: 'Siguiente pregunta →', de: 'Nächste Frage →', it: 'Domanda successiva →' },
  'game.finish': { fr: 'Voir mon résultat 🏆', en: 'See my result 🏆', ar: '🏆 عرض نتيجتي', es: 'Ver mi resultado 🏆', de: 'Mein Ergebnis 🏆', it: 'Vedi il risultato 🏆' },

  'summary.title': { fr: 'Résumé du cours', en: 'Course summary', ar: 'ملخّص الدرس', es: 'Resumen del curso', de: 'Kurszusammenfassung', it: 'Riassunto del corso' },
  'summary.sub': {
    fr: "Généré par l'agent IA à partir du cours de votre enseignant. Révisez avant ou pendant le jeu.",
    en: 'Generated by the AI agent from your teacher’s course. Review before or during the game.',
    ar: 'أنشأه الوكيل الذكي من درس معلّمك. راجع قبل اللعبة أو أثناءها.',
    es: 'Generado por el agente IA a partir del curso de tu profesor. Repasa antes o durante el juego.',
    de: 'Vom KI-Agenten aus dem Kurs deines Lehrers erstellt. Wiederhole vor oder während des Spiels.',
    it: 'Generato dall’agente IA dal corso del tuo insegnante. Ripassa prima o durante il gioco.',
  },
  'summary.listen': { fr: '🔊 Écouter le résumé', en: '🔊 Listen to the summary', ar: '🔊 استمع إلى الملخّص', es: '🔊 Escuchar el resumen', de: '🔊 Zusammenfassung anhören', it: '🔊 Ascolta il riassunto' },

  'result.unlocked': { fr: 'Trésor débloqué !', en: 'Treasure unlocked!', ar: 'فُتح الكنز!', es: '¡Tesoro desbloqueado!', de: 'Schatz freigeschaltet!', it: 'Tesoro sbloccato!' },
  'result.locked': { fr: 'Trésor verrouillé', en: 'Treasure locked', ar: 'الكنز مقفل', es: 'Tesoro bloqueado', de: 'Schatz gesperrt', it: 'Tesoro bloccato' },
  'result.msgUnlocked': { fr: 'Bravo ! {correct}/{total} bonnes réponses ({percent} %). Le trésor est débloqué.', en: 'Well done! {correct}/{total} correct answers ({percent}%). The treasure is unlocked.', ar: 'أحسنت! {correct}/{total} إجابات صحيحة ({percent}٪). الكنز مفتوح.', es: '¡Bravo! {correct}/{total} respuestas correctas ({percent} %). El tesoro está desbloqueado.', de: 'Gut gemacht! {correct}/{total} richtige Antworten ({percent} %). Der Schatz ist frei.', it: 'Bravo! {correct}/{total} risposte corrette ({percent} %). Il tesoro è sbloccato.' },
  'result.msgLocked': { fr: 'Vous avez obtenu {correct}/{total} ({percent} %). Il faut au moins {threshold} % ({required}/{total}) pour débloquer le trésor.', en: 'You scored {correct}/{total} ({percent}%). You need at least {threshold}% ({required}/{total}) to unlock the treasure.', ar: 'حصلت على {correct}/{total} ({percent}٪). تحتاج إلى {threshold}٪ على الأقل ({required}/{total}) لفتح الكنز.', es: 'Has obtenido {correct}/{total} ({percent} %). Necesitas al menos {threshold} % ({required}/{total}) para desbloquear el tesoro.', de: 'Du hast {correct}/{total} ({percent} %) erreicht. Du brauchst mindestens {threshold} % ({required}/{total}), um den Schatz freizuschalten.', it: 'Hai ottenuto {correct}/{total} ({percent} %). Servono almeno {threshold} % ({required}/{total}) per sbloccare il tesoro.' },
  'result.open': { fr: 'Ouvrir le coffre ✨', en: 'Open the chest ✨', ar: '✨ افتح الصندوق', es: 'Abrir el cofre ✨', de: 'Truhe öffnen ✨', it: 'Apri lo scrigno ✨' },
  'result.report': { fr: 'Rapport de partie', en: 'Game report', ar: 'تقرير اللعبة', es: 'Informe de la partida', de: 'Spielbericht', it: 'Rapporto della partita' },
  'result.student': { fr: 'Étudiant', en: 'Student', ar: 'الطالب', es: 'Estudiante', de: 'Schüler', it: 'Studente' },
  'result.stat.questions': { fr: 'Questions', en: 'Questions', ar: 'الأسئلة', es: 'Preguntas', de: 'Fragen', it: 'Domande' },
  'result.stat.correct': { fr: 'Bonnes réponses', en: 'Correct answers', ar: 'إجابات صحيحة', es: 'Respuestas correctas', de: 'Richtige Antworten', it: 'Risposte corrette' },
  'result.stat.incorrect': { fr: 'Mauvaises réponses', en: 'Wrong answers', ar: 'إجابات خاطئة', es: 'Respuestas incorrectas', de: 'Falsche Antworten', it: 'Risposte errate' },
  'result.stat.success': { fr: 'Réussite', en: 'Success', ar: 'نسبة النجاح', es: 'Éxito', de: 'Erfolg', it: 'Riuscita' },
  'result.stat.time': { fr: 'Temps total', en: 'Total time', ar: 'الوقت الكلي', es: 'Tiempo total', de: 'Gesamtzeit', it: 'Tempo totale' },
  'result.stat.treasure': { fr: 'Trésor', en: 'Treasure', ar: 'الكنز', es: 'Tesoro', de: 'Schatz', it: 'Tesoro' },
  'result.status.unlocked': { fr: 'débloqué', en: 'unlocked', ar: 'مفتوح', es: 'desbloqueado', de: 'frei', it: 'sbloccato' },
  'result.status.locked': { fr: 'verrouillé', en: 'locked', ar: 'مقفل', es: 'bloqueado', de: 'gesperrt', it: 'bloccato' },
  'result.condition': {
    fr: 'Condition : au moins {threshold} % de bonnes réponses ({required}/{total}). La participation est unique ; adressez-vous à votre enseignant.',
    en: 'Condition: at least {threshold}% correct ({required}/{total}). Participation is one-time; contact your teacher.',
    ar: 'الشرط: {threshold}٪ على الأقل من الإجابات الصحيحة ({required}/{total}). المشاركة لمرّة واحدة؛ تواصل مع معلّمك.',
    es: 'Condición: al menos {threshold} % de aciertos ({required}/{total}). La participación es única; contacta con tu profesor.',
    de: 'Bedingung: mindestens {threshold} % richtig ({required}/{total}). Die Teilnahme ist einmalig; wende dich an deinen Lehrer.',
    it: 'Condizione: almeno {threshold} % di risposte corrette ({required}/{total}). La partecipazione è unica; contatta il tuo insegnante.',
  },
  'time.min': { fr: 'min', en: 'min', ar: 'د', es: 'min', de: 'Min', it: 'min' },
  'time.sec': { fr: 's', en: 's', ar: 'ث', es: 's', de: 'Sek', it: 's' },
  'time.none': { fr: '—', en: '—', ar: '—', es: '—', de: '—', it: '—' },
};

export type TFunc = (key: keyof typeof T | string, vars?: Record<string, string | number>) => string;

type Ctx = { lang: LangCode; setLang: (l: LangCode) => void; t: TFunc; isRTL: boolean };
const LanguageContext = createContext<Ctx>({ lang: 'fr', setLang: () => {}, t: (k) => String(k), isRTL: false });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('fr');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((l) => {
      if (l && LANGS.some((x) => x.code === l)) setLangState(l as LangCode);
    });
  }, []);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    AsyncStorage.setItem(STORAGE_KEY, l);
  }, []);

  const value = useMemo<Ctx>(() => {
    const t: TFunc = (key, vars) => {
      const entry = T[key as string];
      let s = entry ? entry[lang] ?? entry.fr : (key as string);
      if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
      return s;
    };
    return { lang, setLang, t, isRTL: isRtl(lang) };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => useContext(LanguageContext);

/** Style à appliquer à un texte pour qu'il s'aligne correctement en arabe (droite-à-gauche). */
export const rtlText = (isRTL: boolean) => (isRTL ? ({ writingDirection: 'rtl', textAlign: 'right' } as const) : undefined);

/** Bouton de langue affiché dans l'en-tête de chaque écran : ouvre la liste des langues. */
export function LangButton() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const current = LANGS.find((l) => l.code === lang)!;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityLabel={t('common.chooseLang')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}
      >
        <Text style={{ fontSize: 15 }}>🌐</Text>
        <Text style={{ fontWeight: '700', color: colors.ink }}>{current.code.toUpperCase()}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'center', padding: 28 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink, padding: 12 }}>{t('common.chooseLang')}</Text>
            {LANGS.map((l) => {
              const active = l.code === lang;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => {
                    setLang(l.code);
                    setOpen(false);
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, backgroundColor: active ? '#F9E2D3' : 'transparent' }}
                >
                  <Text style={{ fontSize: 22 }}>{l.flag}</Text>
                  <Text style={{ fontSize: 17, color: colors.ink, fontWeight: active ? '800' : '500', flex: 1 }}>{l.label}</Text>
                  {active ? <Text style={{ color: colors.terracotta, fontWeight: '800' }}>✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// (Optionnel) Avertissement : l'inversion complète de la mise en page en arabe nécessite un
// redémarrage natif ; en Expo Go on aligne seulement les textes (rtlText). Voir I18nManager.
export const rtlSupported = I18nManager.isRTL;

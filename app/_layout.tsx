import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LangButton, LanguageProvider, useLang } from '@/i18n';
import { colors } from '@/ui';

function Navigator() {
  const { t } = useLang();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.stone },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
        headerRight: () => <LangButton />,
      }}
    >
      <Stack.Screen name="index" options={{ title: t('app.name') }} />
      <Stack.Screen name="play/[code]" options={{ title: t('nav.join') }} />
      <Stack.Screen name="play/game" options={{ title: t('nav.game'), headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="play/summary" options={{ title: t('nav.summary') }} />
      <Stack.Screen name="play/result" options={{ title: t('nav.result'), headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="teacher/login" options={{ title: 'Espace enseignant' }} />
      <Stack.Screen name="teacher/index" options={{ title: 'Tableau de bord' }} />
      <Stack.Screen name="teacher/students" options={{ title: 'Apprenants inscrits' }} />
      <Stack.Screen name="teacher/game/[id]/index" options={{ title: 'Jeu' }} />
      <Stack.Screen name="teacher/game/[id]/question" options={{ title: 'Question', presentation: 'modal' }} />
      <Stack.Screen name="teacher/game/[id]/results" options={{ title: 'Résultats' }} />
      <Stack.Screen name="teacher/game/[id]/stats" options={{ title: 'Statistiques' }} />
      <Stack.Screen name="teacher/participation/[pid]" options={{ title: "Réponses de l'apprenant" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <StatusBar style="dark" />
        <Navigator />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

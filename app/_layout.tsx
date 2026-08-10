import { Newsreader_400Regular, Newsreader_500Medium } from '@expo-google-fonts/newsreader';
import { ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { useLiveTheme } from '@/hooks/use-live-theme';
import { OnboardingProvider, useOnboarding } from '@/hooks/use-onboarding';
import { getResumableSession } from '@/lib/drafts';
import { rescheduleAll } from '@/lib/notifications';
import { configurePurchases } from '@/lib/purchases';
import { palette } from '@/theme/tokens';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Newsreader_400Regular, Newsreader_500Medium });

  useEffect(() => {
    configurePurchases();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <OnboardingProvider>
          <RootNavigator fontsLoaded={fontsLoaded} />
        </OnboardingProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Split out from RootLayout so it can read useOnboarding() — the provider
 * has to be above it. Stays on the splash screen (renders null) until
 * both fonts and settings are ready, so the very first frame the user
 * ever sees already shows the right route: no flash of Today before a
 * redirect to onboarding, or vice versa.
 */
function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const theme = useLiveTheme();
  const isEvening = theme === palette.evening;
  const { ready, needsOnboarding } = useOnboarding();
  const router = useRouter();
  const resumeCheckedRef = useRef(false);

  useEffect(() => {
    rescheduleAll();
  }, []);

  useEffect(() => {
    if (fontsLoaded && ready) SplashScreen.hideAsync();
  }, [fontsLoaded, ready]);

  /** Once per launch: if the app was closed mid-session, resume straight into it instead of Today. */
  useEffect(() => {
    if (!fontsLoaded || !ready || needsOnboarding || resumeCheckedRef.current) return;
    resumeCheckedRef.current = true;
    getResumableSession().then((resumable) => {
      if (resumable) router.replace({ pathname: '/session', params: { slot: resumable.slot } });
    });
  }, [fontsLoaded, ready, needsOnboarding, router]);

  if (!fontsLoaded || !ready) return null;

  const navigationTheme = {
    dark: isEvening,
    colors: {
      primary: theme.accent,
      background: theme.bg,
      card: theme.surface,
      text: theme.ink,
      border: theme.line,
      notification: theme.accent,
    },
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' as const },
      medium: { fontFamily: 'System', fontWeight: '500' as const },
      bold: { fontFamily: 'System', fontWeight: '700' as const },
      heavy: { fontFamily: 'System', fontWeight: '800' as const },
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack>
        <Stack.Protected guard={!needsOnboarding}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="day/[day]" options={{ presentation: 'modal', title: 'Day' }} />
          <Stack.Screen name="prayer-add" options={{ presentation: 'modal' }} />
          <Stack.Screen name="prayer-detail" options={{ presentation: 'modal' }} />
          <Stack.Screen name="prayer-walk" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="first-request" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="session"
            options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }}
          />
          <Stack.Screen name="delete-everything" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="paywall"
            options={{ presentation: 'modal', headerShown: false, gestureEnabled: false }}
          />
          <Stack.Screen name="why-is-it-paid" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={needsOnboarding}>
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack.Protected>
      </Stack>
      <StatusBar style={isEvening ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

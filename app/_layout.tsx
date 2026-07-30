import { Newsreader_400Regular, Newsreader_500Medium } from '@expo-google-fonts/newsreader';
import { ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { useLiveTheme } from '@/hooks/use-live-theme';
import { rescheduleAll } from '@/lib/notifications';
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
  const theme = useLiveTheme();
  const isEvening = theme === palette.evening;

  useEffect(() => {
    rescheduleAll();
  }, []);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="day/[day]" options={{ presentation: 'modal', title: 'Day' }} />
            <Stack.Screen name="prayer-add" options={{ presentation: 'modal' }} />
            <Stack.Screen name="prayer-walk" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen
              name="session"
              options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }}
            />
            <Stack.Screen name="delete-everything" options={{ presentation: 'modal' }} />
          </Stack>
          <StatusBar style={isEvening ? 'light' : 'dark'} />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

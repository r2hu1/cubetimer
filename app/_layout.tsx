import '@/global.css';

import { NAV_THEME } from '@/lib/theme';
import { useSessionStore } from '@/store/useSessionStore';
import { ThemeProvider } from 'expo-router/react-navigation';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export default function RootLayout() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const theme = useSessionStore((state) => state.theme);

  React.useEffect(() => {
    setColorScheme(theme);
  }, [theme, setColorScheme]);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            unstable_nativeProps: {
              headerConfig: { experimental_userInterfaceStyle: 'unspecified' },
            },
          }}
        />
        <PortalHost />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

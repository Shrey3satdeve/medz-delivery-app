import React from 'react';
import { StatusBar, LogBox, Text, TextInput, Platform, UIManager } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { theme } from './src/theme';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useFonts as useJakartaFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';

let fontsApplied = false;

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

SplashScreen.preventAutoHideAsync();

// Ignore specific warnings if needed
LogBox.ignoreLogs(['Warning: ...']);

export default function App() {
  const [interLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [jakartaLoaded] = useJakartaFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  React.useEffect(() => {
    if (interLoaded && jakartaLoaded) {
      if (!fontsApplied) {
        const textStyle = { fontFamily: 'PlusJakartaSans_400Regular' };
        const textInputStyle = { fontFamily: 'PlusJakartaSans_400Regular' };
        const AnyText = Text as any;
        const AnyTextInput = TextInput as any;
        AnyText.defaultProps = AnyText.defaultProps || {};
        AnyText.defaultProps.style = [textStyle, AnyText.defaultProps.style].flat();
        AnyTextInput.defaultProps = AnyTextInput.defaultProps || {};
        AnyTextInput.defaultProps.style = [textInputStyle, AnyTextInput.defaultProps.style].flat();
        fontsApplied = true;
      }
      SplashScreen.hideAsync();
    }
  }, [interLoaded, jakartaLoaded]);

  if (!interLoaded || !jakartaLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

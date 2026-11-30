import { useEffect } from 'react';
import { ImageBackground, StatusBar, StyleSheet } from 'react-native';
import { useAppTheme } from '@/src/theme/ThemeProvider';

const SPLASH_IMAGE = require('@/assets/splash.png');

export function SplashScreen() {
  const theme = useAppTheme();

  useEffect(() => {
    StatusBar.setBarStyle('light-content');
    return () => {
      StatusBar.setBarStyle('dark-content');
    };
  }, []);

  return (
    <ImageBackground
      source={SPLASH_IMAGE}
      resizeMode="cover"
      style={[styles.root, { backgroundColor: theme.colors.primary }]}
      accessible
      accessibilityLabel="AccessFlow, Banking without barriers"
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', height: '100%' }
});

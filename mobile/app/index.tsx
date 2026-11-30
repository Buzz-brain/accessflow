import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '@/src/features/auth/context/AuthContext';
import { useOnboarding } from '@/src/hooks/useOnboarding';
import { SplashScreen } from '@/src/screens/SplashScreen';

const MIN_SPLASH_DISPLAY_MS = 2200;

export default function IndexRoute() {
  const { status } = useAuth();
  const { completed } = useOnboarding();
  const [minimumElapsed, setMinimumElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinimumElapsed(true), MIN_SPLASH_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, []);

  if (status === 'bootstrapping' || completed === null || !minimumElapsed) {
    return <SplashScreen />;
  }

  if (!completed) return <Redirect href="/onboarding" />;
  if (status === 'signedIn') return <Redirect href="/home" />;
  return <Redirect href="/login" />;
}

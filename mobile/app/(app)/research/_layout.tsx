import { Redirect, Stack } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/common/AppText';
import { useAuth } from '@/src/features/auth/context/AuthContext';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export default function ResearchLayout() {
  const { user } = useAuth();
  const theme = useAppTheme();

  if (!user || user.role !== 'admin') return <Redirect href="/home" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background }
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="sessions" />
      <Stack.Screen name="mas" />
      <Stack.Screen name="mas/[id]" />
      <Stack.Screen name="sus" />
      <Stack.Screen name="tasks" />
      <Stack.Screen name="export" />
    </Stack>
  );
}

export function ResearchAccessNotice() {
  const theme = useAppTheme();
  return (
    <View style={styles.notice}>
      <ShieldCheck size={20} color={theme.colors.primaryDark} />
      <Text style={{ color: theme.colors.text, fontSize: theme.typography.secondary, flex: 1 }}>
        Authorised researcher access only. Participant data is pseudonymous and role-protected.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 14 }
});

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/common/AppText';
import { Card } from '@/src/components/common/Card';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export function MetricCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const theme = useAppTheme();
  return (
    <Card style={styles.metricCard}>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${label}: ${value}${hint ? `. ${hint}` : ''}`}
      >
        <Text style={[styles.label, { color: theme.colors.textSecondary, fontSize: theme.typography.caption }]}>{label}</Text>
        <Text style={[styles.value, { color: theme.colors.text, fontSize: theme.typography.heading }]}>{value}</Text>
        {hint ? (
          <Text style={[styles.hint, { color: theme.colors.textSecondary, fontSize: theme.typography.caption }]}>{hint}</Text>
        ) : null}
      </View>
    </Card>
  );
}

export function KeyValueRow({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={[styles.rowLabel, { color: theme.colors.textSecondary, fontSize: theme.typography.secondary }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: theme.colors.text, fontSize: theme.typography.body }]}>{value}</Text>
    </View>
  );
}

export function ResearchSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const theme = useAppTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text, fontSize: theme.typography.section }]}>{title}</Text>
      {description ? (
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary, fontSize: theme.typography.body }]}>
          {description}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  metricCard: { flexGrow: 1, minWidth: 140, gap: 6 },
  label: { fontWeight: '600' },
  value: { fontWeight: '700', marginTop: 2 },
  hint: { marginTop: 2 },
  section: { gap: 12 },
  sectionTitle: { fontWeight: '700' },
  sectionDescription: { lineHeight: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, paddingVertical: 8 },
  rowLabel: { flex: 1, fontWeight: '600' },
  rowValue: { flex: 1, textAlign: 'right' }
});

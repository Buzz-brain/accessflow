import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { Download, FileSpreadsheet, FileJson, Share2 } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Screen } from '@/src/components/common/Screen';
import { KeyValueRow, MetricCard, ResearchSection } from '@/src/components/research/ResearchComponents';
import {
  exportCsv,
  exportJson,
  getReport
} from '@/src/features/research/services/research.service';
import {
  formatDuration,
  formatPercent,
  formatScore
} from '@/src/features/research/utils/researchFormat';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { EvaluationReport, ResearchExport } from '@/src/types/models';
import { ResearchAccessNotice } from './_layout';

export default function ResearchExportScreen() {
  const theme = useAppTheme();
  const { announce, announceScreen } = useFeedback();
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [exportData, setExportData] = useState<ResearchExport | null>(null);
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [reportResult, exportResult] = await Promise.all([getReport(), exportJson()]);
      setReport(reportResult ?? null);
      setExportData(exportResult ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load export data.');
    }
  }, []);

  useEffect(() => {
    void load();
    announceScreen('Research export', 'Review the aggregate report and export pseudonymous research records.');
  }, [load, announceScreen]);

  const handleCsv = async () => {
    setBusy(true);
    try {
      const response = await exportCsv();
      setCsv(response);
      announce('CSV export prepared.', { type: 'success' });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to prepare the CSV export.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    if (!csv) return;
    try {
      await Share.share({ message: csv, title: 'AccessFlow research export' });
      announce('Export shared.', { type: 'success' });
    } catch {
      announce('Sharing was not completed.', { type: 'error' });
    }
  };

  const shareJson = async () => {
    if (!exportData) return;
    try {
      await Share.share({ message: JSON.stringify(exportData, null, 2), title: 'AccessFlow research export' });
      announce('JSON export shared.', { type: 'success' });
    } catch {
      announce('Sharing was not completed.', { type: 'error' });
    }
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader title="Export and report" subtitle="Pseudonymous research records" showBack />
        <ResearchAccessNotice />
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

        {report ? (
          <ResearchSection title="Aggregate report">
            <View style={styles.metricRow}>
              <MetricCard label="Participants" value={String(report.participants.count)} />
              <MetricCard label="Sessions" value={String(report.sessions.count)} />
            </View>
            <View style={styles.metricRow}>
              <MetricCard label="Task success" value={formatPercent(report.taskMetrics.taskSuccessRate)} />
              <MetricCard label="SUS score" value={formatScore(report.sus.averageScore)} />
            </View>
            <Card>
              <KeyValueRow label="Overall MAS" value={formatScore(report.mas.overallMAS)} />
              <KeyValueRow label="Average time" value={formatDuration(report.taskMetrics.averageCompletionTimeSeconds)} />
              <KeyValueRow label="SUS submissions" value={String(report.sus.submissionCount)} />
              {report.taskBreakdown.map((item) => (
                <KeyValueRow
                  key={item.taskId}
                  label={item.taskName}
                  value={formatPercent(item.metrics.taskSuccessRate)}
                />
              ))}
            </Card>
          </ResearchSection>
        ) : null}

        <ResearchSection title="Export records" description="Exports include participant codes, timestamps, scores and researcher-recorded notes. They do not include banking credentials.">
          <Card>
            <KeyValueRow label="MAS assessments" value={String(exportData?.masAssessments.length ?? 0)} />
            <KeyValueRow label="Sessions" value={String(exportData?.sessions.length ?? 0)} />
            <KeyValueRow label="Task attempts" value={String(exportData?.taskAttempts.length ?? 0)} />
            <KeyValueRow label="SUS submissions" value={String(exportData?.susSubmissions.length ?? 0)} />
          </Card>
          <View style={styles.actions}>
            <Button label="Prepare CSV" icon={FileSpreadsheet} onPress={() => void handleCsv()} loading={busy} />
            <Button label="Share JSON" icon={FileJson} variant="secondary" onPress={() => void shareJson()} disabled={!exportData} />
            <Button label="Share CSV" icon={Share2} variant="outline" onPress={() => void handleShare()} disabled={!csv} />
            <Button label="Refresh data" icon={Download} variant="ghost" onPress={() => void load()} />
          </View>
        </ResearchSection>

        {csv ? (
          <ResearchSection title="CSV preview">
            <Card>
              <ScrollView nestedScrollEnabled style={styles.csvPreview}>
                <Text selectable style={{ color: theme.colors.text, fontSize: theme.typography.caption }}>
                  {csv.slice(0, 2000)}
                  {csv.length > 2000 ? '\n… preview truncated' : ''}
                </Text>
              </ScrollView>
            </Card>
          </ResearchSection>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  metricRow: { flexDirection: 'row', gap: 12 },
  actions: { gap: 12 },
  csvPreview: { maxHeight: 260 }
});

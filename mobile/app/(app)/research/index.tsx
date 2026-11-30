import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Activity, ClipboardList, Download, Gauge, ListChecks, UsersRound } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Screen } from '@/src/components/common/Screen';
import { KeyValueRow, MetricCard, ResearchSection } from '@/src/components/research/ResearchComponents';
import { getDashboardData } from '@/src/features/research/services/research.service';
import { formatDuration, formatPercent, formatScore } from '@/src/features/research/utils/researchFormat';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { EvaluationReport, EvaluationSessionRecord, MasAssessment, ResearchParticipant, SusSubmission, TaskAttemptRecord } from '@/src/types/models';
import { ResearchAccessNotice } from './_layout';

export default function ResearchDashboardScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const { announceScreen } = useFeedback();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [latestMas, setLatestMas] = useState<MasAssessment | null>(null);
  const [participants, setParticipants] = useState<ResearchParticipant[]>([]);
  const [sessions, setSessions] = useState<EvaluationSessionRecord[]>([]);
  const [attempts, setAttempts] = useState<TaskAttemptRecord[]>([]);
  const [sus, setSus] = useState<SusSubmission[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDashboardData();
      setReport(data.report ?? null);
      setLatestMas(data.latestMas ?? null);
      setParticipants(data.participants ?? []);
      setSessions(data.sessions ?? []);
      setAttempts(data.attempts ?? []);
      setSus(data.sus ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load research data right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    announceScreen('Research dashboard', 'Review authorised evaluation data and open a research workflow.');
  }, [load, announceScreen]);

  const hasData =
    participants.length > 0 ||
    sessions.length > 0 ||
    attempts.length > 0 ||
    sus.length > 0 ||
    Boolean(latestMas?.overallMAS);

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader
          title="Research console"
          subtitle="Authorised researcher workspace"
          showBack
          onBack={() => router.push('/profile')}
        />
        <ResearchAccessNotice />

        {loading ? (
          <Card>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.body }}>Loading research data…</Text>
          </Card>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !hasData ? (
          <EmptyState
            icon={ClipboardList}
            title="No participant evaluations have been recorded yet."
            message="Start a session, record an assessment, or administer the SUS questionnaire to populate the console."
            actionLabel="Start a session"
            onAction={() => router.push('/research/sessions')}
          />
        ) : (
          <>
            <ResearchSection title="Evaluation summary">
              <View style={styles.metricRow}>
                <MetricCard
                  label="Participants"
                  value={String(report?.participants.count ?? participants.length)}
                  hint="Pseudonymous participant codes"
                />
                <MetricCard label="Sessions" value={String(report?.sessions.count ?? sessions.length)} hint="Started evaluation sessions" />
              </View>
              <View style={styles.metricRow}>
                <MetricCard label="Overall MAS" value={formatScore(latestMas?.overallMAS)} hint="Latest completed assessment" />
                <MetricCard label="SUS score" value={formatScore(report?.sus.averageScore)} hint="Average across submissions" />
              </View>
              <View style={styles.metricRow}>
                <MetricCard
                  label="Task success"
                  value={formatPercent(report?.taskMetrics.taskSuccessRate)}
                  hint={`${report?.taskMetrics.successfulAttempts ?? 0} of ${report?.taskMetrics.totalAttempts ?? 0} valid attempts`}
                />
                <MetricCard
                  label="Average time"
                  value={formatDuration(report?.taskMetrics.averageCompletionTimeSeconds)}
                  hint="Successful attempts only"
                />
              </View>
            </ResearchSection>

            <ResearchSection title="Latest assessment">
              <Card>
                {latestMas ? (
                  <>
                    <KeyValueRow label="Assessment" value={latestMas.assessmentName} />
                    <KeyValueRow label="Version" value={latestMas.assessedVersion} />
                    <KeyValueRow label="Status" value={latestMas.assessmentStatus} />
                    <KeyValueRow label="Weakest dimension" value={latestMas.lowestDimension?.name ?? 'Not available'} />
                  </>
                ) : (
                  <KeyValueRow label="MAS" value="No completed assessment yet" />
                )}
              </Card>
            </ResearchSection>

            <ResearchSection title="Workflows">
              <View style={styles.workflowGrid}>
                <Button label="Sessions" icon={UsersRound} onPress={() => router.push('/research/sessions')} />
                <Button label="MAS assessment" icon={Gauge} variant="secondary" onPress={() => router.push('/research/mas')} />
                <Button label="SUS questionnaire" icon={ClipboardList} variant="secondary" onPress={() => router.push('/research/sus')} />
                <Button label="Task evaluation" icon={ListChecks} variant="secondary" onPress={() => router.push('/research/tasks')} />
                <Button label="Export data" icon={Download} variant="outline" onPress={() => router.push('/research/export')} />
                <Button label="View report" icon={Activity} variant="outline" onPress={() => router.push('/research/export')} />
              </View>
            </ResearchSection>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  metricRow: { flexDirection: 'row', gap: 12 },
  workflowGrid: { gap: 12 }
});

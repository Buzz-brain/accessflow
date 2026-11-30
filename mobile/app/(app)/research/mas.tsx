import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Gauge, Plus } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Input } from '@/src/components/forms/Input';
import { Screen } from '@/src/components/common/Screen';
import { KeyValueRow, ResearchSection } from '@/src/components/research/ResearchComponents';
import {
  createMasAssessment,
  getAdminSessions,
  getMasAssessments
} from '@/src/features/research/services/research.service';
import { formatScore } from '@/src/features/research/utils/researchFormat';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { EvaluationSessionRecord, MasAssessment } from '@/src/types/models';
import { ResearchAccessNotice } from './_layout';

export default function ResearchMasScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const { announce, announceScreen } = useFeedback();
  const [assessments, setAssessments] = useState<MasAssessment[]>([]);
  const [sessions, setSessions] = useState<EvaluationSessionRecord[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [assessmentName, setAssessmentName] = useState('');
  const [assessedVersion, setAssessedVersion] = useState('v1.0');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [assessmentResult, sessionResult] = await Promise.all([getMasAssessments(), getAdminSessions()]);
      setAssessments(assessmentResult ?? []);
      setSessions(sessionResult.filter((item: EvaluationSessionRecord) => item.status === 'in_progress'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load MAS assessments.');
    }
  }, []);

  useEffect(() => {
    void load();
    announceScreen('MAS assessment', 'Create an assessment or continue scoring an existing draft.');
  }, [load, announceScreen]);

  const handleCreate = async () => {
    if (!assessmentName.trim() || !assessedVersion.trim()) {
      announce('Enter an assessment name and version before continuing.', { type: 'error' });
      return;
    }
    setBusy(true);
    try {
      const response = await createMasAssessment({
        assessmentName: assessmentName.trim(),
        assessedVersion: assessedVersion.trim(),
        evaluationSessionId: sessionId || undefined
      });
      announce(`Assessment ${response.assessmentName} created.`, { type: 'success' });
      setAssessmentName('');
      await load();
      router.push(`/research/mas/${response.id}`);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to create the assessment.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader title="MAS assessment" subtitle="Multi-criteria accessibility scoring" showBack />
        <ResearchAccessNotice />
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

        <ResearchSection title="Start a new assessment" description="All 25 active criteria must be scored before completion. Untested criteria remain missing and never become a score automatically.">
          <Card>
            <Input label="Assessment name" value={assessmentName} onChangeText={setAssessmentName} placeholder="Usability walkthrough" />
            <Input label="Version" value={assessedVersion} onChangeText={setAssessedVersion} placeholder="v1.0" />
            <Input
              label="Evaluation session"
              description="Optional. Link this assessment to a started participant session."
              value={sessionId}
              onChangeText={setSessionId}
              placeholder="Session ID"
              accessibilityLabel="Evaluation session identifier"
            />
            {sessions.length > 0 ? (
              <View style={styles.sessionList}>
                {sessions.slice(0, 3).map((session) => (
                  <Button
                    key={session.id}
                    label={`Use ${session.participantCode}`}
                    variant={sessionId === session.id ? 'primary' : 'outline'}
                    size="compact"
                    onPress={() => setSessionId(session.id)}
                  />
                ))}
              </View>
            ) : null}
            <Button label="Create assessment" icon={Plus} onPress={() => void handleCreate()} loading={busy} />
          </Card>
        </ResearchSection>

        <ResearchSection title="Assessments">
          {assessments.length === 0 ? (
            <EmptyState icon={Gauge} title="No MAS assessments yet" message="Create an assessment to begin criterion-by-criterion scoring." />
          ) : (
            assessments.map((assessment) => (
              <Card key={assessment.id}>
                <KeyValueRow label="Name" value={assessment.assessmentName} />
                <KeyValueRow label="Version" value={assessment.assessedVersion} />
                <KeyValueRow label="Status" value={assessment.assessmentStatus} />
                <KeyValueRow label="Progress" value={`${assessment.scoredCriteriaCount} of ${assessment.requiredCriteriaCount}`} />
                <KeyValueRow label="MAS" value={formatScore(assessment.overallMAS)} />
                {assessment.participantCode ? <KeyValueRow label="Participant" value={assessment.participantCode} /> : null}
                <View style={styles.cardAction}>
                  <Button
                    label={assessment.assessmentStatus === 'draft' ? 'Continue scoring' : 'View result'}
                    variant="secondary"
                    size="compact"
                    onPress={() => router.push(`/research/mas/${assessment.id}`)}
                  />
                </View>
              </Card>
            ))
          )}
          {assessments.length > 0 ? (
            <Text style={{ color: theme.colors.textSecondary, fontSize: theme.typography.caption }}>
              MAS values come from the backend analysis of stored criterion scores and weight snapshots.
            </Text>
          ) : null}
        </ResearchSection>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  sessionList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cardAction: { marginTop: 12 }
});

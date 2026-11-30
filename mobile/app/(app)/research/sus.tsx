import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ClipboardCheck, Send } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Screen } from '@/src/components/common/Screen';
import { SegmentedControl } from '@/src/components/common/SegmentedControl';
import { KeyValueRow, ResearchSection } from '@/src/components/research/ResearchComponents';
import {
  getAdminSessions,
  getParticipants,
  getSusQuestions,
  submitSus
} from '@/src/features/research/services/research.service';
import { formatScore } from '@/src/features/research/utils/researchFormat';
import { createEmptySusResponses, isSusSubmissionReady } from '@/src/features/research/utils/susForm';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { EvaluationSessionRecord, ResearchParticipant, SusQuestion, SusSubmission } from '@/src/types/models';
import { ResearchAccessNotice } from './_layout';

const SUS_OPTIONS = [
  { label: '1', value: '1', accessibilityLabel: '1, strongly disagree' },
  { label: '2', value: '2', accessibilityLabel: '2, disagree' },
  { label: '3', value: '3', accessibilityLabel: '3, neutral' },
  { label: '4', value: '4', accessibilityLabel: '4, agree' },
  { label: '5', value: '5', accessibilityLabel: '5, strongly agree' }
];

export default function ResearchSusScreen() {
  const theme = useAppTheme();
  const { announce, announceScreen } = useFeedback();
  const [questions, setQuestions] = useState<SusQuestion[]>([]);
  const [participants, setParticipants] = useState<ResearchParticipant[]>([]);
  const [sessions, setSessions] = useState<EvaluationSessionRecord[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [participantId, setParticipantId] = useState('');
  const [responses, setResponses] = useState<(number | null)[]>(createEmptySusResponses);
  const [result, setResult] = useState<SusSubmission | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSession = sessions.find((session) => session.id === sessionId);
  const alreadySubmitted = Boolean(selectedSession?.susSubmissionId);
  const sessionIsActive = !selectedSession || selectedSession.status === 'in_progress';
  const canSubmit = isSusSubmissionReady({
    responses,
    questionCount: questions.length,
    alreadySubmitted: alreadySubmitted || !sessionIsActive,
    hasTarget: Boolean(selectedSession || participantId)
  });

  const load = useCallback(async () => {
    setError(null);
    try {
      const [questionResult, participantResult, sessionResult] = await Promise.all([
        getSusQuestions(),
        getParticipants(),
        getAdminSessions()
      ]);
      setQuestions(questionResult ?? []);
      setParticipants(participantResult ?? []);
      setSessions(sessionResult ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load the SUS questionnaire.');
    }
  }, []);

  useEffect(() => {
    void load();
    announceScreen('SUS questionnaire', 'Select a participant or session, then answer all ten statements.');
  }, [load, announceScreen]);

  const handleSubmit = async () => {
    if (!canSubmit) {
      announce(
        alreadySubmitted || !sessionIsActive
          ? 'This session already has a SUS response or is no longer active.'
          : 'Select a participant or active session and answer all ten statements before submitting.',
        { type: 'error' }
      );
      return;
    }
    setBusy(true);
    try {
      const participant = participants.find((item) => item.id === participantId);
      const response = await submitSus({
        responses,
        participantUserId: selectedSession?.participantUserId ?? participantId,
        participantCode: selectedSession?.participantCode ?? participant?.participantCode,
        evaluationSessionId: selectedSession?.id
      });
      setResult(response);
      setResponses(createEmptySusResponses());
      announce(`SUS response recorded. Score ${formatScore(response.totalSusScore)}.`, { type: 'success' });
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to submit the SUS response.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const selectSession = (id: string) => {
    setSessionId(id);
    setResponses(createEmptySusResponses());
    setError(null);
    const session = sessions.find((item) => item.id === id);
    if (session) {
      setParticipantId('');
      setResult(null);
    }
  };

  const selectParticipant = (id: string) => {
    setParticipantId(id);
    setResponses(createEmptySusResponses());
    setError(null);
    if (id) {
      setSessionId('');
      setResult(null);
    }
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader title="SUS questionnaire" subtitle="System Usability Scale" showBack />
        <ResearchAccessNotice />
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

        <ResearchSection title="Participant">
          <Card>
            {sessions.filter((session) => session.status === 'in_progress').length > 0 ? (
              <SegmentedControl
                label="Active evaluation session"
                options={[
                  { label: 'None', value: '' },
                  ...sessions
                    .filter((session) => session.status === 'in_progress')
                    .map((session) => ({ label: session.participantCode, value: session.id }))
                ]}
                value={sessionId}
                onChange={selectSession}
              />
            ) : null}
            <View style={styles.participantList}>
              {participants.map((participant) => (
                <Button
                  key={participant.id}
                  label={`Use ${participant.participantCode}`}
                  variant={participantId === participant.id ? 'primary' : 'outline'}
                  size="compact"
                  onPress={() => selectParticipant(participant.id)}
                  disabled={Boolean(selectedSession)}
                />
              ))}
            </View>
            {alreadySubmitted || !sessionIsActive ? (
              <Text style={{ color: theme.colors.error, fontSize: theme.typography.secondary }}>
                This session already has a SUS response or is no longer active. Start a new session before administering it again.
              </Text>
            ) : null}
          </Card>
        </ResearchSection>

        {questions.length === 0 ? (
          <EmptyState title="SUS questions unavailable" message="The standard questionnaire could not be loaded." />
        ) : (
          <ResearchSection title="Statements" description="Choose one response for each statement. Scores are calculated by the server, not on this device.">
            {questions.map((question, index) => (
              <Card key={question.order}>
                <Text style={{ color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600' }}>
                  {question.order}. {question.text}
                </Text>
                <SegmentedControl
                  label={`Response for statement ${question.order}`}
                  options={SUS_OPTIONS}
                  value={String(responses[index] ?? '')}
                  onChange={(value) => {
                    const next = [...responses];
                    next[index] = Number(value);
                    setResponses(next);
                  }}
                />
              </Card>
            ))}
          </ResearchSection>
        )}

        <Button
          label="Submit SUS response"
          icon={Send}
          onPress={() => void handleSubmit()}
          loading={busy}
          disabled={!canSubmit}
        />

        {result ? (
          <Card>
            <KeyValueRow label="Participant" value={result.participantCode} />
            <KeyValueRow label="SUS score" value={formatScore(result.totalSusScore)} />
            <KeyValueRow label="Submitted" value={new Date(result.submittedAt).toLocaleString()} />
            <View style={styles.resultIcon}>
              <ClipboardCheck size={24} color={theme.colors.primary} />
            </View>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  participantList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  resultIcon: { marginTop: 8 }
});

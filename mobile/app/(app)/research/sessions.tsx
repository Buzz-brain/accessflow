import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CalendarPlus, CheckCircle2 } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Input } from '@/src/components/forms/Input';
import { Screen } from '@/src/components/common/Screen';
import { KeyValueRow, ResearchSection } from '@/src/components/research/ResearchComponents';
import { useAccessibilityLayer } from '@/src/features/accessibility/hooks/useAccessibilityLayer';
import {
  completeSession,
  getAdminSessions,
  getParticipants,
  startSession
} from '@/src/features/research/services/research.service';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { EvaluationSessionRecord, ResearchParticipant } from '@/src/types/models';
import { ResearchAccessNotice } from './_layout';

export default function ResearchSessionsScreen() {
  const theme = useAppTheme();
  const { touchHitSlop } = useAccessibilityLayer();
  const { announce, announceScreen } = useFeedback();
  const [participants, setParticipants] = useState<ResearchParticipant[]>([]);
  const [sessions, setSessions] = useState<EvaluationSessionRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [participantResult, sessionResult] = await Promise.all([getParticipants(), getAdminSessions()]);
      setParticipants(participantResult ?? []);
      setSessions(sessionResult ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load sessions.');
    }
  }, []);

  useEffect(() => {
    void load();
    announceScreen('Evaluation sessions', 'Select a participant to start a session or complete an existing session.');
  }, [load, announceScreen]);

  const handleStart = async () => {
    const participant = participants.find((item) => item.id === selectedId);
    if (!participant) {
      announce('Select a participant before starting a session.', { type: 'error' });
      return;
    }
    setBusy(true);
    try {
      const response = await startSession({
        participantUserId: participant.id,
        participantCode: participant.hasAssignedCode ? participant.participantCode : undefined,
        notes: notes.trim() || undefined
      });
      announce(`Session started for participant ${response.participantCode}.`, { type: 'success' });
      setSelectedId(null);
      setNotes('');
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to start the session.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async (session: EvaluationSessionRecord) => {
    setBusy(true);
    try {
      await completeSession(session.id, 'Session completed by authorised researcher');
      announce(`Session ${session.participantCode} completed.`, { type: 'success' });
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to complete the session.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader title="Evaluation sessions" subtitle="Start and complete participant sessions" showBack />
        <ResearchAccessNotice />
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

        <ResearchSection title="Select participant" description="Participant codes are pseudonymous. Only authorised researchers can select a participant.">
          {participants.length === 0 ? (
            <EmptyState title="No participants found" message="Participant accounts appear here after registration." />
          ) : (
            <Card>
              {participants.map((participant) => {
                const selected = participant.id === selectedId;
                return (
                  <Pressable
                    key={participant.id}
                    onPress={() => setSelectedId(participant.id)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Participant ${participant.participantCode}`}
                    accessibilityState={{ selected }}
                    hitSlop={{ top: touchHitSlop, bottom: touchHitSlop, left: touchHitSlop, right: touchHitSlop }}
                    style={[
                      styles.participantRow,
                      selected && { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.primary }
                    ]}
                  >
                    <Text style={{ color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '600' }}>
                      {participant.participantCode}
                    </Text>
                    <Text style={{ color: theme.colors.textSecondary, fontSize: theme.typography.caption }}>
                      {participant.hasAssignedCode ? 'Assigned research code' : 'Derived research code'}
                    </Text>
                  </Pressable>
                );
              })}
            </Card>
          )}
          <Input
            label="Session notes"
            description="Optional context for this session. Do not record unnecessary personal details."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
          <Button label="Start session" icon={CalendarPlus} onPress={() => void handleStart()} loading={busy} disabled={!selectedId} />
        </ResearchSection>

        <ResearchSection title="Session history">
          {sessions.length === 0 ? (
            <EmptyState title="No evaluation sessions yet" message="Sessions started for participants will appear here." />
          ) : (
            sessions.map((session) => (
              <Card key={session.id}>
                <KeyValueRow label="Participant" value={session.participantCode} />
                <KeyValueRow label="Status" value={session.status} />
                <KeyValueRow label="Started" value={new Date(session.startedAt).toLocaleString()} />
                <KeyValueRow label="Tasks" value={String(session.taskAttemptIds.length)} />
                {session.notes ? <KeyValueRow label="Notes" value={session.notes} /> : null}
                {session.status === 'in_progress' ? (
                  <View style={styles.cardAction}>
                    <Button
                      label="Complete session"
                      icon={CheckCircle2}
                      variant="secondary"
                      size="compact"
                      onPress={() => void handleComplete(session)}
                      loading={busy}
                    />
                  </View>
                ) : null}
              </Card>
            ))
          )}
        </ResearchSection>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  participantRow: { borderWidth: 1, borderColor: 'transparent', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, gap: 2 },
  cardAction: { marginTop: 12 }
});

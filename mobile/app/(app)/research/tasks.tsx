import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleCheck, CircleX, Clock3, Play, TimerReset } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Input } from '@/src/components/forms/Input';
import { Screen } from '@/src/components/common/Screen';
import { SegmentedControl } from '@/src/components/common/SegmentedControl';
import { Stepper } from '@/src/components/common/Stepper';
import { SwitchRow } from '@/src/components/common/SwitchRow';
import { KeyValueRow, ResearchSection } from '@/src/components/research/ResearchComponents';
import {
  completeTask,
  getAdminSessions,
  getParticipants,
  getResearchTasks,
  startTask
} from '@/src/features/research/services/research.service';
import { formatDuration } from '@/src/features/research/utils/researchFormat';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { EvaluationSessionRecord, EvaluationTask, ResearchParticipant, TaskAttemptRecord } from '@/src/types/models';
import { ResearchAccessNotice } from './_layout';

export default function ResearchTasksScreen() {
  const theme = useAppTheme();
  const { announce, announceScreen } = useFeedback();
  const [tasks, setTasks] = useState<EvaluationTask[]>([]);
  const [participants, setParticipants] = useState<ResearchParticipant[]>([]);
  const [sessions, setSessions] = useState<EvaluationSessionRecord[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [participantId, setParticipantId] = useState('');
  const [taskId, setTaskId] = useState('');
  const [attempt, setAttempt] = useState<TaskAttemptRecord | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [assistanceRequired, setAssistanceRequired] = useState(false);
  const [notes, setNotes] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSession = sessions.find((session) => session.id === sessionId);
  const selectedTask = tasks.find((task) => task.id === taskId);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [taskResult, participantResult, sessionResult] = await Promise.all([
        getResearchTasks(),
        getParticipants(),
        getAdminSessions()
      ]);
      setTasks(taskResult ?? []);
      setParticipants(participantResult ?? []);
      setSessions(sessionResult ?? []);
      if (!taskId && taskResult.length) setTaskId(taskResult[0].id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load evaluation tasks.');
    }
  }, [taskId]);

  useEffect(() => {
    void load();
    announceScreen('Task evaluation', 'Start a task, observe the participant, then record success, failure or abandonment.');
  }, [load, announceScreen]);

  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return undefined;
    const timer = setInterval(() => setElapsedSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [attempt]);

  const resetAttempt = () => {
    setAttempt(null);
    setErrorCount(0);
    setAssistanceRequired(false);
    setNotes('');
    setElapsedSeconds(0);
  };

  const handleStart = async () => {
    if (!taskId || (!selectedSession && !participantId)) {
      announce('Select a participant or session and a task before starting.', { type: 'error' });
      return;
    }
    setBusy(true);
    try {
      const participant = participants.find((item) => item.id === participantId);
      const response = await startTask(taskId, {
        participantUserId: selectedSession?.participantUserId ?? participantId,
        participantCode: selectedSession?.participantCode ?? participant?.participantCode,
        evaluationSessionId: selectedSession?.id
      });
      setAttempt(response);
      setElapsedSeconds(0);
      announce(`Task ${selectedTask?.taskName ?? ''} started.`, { type: 'success' });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to start the task.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async (outcome: 'success' | 'failure' | 'abandoned') => {
    if (!attempt || !taskId) return;
    setBusy(true);
    try {
      const response = await completeTask(taskId, {
        taskEvaluationId: attempt.id,
        participantUserId: selectedSession?.participantUserId ?? participantId,
        participantCode: attempt.participantCode,
        evaluationSessionId: attempt.evaluationSessionId ?? undefined,
        outcome,
        isSuccessful: outcome === 'success',
        errorCount,
        assistanceRequired,
        notes: notes.trim()
      });
      announce(`Task recorded as ${outcome}.`, { type: 'success' });
      setAttempt(response);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to record the task.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader title="Task evaluation" subtitle="Observe and record task outcomes" showBack />
        <ResearchAccessNotice />
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

        <ResearchSection title="Session and task">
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
                onChange={(value) => {
                  setSessionId(value);
                  if (value) setParticipantId('');
                  resetAttempt();
                }}
              />
            ) : null}
            <View style={styles.participantList}>
              {participants.map((participant) => (
                <Button
                  key={participant.id}
                  label={`Use ${participant.participantCode}`}
                  variant={participantId === participant.id ? 'primary' : 'outline'}
                  size="compact"
                  onPress={() => {
                    setParticipantId(participant.id);
                    setSessionId('');
                    resetAttempt();
                  }}
                  disabled={Boolean(selectedSession)}
                />
              ))}
            </View>
            {tasks.length > 0 ? (
              <SegmentedControl
                label="Evaluation task"
                options={tasks.map((task) => ({ label: task.taskCode, value: task.id, accessibilityLabel: task.taskName }))}
                value={taskId}
                onChange={(value) => {
                  setTaskId(value);
                  resetAttempt();
                }}
              />
            ) : (
              <EmptyState title="No tasks available" message="Seed evaluation tasks before running a session." />
            )}
            {selectedTask ? (
              <Text style={{ color: theme.colors.textSecondary, fontSize: theme.typography.secondary }}>
                {selectedTask.description}
              </Text>
            ) : null}
            <Button label="Start task" icon={Play} onPress={() => void handleStart()} loading={busy} disabled={!taskId || Boolean(attempt) || (!selectedSession && !participantId)} />
          </Card>
        </ResearchSection>

        {attempt ? (
          <ResearchSection title="Active attempt">
            <Card>
              <KeyValueRow label="Attempt" value={attempt.id.slice(-8)} />
              <KeyValueRow label="Participant" value={attempt.participantCode} />
              <View accessible accessibilityRole="timer" accessibilityLabel={`Elapsed time ${formatDuration(elapsedSeconds)}`}>
                <KeyValueRow label="Elapsed" value={formatDuration(elapsedSeconds)} />
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: theme.typography.caption, marginTop: 8 }}>
                The server records the final completion time when the result is saved.
              </Text>
              <View style={styles.stepperRow}>
                <Stepper
                  label="Error count"
                  value={errorCount}
                  displayValue={String(errorCount)}
                  minimum={0}
                  maximum={100}
                  step={1}
                  onChange={setErrorCount}
                />
              </View>
              <SwitchRow
                title="Assistance required"
                description="Record whether the participant needed help from the researcher."
                value={assistanceRequired}
                onChange={setAssistanceRequired}
              />
              <Input label="Observation notes" value={notes} onChangeText={setNotes} multiline numberOfLines={3} />
            </Card>
            <View style={styles.outcomeActions}>
              <Button label="Success" icon={CircleCheck} onPress={() => void handleComplete('success')} loading={busy} disabled={attempt.status !== 'in_progress'} />
              <Button label="Failure" icon={CircleX} variant="destructive" onPress={() => void handleComplete('failure')} loading={busy} disabled={attempt.status !== 'in_progress'} />
              <Button label="Abandoned" icon={TimerReset} variant="outline" onPress={() => void handleComplete('abandoned')} loading={busy} disabled={attempt.status !== 'in_progress'} />
            </View>
            {attempt.status !== 'in_progress' ? (
              <Card>
                <KeyValueRow label="Recorded outcome" value={attempt.outcome ?? attempt.status} />
                <KeyValueRow label="Server time" value={formatDuration(attempt.completionTimeSeconds)} />
                <Button label="Start another attempt" icon={Clock3} variant="secondary" onPress={resetAttempt} />
              </Card>
            ) : null}
          </ResearchSection>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  participantList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  stepperRow: { marginVertical: 12 },
  outcomeActions: { gap: 12 }
});

import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Save } from 'lucide-react-native';
import { Text } from '@/src/components/common/AppText';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Button } from '@/src/components/common/Button';
import { Card } from '@/src/components/common/Card';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Input } from '@/src/components/forms/Input';
import { Screen } from '@/src/components/common/Screen';
import { KeyValueRow, ResearchSection } from '@/src/components/research/ResearchComponents';
import {
  completeMasAssessment,
  getMasAssessment,
  saveMasScores
} from '@/src/features/research/services/research.service';
import {
  formatScore,
  getScoreAnchor,
  parseScoreInput
} from '@/src/features/research/utils/researchFormat';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { MasAssessment } from '@/src/types/models';

interface DraftScore {
  score: string;
  evidence: string;
}

export default function MasAssessmentDetailScreen() {
  const theme = useAppTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const assessmentId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { announce, announceScreen } = useFeedback();
  const [assessment, setAssessment] = useState<MasAssessment | null>(null);
  const [draft, setDraft] = useState<Record<string, DraftScore>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!assessmentId) return;
    setError(null);
    try {
      const response = await getMasAssessment(assessmentId);
      setAssessment(response);
      const next: Record<string, DraftScore> = {};
      for (const score of response.criterionScores) {
        next[score.criterionCode] = { score: String(score.score), evidence: score.evidence };
      }
      setDraft(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load the assessment.');
    }
  }, [assessmentId]);

  useEffect(() => {
    void load();
    announceScreen('Assessment scoring', 'Score each criterion against the documented anchors and record evidence.');
  }, [load, announceScreen]);

  const criteria = useMemo(() => assessment?.criteriaSnapshot ?? [], [assessment?.criteriaSnapshot]);
  const invalidCodes = useMemo(
    () =>
      criteria
        .filter((criterion) => {
          const value = draft[criterion.code];
          return parseScoreInput(value?.score ?? '') === null || !value?.evidence.trim();
        })
        .map((criterion) => criterion.code),
    [criteria, draft]
  );
  const isComplete = assessment?.assessmentStatus === 'completed';
  const filledCount = criteria.length - invalidCodes.length;

  const updateDraft = (code: string, field: keyof DraftScore, value: string) => {
    setDraft((current) => {
      const previous = current[code] ?? { score: '', evidence: '' };
      return { ...current, [code]: { ...previous, [field]: value } };
    });
  };

  const buildPayload = () =>
    criteria
      .filter((criterion) => {
        const value = draft[criterion.code];
        return parseScoreInput(value?.score ?? '') !== null && Boolean(value?.evidence.trim());
      })
      .map((criterion) => ({
        criterionCode: criterion.code,
        score: parseScoreInput(draft[criterion.code]?.score ?? '') as number,
        evidence: String(draft[criterion.code]?.evidence ?? '').trim()
      }));

  const handleSave = async () => {
    if (!assessmentId) return;
    setBusy(true);
    try {
      await saveMasScores(assessmentId, buildPayload());
      announce('Scores saved to the assessment draft.', { type: 'success' });
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to save scores.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async () => {
    if (!assessmentId) return;
    if (invalidCodes.length > 0) {
      announce(`Complete ${invalidCodes.length} criteria with a score and evidence first.`, { type: 'error' });
      return;
    }
    setBusy(true);
    try {
      await saveMasScores(assessmentId, buildPayload());
      const response = await completeMasAssessment(assessmentId);
      announce(`Assessment completed. Overall MAS ${formatScore(response.overallMAS)}.`, { type: 'success' });
      await load();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Unable to complete the assessment.';
      setError(message);
      announce(message, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (!assessmentId) {
    return <ErrorState message="Assessment identifier is missing." />;
  }

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.content}>
        <AppHeader title={assessment?.assessmentName ?? 'MAS assessment'} subtitle={assessment?.assessedVersion ?? ''} showBack />
        {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
        {!assessment ? (
          <Card>
            <Text style={{ color: theme.colors.text, fontSize: theme.typography.body }}>Loading assessment…</Text>
          </Card>
        ) : (
          <>
            <ResearchSection title="Assessment status">
              <Card>
                <KeyValueRow label="Status" value={assessment.assessmentStatus} />
                <KeyValueRow label="Scored criteria" value={`${filledCount} of ${criteria.length}`} />
                <KeyValueRow label="Missing criteria" value={String(invalidCodes.length)} />
                <KeyValueRow label="Overall MAS" value={formatScore(assessment.overallMAS)} />
              </Card>
              {isComplete ? (
                <Card>
                  <Text style={{ color: theme.colors.text, fontSize: theme.typography.section, fontWeight: '700' }}>
                    Completed result
                  </Text>
                  {assessment.dimensionScores.map((dimension) => (
                    <KeyValueRow
                      key={dimension.code}
                      label={`${dimension.code} · ${dimension.name}`}
                      value={formatScore(dimension.score)}
                    />
                  ))}
                </Card>
              ) : null}
            </ResearchSection>

            {!isComplete ? (
              <>
                <ResearchSection
                  title="Documented scoring anchors"
                  description="Evidence is required for every score. Unassessed criteria stay missing and block completion."
                >
                  <Card>
                    {[
                      '0 — No evidence or does not meet the criterion',
                      '25 — Severe gaps; substantial support required',
                      '50 — Partial implementation; some gaps remain',
                      '75 — Mostly implemented; minor gaps remain',
                      '100 — Fully implemented with clear evidence'
                    ].map((anchor) => (
                      <Text key={anchor} style={{ color: theme.colors.text, fontSize: theme.typography.secondary, marginBottom: 6 }}>
                        {anchor}
                      </Text>
                    ))}
                  </Card>
                </ResearchSection>

                <ResearchSection title="Criteria">
                  {criteria.map((criterion) => {
                    const value = draft[criterion.code];
                    const score = parseScoreInput(value?.score ?? '');
                    return (
                      <Card key={criterion.code}>
                        <Text style={{ color: theme.colors.text, fontSize: theme.typography.body, fontWeight: '700' }}>
                          {criterion.code} · {criterion.name}
                        </Text>
                        <Text style={{ color: theme.colors.textSecondary, fontSize: theme.typography.caption, marginTop: 4 }}>
                          {criterion.dimensionCode} dimension · {criterion.assessmentMethod}
                        </Text>
                        <Text style={{ color: theme.colors.text, fontSize: theme.typography.secondary, marginTop: 8 }}>
                          {criterion.assessmentInstructions}
                        </Text>
                        <Input
                          label={`Score for ${criterion.code} (0–100)`}
                          value={value?.score ?? ''}
                          onChangeText={(text) => updateDraft(criterion.code, 'score', text)}
                          keyboardType="numeric"
                          placeholder="0"
                          error={invalidCodes.includes(criterion.code) ? 'Enter a score from 0 to 100' : null}
                        />
                        {score !== null ? (
                          <Text style={{ color: theme.colors.primaryDark, fontSize: theme.typography.caption }}>
                            {getScoreAnchor(score)}
                          </Text>
                        ) : null}
                        <Input
                          label={`Evidence for ${criterion.code}`}
                          value={value?.evidence ?? ''}
                          onChangeText={(text) => updateDraft(criterion.code, 'evidence', text)}
                          multiline
                          numberOfLines={3}
                          placeholder="Describe what was observed"
                        />
                      </Card>
                    );
                  })}
                </ResearchSection>

                <View style={styles.actions}>
                  <Button label="Save draft" icon={Save} variant="secondary" onPress={() => void handleSave()} loading={busy} />
                  <Button
                    label="Complete assessment"
                    icon={CheckCircle2}
                    onPress={() => void handleComplete()}
                    loading={busy}
                    disabled={invalidCodes.length > 0}
                    hint={invalidCodes.length > 0 ? `${invalidCodes.length} criteria still need a score and evidence` : undefined}
                  />
                </View>
              </>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  actions: { gap: 12 }
});

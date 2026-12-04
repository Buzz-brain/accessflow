import { useCallback, useEffect, useState } from 'react';
import { usePreferences } from '@/src/features/accessibility/context/PreferencesContext';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import {
  privacySafeDisplayValue,
  privacySafeLabel,
  privacySafeValue,
  type SensitiveField
} from '@/src/services/privacy/privacyLabels';

export function useSensitiveReveal(scope: string, displayName: string, field: SensitiveField = 'financial') {
  const { privacyProtected, revealedScopes, setScopeRevealed } = usePreferences();
  const { announce } = useFeedback();
  const [manuallyHidden, setManuallyHidden] = useState(false);
  const revealed = privacyProtected ? Boolean(revealedScopes[scope]) : !manuallyHidden;
  const hidden = !revealed;

  useEffect(() => {
    setManuallyHidden(false);
  }, [privacyProtected]);

  const reveal = useCallback(() => {
    if (privacyProtected) setScopeRevealed(scope, true);
    else setManuallyHidden(false);
    announce(`${displayName} revealed.`, { type: 'info', force: true, privacyOverride: true });
  }, [announce, displayName, privacyProtected, scope, setScopeRevealed]);

  const hide = useCallback(() => {
    if (privacyProtected) setScopeRevealed(scope, false);
    else setManuallyHidden(true);
    announce(`${displayName} hidden.`, { type: 'info', force: true, privacyOverride: true });
  }, [announce, displayName, privacyProtected, scope, setScopeRevealed]);

  const toggle = useCallback(() => {
    if (revealed) hide();
    else reveal();
  }, [hide, reveal, revealed]);

  const safeValue = useCallback(
    (value: string, overrideField: SensitiveField = field) =>
      privacySafeValue(value, overrideField, true, revealed),
    [field, revealed]
  );

  const safeDisplayValue = useCallback(
    (value: string, overrideField: SensitiveField = field) =>
      privacySafeDisplayValue(value, overrideField, true, revealed),
    [field, revealed]
  );

  const safeLabel = useCallback(
    (label: string, value: string, overrideField: SensitiveField = field) =>
      privacySafeLabel(label, value, overrideField, true, revealed),
    [field, revealed]
  );

  return { privacyProtected, revealed, hidden, reveal, hide, toggle, safeValue, safeDisplayValue, safeLabel };
}

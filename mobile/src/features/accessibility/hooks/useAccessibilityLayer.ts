import { useMemo } from 'react';
import { usePreferences } from '@/src/features/accessibility/context/PreferencesContext';
import {
  ACCESSIBILITY_PROFILES,
  ACCESSIBILITY_PROFILE_OPTIONS,
  getCriteriaForScreen,
  getMamDimension,
  getTouchHitSlop,
  isSimplifiedGuidance
} from '@/src/features/accessibility/mam/mamAccessibilityRegistry';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import type { AccessibilityMode } from '@/src/types/models';

export function useAccessibilityLayer(screen?: string) {
  const { preferences, loading, privacyProtected, lastError } = usePreferences();
  const feedback = useFeedback();

  return useMemo(
    () => ({
      preferences,
      loading,
      privacyProtected,
      lastError,
      feedback,
      touchHitSlop: getTouchHitSlop(preferences.gestureSensitivity),
      simplifiedNavigation: isSimplifiedGuidance(preferences),
      mam: {
        dimensions: ['P', 'O', 'C', 'S', 'A'].map((code) => getMamDimension(code as 'P' | 'O' | 'C' | 'S' | 'A')),
        criteria: screen ? getCriteriaForScreen(screen) : [],
        profiles: ACCESSIBILITY_PROFILES,
        profileOptions: ACCESSIBILITY_PROFILE_OPTIONS,
        activeProfile: preferences.preferredAccessibilityMode as AccessibilityMode
      }
    }),
    [preferences, loading, privacyProtected, lastError, feedback, screen]
  );
}

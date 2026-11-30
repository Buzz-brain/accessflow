import type { ViewStyle } from 'react-native';
import { Button } from '@/src/components/common/Button';
import { useSensitiveReveal } from '@/src/features/accessibility/hooks/useSensitiveReveal';
import type { SensitiveField } from '@/src/services/privacy/privacyLabels';

export function PrivacyRevealButton({
  scope,
  displayName,
  field = 'financial',
  style
}: {
  scope: string;
  displayName: string;
  field?: SensitiveField;
  style?: ViewStyle;
}) {
  const { privacyProtected, revealed, toggle } = useSensitiveReveal(scope, displayName, field);

  if (!privacyProtected) return null;

  const action = revealed ? 'Hide' : 'Reveal';
  return (
    <Button
      label={`${action} ${displayName.toLowerCase()}`}
      onPress={toggle}
      variant="outline"
      size="compact"
      hint={revealed ? 'Hide protected information again.' : 'Intentionally show protected information.'}
      style={style}
    />
  );
}

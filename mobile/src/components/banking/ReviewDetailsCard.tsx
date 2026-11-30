import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/common/AppText';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import { formatAccountNumber, formatKobo } from '@/src/utils/money';
import { useSensitiveReveal } from '@/src/features/accessibility/hooks/useSensitiveReveal';
import { PrivacyRevealButton } from '@/src/components/accessibility/PrivacyRevealButton';
import type { TransferReview } from '@/src/types/models';

export function ReviewDetailsCard({
  review,
  currency = 'NGN',
  scope = 'transfer-review-details'
}: {
  review: TransferReview;
  currency?: string;
  scope?: string;
}) {
  const theme = useAppTheme();
  const reveal = useSensitiveReveal(scope, 'Review details', 'transactionDetails');
  const feeKobo = review.feeKobo ?? 0;
  const totalDebitKobo = review.totalDebitKobo ?? review.amountKobo;
  const rows = [
    { label: 'You are sending', value: formatKobo(review.amountKobo, currency), field: 'amount' as const, emphasis: true },
    { label: 'To', value: review.recipientName, field: 'recipient' as const, emphasis: false },
    {
      label: 'Account number',
      value: formatAccountNumber(review.recipientAccountNumber),
      field: 'accountNumber' as const,
      emphasis: false
    },
    ...(review.recipientBankName
      ? [{ label: 'Recipient bank', value: review.recipientBankName, field: 'recipient' as const, emphasis: false }]
      : []),
    { label: 'From', value: review.senderName, field: 'recipient' as const, emphasis: false },
    {
      label: 'Your account',
      value: formatAccountNumber(review.senderAccountNumber),
      field: 'accountNumber' as const,
      emphasis: false
    },
    { label: 'Transfer fee', value: formatKobo(feeKobo, currency), field: 'amount' as const, emphasis: false },
    { label: 'Total debit', value: formatKobo(totalDebitKobo, currency), field: 'amount' as const, emphasis: false },
    { label: 'Description', value: review.narration, field: 'narration' as const, emphasis: false },
    { label: 'Reference', value: review.reference, field: 'transactionDetails' as const, emphasis: false }
  ].map((row) => ({ ...row, displayValue: reveal.safeValue(row.value, row.field) }));

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.card,
          paddingHorizontal: 18
        }
      ]}
    >
      {rows.map((row) => (
        <View
          key={row.label}
          accessible
          accessibilityLabel={`${row.label}: ${row.displayValue}`}
          style={[styles.row, row.emphasis && styles.emphasisRow, { borderBottomColor: theme.colors.border }]}
        >
          <Text style={[styles.label, { color: theme.colors.textSecondary, fontSize: theme.typography.secondary }]}>
            {row.label}
          </Text>
          <Text
            style={[
              styles.value,
              {
                color: row.emphasis ? theme.colors.primary : theme.colors.text,
                fontSize: row.emphasis ? theme.typography.heading : theme.typography.body
              },
              row.emphasis && styles.emphasis
            ]}
          >
            {row.displayValue}
          </Text>
        </View>
      ))}
      <PrivacyRevealButton
        scope={scope}
        displayName="Review details"
        field="transactionDetails"
        style={styles.revealButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, paddingVertical: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  emphasisRow: { paddingVertical: 18 },
  label: { flexShrink: 1 },
  value: { fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  emphasis: { fontWeight: '700' },
  revealButton: { marginTop: 8, marginBottom: 6 }
});

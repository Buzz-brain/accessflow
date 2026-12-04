import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/common/AppText';
import { Eye, EyeOff } from 'lucide-react-native';
import { IconButton } from '@/src/components/common/IconButton';
import { useSensitiveReveal } from '@/src/features/accessibility/hooks/useSensitiveReveal';
import { ACCOUNT_REVEAL_SCOPE } from '@/src/services/privacy/privacyScopes';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import { formatAccountNumber, formatKobo } from '@/src/utils/money';

interface BalanceCardProps {
  balanceKobo: number;
  currency: string;
  accountNumber: string;
  bankName: string;
  revealScope?: string;
}

export function BalanceCard({ balanceKobo, currency, accountNumber, bankName, revealScope = ACCOUNT_REVEAL_SCOPE }: BalanceCardProps) {
  const theme = useAppTheme();
  const reveal = useSensitiveReveal(revealScope, 'Account information', 'balance');
  const formattedBalance = formatKobo(balanceKobo, currency);
  const formattedAccount = formatAccountNumber(accountNumber);
  const amount = reveal.safeDisplayValue(formattedBalance, 'balance');
  const protectedAccountNumber = reveal.safeDisplayValue(formattedAccount, 'accountNumber');
  const accessibilityLabel = `${reveal.safeLabel('Available balance', formattedBalance, 'balance')}. ${reveal.safeLabel(
    'Account number',
    formattedAccount,
    'accountNumber'
  )}`;

  return (
    <View
      style={[styles.card, theme.shadows.raised, { backgroundColor: theme.colors.primary }]}
      accessible
      accessibilityLabel={accessibilityLabel}
    >
      <View style={styles.glowA} />
      <View style={styles.glowB} />
      <View style={styles.top}>
        <View style={styles.copy}>
          <Text style={[styles.eyebrow, { color: theme.colors.textOnPrimary, opacity: 0.8, fontSize: theme.typography.caption }]}>AVAILABLE BALANCE</Text>
          <Text style={[styles.amount, { color: theme.colors.textOnPrimary, fontSize: theme.typography.financialLarge }]}>{amount}</Text>
        </View>
        {reveal.privacyProtected ? (
          <IconButton
            icon={reveal.hidden ? EyeOff : Eye}
            label={reveal.hidden ? 'Show account information' : 'Hide account information'}
            hint={reveal.hidden ? 'Show your balance and account number.' : 'Hide your balance and account number.'}
            onPress={reveal.toggle}
            variant="transparent"
            size={40}
            color={theme.colors.textOnPrimary}
          />
        ) : null}
      </View>
      <View style={styles.footer}>
        <View style={styles.accountChip}>
          <View style={styles.chipDot} />
          <Text style={[styles.accountNumber, { color: theme.colors.textOnPrimary, fontSize: theme.typography.secondary }]}>{protectedAccountNumber}</Text>
        </View>
        <Text style={[styles.bankName, { color: theme.colors.textOnPrimary, opacity: 0.8, fontSize: theme.typography.secondary }]}>{bankName}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 150,
    borderRadius: 20,
    padding: 20,
    overflow: 'hidden',
    justifyContent: 'space-between'
  },
  glowA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -120,
    right: -50
  },
  glowB: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(43,196,138,0.22)',
    bottom: -110,
    left: -40
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 2 },
  copy: { flex: 1, paddingRight: 12 },
  eyebrow: { color: 'rgba(255,255,255,0.72)', fontWeight: '600', letterSpacing: 1.2 },
  amount: { color: '#FFFFFF', fontWeight: '700', letterSpacing: -0.8, marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 2, gap: 10 },
  accountChip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#5BFFC1' },
  accountNumber: { color: '#FFFFFF', fontWeight: '600', letterSpacing: 0.5 },
  bankName: { color: 'rgba(255,255,255,0.74)', flexShrink: 1, textAlign: 'right' }
});

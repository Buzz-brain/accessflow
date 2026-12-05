import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/common/AppText';
import { Redirect, useFocusEffect } from 'expo-router';
import { Building2, Copy, CreditCard, Landmark, ShieldCheck, Volume2 } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { Screen } from '@/src/components/common/Screen';
import { AppHeader } from '@/src/components/common/AppHeader';
import { Card } from '@/src/components/common/Card';
import { ErrorState } from '@/src/components/common/ErrorState';
import { Skeleton } from '@/src/components/common/Skeleton';
import { BalanceCard } from '@/src/components/banking/BalanceCard';
import { PrivacyRevealButton } from '@/src/components/accessibility/PrivacyRevealButton';
import { useSensitiveReveal } from '@/src/features/accessibility/hooks/useSensitiveReveal';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import { useAuth } from '@/src/features/auth/context/AuthContext';
import { useFeedback } from '@/src/services/feedback/FeedbackProvider';
import { ACCOUNT_REVEAL_SCOPE } from '@/src/services/privacy/privacyScopes';
import { useToast } from '@/src/components/common/ToastProvider';
import { useScreenGuidance } from '@/src/hooks/useScreenGuidance';
import { SplashScreen } from '@/src/screens/SplashScreen';
import { formatAccountNumber } from '@/src/utils/money';

export default function AccountScreen() {
  const theme = useAppTheme();
  const { status, account, refreshAccount } = useAuth();
  const { announce } = useFeedback();
  const { showToast } = useToast();
  const reveal = useSensitiveReveal(ACCOUNT_REVEAL_SCOPE, 'Account information', 'accountNumber');
  useScreenGuidance('Account details', 'Review your account name, number, bank and balance.', 'Tap a detail to hear it');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      await refreshAccount();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load account details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshAccount]);

  useFocusEffect(
    useCallback(() => {
      if (status === 'signedIn') void load();
    }, [load, status])
  );

  if (status === 'bootstrapping') return <SplashScreen />;
  if (status === 'signedOut') return <Redirect href="/login" />;

  const rows = account
    ? [
        { label: 'Account name', value: account.accountName, field: 'financial' as const, icon: CreditCard },
        {
          label: 'Account number',
          value: formatAccountNumber(account.accountNumber),
          field: 'accountNumber' as const,
          icon: Landmark
        },
        { label: 'Bank', value: account.bankName, field: 'financial' as const, icon: Building2 },
        { label: 'Account type', value: account.accountType, field: 'financial' as const, icon: ShieldCheck },
        { label: 'Currency', value: account.currency, field: 'financial' as const, icon: CreditCard }
      ].map((row) => ({ ...row, displayValue: reveal.safeDisplayValue(row.value, row.field) }))
    : [];

  const copyAccountNumber = async () => {
    if (!account?.accountNumber) return;
    await Clipboard.setStringAsync(account.accountNumber);
    announce('Account number copied.', { type: 'success', force: true });
    showToast('Account number copied.', 'success');
  };

  return (
    <Screen scroll={false} edges={['top']} style={{ backgroundColor: theme.colors.background }}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={theme.colors.primary} />
        }
      >
        <AppHeader title="Account" subtitle="Your AccessFlow account details" showBack />
        {loading && !account ? (
          <View style={styles.skeletonStack}>
            <Skeleton height={188} radius={28} />
            <Skeleton height={260} radius={20} />
          </View>
        ) : error && !account ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : account ? (
          <>
            <View style={styles.section}>
              <BalanceCard
                balanceKobo={account.balanceKobo}
                currency={account.currency}
                accountNumber={account.accountNumber}
                bankName={account.bankName}
                revealScope={ACCOUNT_REVEAL_SCOPE}
              />
            </View>

            <View style={styles.section}>
              <Card padded={false} style={styles.details}>
                {rows.map((row, index) => (
                  <Pressable
                    key={row.label}
                    accessibilityRole="button"
                    accessibilityLabel={`${row.label}: ${row.displayValue}`}
                    onPress={() =>
                      announce(`${row.label}: ${row.displayValue}`, {
                        sensitive: true,
                        privacyFallback: 'Account details are hidden for privacy.',
                        privacyOverride: reveal.revealed,
                        force: true
                      })
                    }
                    style={[
                      styles.row,
                      index === rows.length - 1 && styles.lastRow,
                      { borderBottomColor: theme.colors.border }
                    ]}
                  >
                    <View style={[styles.iconWrap, { backgroundColor: theme.colors.primaryLight }]}>
                      <row.icon size={18} color={theme.colors.primary} />
                    </View>
                    <View style={styles.rowCopy}>
                      <Text style={[styles.rowLabel, { color: theme.colors.textSecondary, fontSize: theme.typography.secondary }]}>
                        {row.label}
                      </Text>
                      <Text style={[styles.rowValue, { color: theme.colors.text, fontSize: theme.typography.body }]}>
                        {row.displayValue}
                      </Text>
                    </View>
                    <Volume2 size={18} color={theme.colors.primary} />
                  </Pressable>
                ))}
              </Card>
              <PrivacyRevealButton
                scope={ACCOUNT_REVEAL_SCOPE}
                displayName="Account information"
                field="accountNumber"
                style={styles.revealButton}
              />
              <Pressable
                onPress={() => void copyAccountNumber()}
                accessibilityRole="button"
                accessibilityLabel="Copy account number"
                accessibilityHint="Copies your account number to the clipboard"
                style={[styles.copyButton, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}
              >
                <Copy size={18} color={theme.colors.primary} />
                <Text style={[styles.copyText, { color: theme.colors.primary, fontSize: theme.typography.secondary }]}>
                  Copy account number
                </Text>
              </Pressable>
            </View>

            <View style={styles.note}>
              <ShieldCheck size={17} color={theme.colors.primary} />
              <Text style={[styles.noteText, { color: theme.colors.textSecondary, fontSize: theme.typography.secondary }]}>
                This account is part of the AccessFlow research prototype.
              </Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 30, gap: 6 },
  section: { marginTop: 18 },
  skeletonStack: { gap: 16, marginTop: 18 },
  details: { overflow: 'hidden' },
  revealButton: { marginTop: 10 },
  copyButton: { marginTop: 10, minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  copyText: { fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  lastRow: { borderBottomWidth: 0 },
  iconWrap: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1, gap: 4 },
  rowLabel: { fontWeight: '600' },
  rowValue: { fontWeight: '600' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 20, paddingHorizontal: 6 },
  noteText: { flex: 1, lineHeight: 18 }
});

import type { Transaction } from '@/src/types/models';

type DirectionInput = Pick<Transaction, 'direction' | 'transactionType'>;

export function isCreditTransaction(transaction: DirectionInput): boolean {
  return transaction.direction === 'credit' || (!transaction.direction && transaction.transactionType === 'deposit');
}

export function isDebitTransaction(transaction: DirectionInput): boolean {
  return transaction.direction === 'debit' || (!transaction.direction && transaction.transactionType !== 'deposit');
}

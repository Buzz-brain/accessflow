import assert from 'node:assert/strict';
import test from 'node:test';
import { isCreditTransaction, isDebitTransaction } from '../src/utils/transactions.ts';
import type { Transaction } from '../src/types/models.ts';

const transaction = (
  transactionType: Transaction['transactionType'],
  direction?: Transaction['direction']
): Pick<Transaction, 'transactionType' | 'direction'> => ({ transactionType, direction });

test('incoming transfers are credit only', () => {
  const incoming = transaction('transfer', 'credit');
  assert.equal(isCreditTransaction(incoming), true);
  assert.equal(isDebitTransaction(incoming), false);
});

test('outgoing transfers are debit only', () => {
  const outgoing = transaction('transfer', 'debit');
  assert.equal(isCreditTransaction(outgoing), false);
  assert.equal(isDebitTransaction(outgoing), true);
});

test('legacy transactions fall back to their transaction type', () => {
  assert.equal(isCreditTransaction(transaction('deposit')), true);
  assert.equal(isDebitTransaction(transaction('deposit')), false);
  assert.equal(isCreditTransaction(transaction('withdrawal')), false);
  assert.equal(isDebitTransaction(transaction('withdrawal')), true);
});

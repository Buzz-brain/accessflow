const mongoose = require('mongoose');
const { startTestDb, stopTestDb } = require('../helpers/db');
const { User, Account, PhoneAccountMigrationBackup } = require('../../models');
const {
  auditPhoneAccounts,
  runPhoneAccountMigration,
  rollbackPhoneAccountMigration
} = require('../../services/accountMigration.service');

const rawUser = (overrides) => ({
  fullName: 'Migration User',
  email: `migration${Math.random().toString(16).slice(2)}@example.com`,
  passwordHash: 'test-hash',
  role: 'user',
  isActive: true,
  accessibilityPreferences: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
});

describe('Phone/account migration', () => {
  let ids;

  beforeAll(async () => {
    await startTestDb();

    const [a, b, c, d] = [
      new mongoose.Types.ObjectId(),
      new mongoose.Types.ObjectId(),
      new mongoose.Types.ObjectId(),
      new mongoose.Types.ObjectId()
    ];
    ids = { a, b, c, d };

    await User.collection.insertMany([
      rawUser({ _id: a, phoneNumber: '+2348030000001' }),
      rawUser({ _id: b, phoneNumber: '08030000002' }),
      rawUser({ _id: c, phoneNumber: '+2348030000001' }),
      rawUser({ _id: d, phoneNumber: '12345' })
    ]);

    await Account.insertMany([
      {
        userId: a,
        accountNumber: '0200000001',
        accountName: 'Migration User A - AccessFlow Account',
        bankName: 'AccessFlow Bank',
        accountType: 'savings',
        balanceKobo: 123456,
        currency: 'NGN'
      },
      {
        userId: b,
        accountNumber: '0200000002',
        accountName: 'Migration User B - AccessFlow Account',
        bankName: 'AccessFlow Bank',
        accountType: 'savings',
        balanceKobo: 654321,
        currency: 'NGN'
      },
      {
        userId: c,
        accountNumber: '0200000003',
        accountName: 'Migration User C - AccessFlow Account',
        bankName: 'AccessFlow Bank',
        accountType: 'savings',
        balanceKobo: 1000,
        currency: 'NGN'
      },
      {
        userId: d,
        accountNumber: '0200000004',
        accountName: 'Migration User D - AccessFlow Account',
        bankName: 'AccessFlow Bank',
        accountType: 'savings',
        balanceKobo: 2000,
        currency: 'NGN'
      }
    ]);
  });

  afterAll(stopTestDb);

  test('audits duplicates and invalid phones without writing', async () => {
    const { report, plan } = await auditPhoneAccounts();

    expect(report.totalUsers).toBe(4);
    expect(report.duplicatePhones).toHaveLength(1);
    expect(report.missingOrInvalidPhones).toHaveLength(1);
    expect(report.manualReview.length).toBeGreaterThanOrEqual(3);
    expect(plan).toHaveLength(1);
    expect(plan[0].userId).toBe(ids.b.toString());

    const userA = await User.findById(ids.a).lean();
    expect(userA.phoneNumber).toBe('+2348030000001');
  });

  test('refuses to migrate without explicit confirmation', async () => {
    await expect(runPhoneAccountMigration({ dryRun: false, confirm: false })).rejects.toMatchObject({
      code: 'MIGRATION_CONFIRMATION_REQUIRED'
    });
  });

  test('dry run reports changes without writing', async () => {
    const result = await runPhoneAccountMigration({ dryRun: true });
    expect(result.dryRun).toBe(true);
    expect(result.migrated).toBe(0);

    const userA = await User.findById(ids.a).lean();
    expect(userA.phoneNumber).toBe('+2348030000001');
  });

  test('migrates phones and account numbers while preserving balances and non-eligible records', async () => {
    const result = await runPhoneAccountMigration({ dryRun: false, confirm: true });
    expect(result.dryRun).toBe(false);
    expect(result.migrated).toBe(1);

    const [userA, userB, userC, userD] = await Promise.all([
      User.findById(ids.a).lean(),
      User.findById(ids.b).lean(),
      User.findById(ids.c).lean(),
      User.findById(ids.d).lean()
    ]);

    expect(userA.phoneNumber).toBe('+2348030000001');
    expect(userB.phoneNumber).toBe('08030000002');
    expect(userC.phoneNumber).toBe('+2348030000001');
    expect(userD.phoneNumber).toBe('12345');

    const [accountA, accountB, accountC, accountD] = await Promise.all([
      Account.findOne({ userId: ids.a }).lean(),
      Account.findOne({ userId: ids.b }).lean(),
      Account.findOne({ userId: ids.c }).lean(),
      Account.findOne({ userId: ids.d }).lean()
    ]);

    expect(accountA.accountNumber).toBe('0200000001');
    expect(accountB.accountNumber).toBe('8030000002');
    expect(accountC.accountNumber).toBe('0200000003');
    expect(accountD.accountNumber).toBe('0200000004');
    expect(accountA.balanceKobo).toBe(123456);
    expect(accountB.balanceKobo).toBe(654321);

    expect(await PhoneAccountMigrationBackup.countDocuments()).toBe(1);
  });

  test('is idempotent and rollback restores the original values', async () => {
    const secondRun = await runPhoneAccountMigration({ dryRun: false, confirm: true });
    expect(secondRun.migrated).toBe(0);

    const rollback = await rollbackPhoneAccountMigration();
    expect(rollback.restored).toBe(1);

    const [userB] = await Promise.all([User.findById(ids.b).lean()]);
    expect(userB.phoneNumber).toBe('08030000002');

    const accountB = await Account.findOne({ userId: ids.b }).lean();
    expect(accountB.accountNumber).toBe('0200000002');
  });
});

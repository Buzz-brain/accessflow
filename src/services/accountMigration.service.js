const { User, Account, PhoneAccountMigrationBackup } = require('../models');
const { normalizeNigerianPhone } = require('../utils/phone');
const { deriveAccountNumber } = require('../utils/account');
const { withAtomicWork } = require('../utils/transactionSession');

const toId = (value) => (value ? value.toString() : null);

const buildReport = () => ({
  totalUsers: 0,
  totalAccounts: 0,
  eligibleUsers: 0,
  usersNeedingUpdate: 0,
  unchangedUsers: 0,
  phonesToNormalize: [],
  accountNumbersToGenerate: [],
  duplicatePhones: [],
  missingOrInvalidPhones: [],
  usersWithoutAccounts: [],
  accountNumberCollisions: [],
  manualReview: []
});

const collectMigrationPlan = async () => {
  const [users, accounts] = await Promise.all([
    User.find().select('fullName email phoneNumber').lean(),
    Account.find().select('userId accountNumber').lean()
  ]);

  const report = buildReport();
  report.totalUsers = users.length;
  report.totalAccounts = accounts.length;

  const accountByUserId = new Map(accounts.map((account) => [toId(account.userId), account]));
  const validPhoneGroups = new Map();

  users.forEach((user) => {
    const normalized = normalizeNigerianPhone(user.phoneNumber);
    if (!normalized) {
      report.missingOrInvalidPhones.push({
        userId: toId(user._id),
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber ?? null
      });
      report.manualReview.push({
        userId: toId(user._id),
        reason: 'Phone number is missing or is not a valid Nigerian mobile number'
      });
      return;
    }

    if (!validPhoneGroups.has(normalized)) validPhoneGroups.set(normalized, []);
    validPhoneGroups.get(normalized).push({ user, normalized });
  });

  const duplicatePhoneUsers = new Set();
  validPhoneGroups.forEach((entries, phoneNumber) => {
    if (entries.length > 1) {
      report.duplicatePhones.push({
        phoneNumber,
        userIds: entries.map(({ user }) => toId(user._id))
      });
      entries.forEach(({ user }) => {
        duplicatePhoneUsers.add(toId(user._id));
        report.manualReview.push({
          userId: toId(user._id),
          reason: `Phone number ${phoneNumber} is shared by more than one user`
        });
      });
    }
  });

  const candidates = [];

  validPhoneGroups.forEach((entries, normalized) => {
    if (entries.length !== 1) return;
    const { user } = entries[0];
    const userId = toId(user._id);
    if (duplicatePhoneUsers.has(userId)) return;

    const account = accountByUserId.get(userId);
    if (!account) {
      report.usersWithoutAccounts.push({ userId, fullName: user.fullName, email: user.email });
      report.manualReview.push({ userId, reason: 'User has no linked bank account to migrate' });
      return;
    }

    let newAccountNumber;
    try {
      newAccountNumber = deriveAccountNumber(normalized);
    } catch (error) {
      report.manualReview.push({ userId, reason: error.message });
      return;
    }

    candidates.push({
      userId,
      accountId: toId(account._id),
      fullName: user.fullName,
      email: user.email,
      oldPhoneNumber: user.phoneNumber,
      newPhoneNumber: normalized,
      phoneChanged: user.phoneNumber !== normalized,
      oldAccountNumber: account.accountNumber,
      newAccountNumber,
      accountChanged: account.accountNumber !== newAccountNumber
    });
  });

  // Check whether a planned account number would collide with another account
  // (planned or already present). Existing, non-planned accounts keep their number.
  const candidateByUserId = new Map(candidates.map((item) => [item.userId, item]));
  const targetGroups = new Map();

  accounts.forEach((account) => {
    const userId = toId(account.userId);
    const target = candidateByUserId.get(userId)?.newAccountNumber ?? account.accountNumber;
    if (!targetGroups.has(target)) targetGroups.set(target, []);
    targetGroups.get(target).push(userId);
  });

  const collidedUserIds = new Set();
  targetGroups.forEach((userIds, accountNumber) => {
    if (userIds.length > 1) {
      report.accountNumberCollisions.push({ accountNumber, userIds });
      report.manualReview.push({
        userIds,
        reason: `Account number ${accountNumber} would be duplicated after migration`
      });
      userIds.forEach((userId) => collidedUserIds.add(userId));
    }
  });

  const plan = candidates.filter((item) => {
    if (collidedUserIds.has(item.userId)) return false;
    return item.phoneChanged || item.accountChanged;
  });

  report.eligibleUsers = candidates.length;
  report.usersNeedingUpdate = plan.length;
  report.unchangedUsers = candidates.length - plan.length;

  report.phonesToNormalize = plan
    .filter((item) => item.phoneChanged)
    .map((item) => ({ userId: item.userId, from: item.oldPhoneNumber, to: item.newPhoneNumber }));

  report.accountNumbersToGenerate = plan
    .filter((item) => item.accountChanged)
    .map((item) => ({
      userId: item.userId,
      from: item.oldAccountNumber,
      to: item.newAccountNumber
    }));

  return { report, plan };
};

const auditPhoneAccounts = async () => {
  const { report, plan } = await collectMigrationPlan();
  return { report, plan };
};

const applyMigration = async (plan) => {
  const migratedAt = new Date();

  return withAtomicWork(async (session) => {
    let migrated = 0;

    for (const item of plan) {
      const backupQuery = PhoneAccountMigrationBackup.findOne({ userId: item.userId });
      if (session) backupQuery.session(session);
      const existingBackup = await backupQuery;

      if (!existingBackup) {
        await new PhoneAccountMigrationBackup({
          userId: item.userId,
          accountId: item.accountId,
          oldPhoneNumber: item.oldPhoneNumber,
          oldAccountNumber: item.oldAccountNumber,
          newPhoneNumber: item.newPhoneNumber,
          newAccountNumber: item.newAccountNumber,
          migratedAt
        }).save({ session });
      }

      await User.updateOne(
        { _id: item.userId },
        { $set: { phoneNumber: item.newPhoneNumber } },
        { session, runValidators: true }
      );

      await Account.updateOne(
        { _id: item.accountId },
        { $set: { accountNumber: item.newAccountNumber } },
        { session, runValidators: true }
      );

      migrated += 1;
    }

    return migrated;
  });
};

const runPhoneAccountMigration = async ({ dryRun = true, confirm = false } = {}) => {
  const { report, plan } = await collectMigrationPlan();

  if (dryRun) return { dryRun: true, migrated: 0, report };

  if (!confirm) {
    const error = new Error('Migration was not run. Re-run with confirmation enabled.');
    error.code = 'MIGRATION_CONFIRMATION_REQUIRED';
    throw error;
  }

  const migrated = await applyMigration(plan);
  return { dryRun: false, migrated, report };
};

const rollbackPhoneAccountMigration = async () => {
  const backups = await PhoneAccountMigrationBackup.find().lean();

  const restored = await withAtomicWork(async (session) => {
    let count = 0;
    for (const backup of backups) {
      await User.updateOne(
        { _id: backup.userId },
        { $set: { phoneNumber: backup.oldPhoneNumber } },
        { session, runValidators: true }
      );
      await Account.updateOne(
        { _id: backup.accountId },
        { $set: { accountNumber: backup.oldAccountNumber } },
        { session, runValidators: true }
      );
      count += 1;
    }
    return count;
  });

  return { restored, backups: backups.length };
};

module.exports = {
  auditPhoneAccounts,
  runPhoneAccountMigration,
  rollbackPhoneAccountMigration
};

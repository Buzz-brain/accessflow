const { connectDB, disconnectDB } = require('../src/config/database');
const { runPhoneAccountMigration } = require('../src/services/accountMigration.service');

const CONFIRM = 'yes';

const main = async () => {
  const execute = process.argv.includes('--execute');
  const confirmed = process.env.CONFIRM_PHONE_ACCOUNT_MIGRATION === CONFIRM;
  const dryRun = !execute;

  await connectDB();

  const result = await runPhoneAccountMigration({ dryRun, confirm: confirmed });

  console.log(JSON.stringify(result, null, 2));

  if (dryRun) {
    console.log('[Migration] Dry run only. No data was modified.');
    console.log(`[Migration] To apply: set CONFIRM_PHONE_ACCOUNT_MIGRATION=${CONFIRM} and pass --execute.`);
  } else {
    console.log(`[Migration] Migrated ${result.migrated} user/account records.`);
  }
};

main()
  .catch((error) => {
    if (error.code === 'MIGRATION_CONFIRMATION_REQUIRED') {
      console.error(
        `[Migration] Set CONFIRM_PHONE_ACCOUNT_MIGRATION=${CONFIRM} and pass --execute to apply the migration.`
      );
    } else {
      console.error('[Migration] failed:', error.message);
    }
    process.exitCode = 1;
  })
  .finally(disconnectDB);

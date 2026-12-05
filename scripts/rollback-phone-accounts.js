const { connectDB, disconnectDB } = require('../src/config/database');
const { rollbackPhoneAccountMigration } = require('../src/services/accountMigration.service');

const CONFIRM = 'yes';

const main = async () => {
  if (process.env.CONFIRM_PHONE_ACCOUNT_ROLLBACK !== CONFIRM) {
    console.error(`Set CONFIRM_PHONE_ACCOUNT_ROLLBACK=${CONFIRM} to restore the original phone and account numbers.`);
    process.exitCode = 1;
    return;
  }

  await connectDB();
  const result = await rollbackPhoneAccountMigration();
  console.log(JSON.stringify(result, null, 2));
  console.log('[Rollback] Original phone and account numbers were restored.');
};

main()
  .catch((error) => {
    console.error('[Rollback] failed:', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);

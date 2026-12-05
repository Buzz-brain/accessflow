const { connectDB, disconnectDB } = require('../src/config/database');
const { auditPhoneAccounts } = require('../src/services/accountMigration.service');

const main = async () => {
  await connectDB();
  const { report, plan } = await auditPhoneAccounts();

  console.log(JSON.stringify({ dryRun: true, usersNeedingUpdate: plan.length, report }, null, 2));
  console.log('[Audit] No data was modified.');
};

main()
  .catch((error) => {
    console.error('[Audit] failed:', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);

const mongoose = require('mongoose');

const CONFIRM = 'RESET_DB';

const main = async () => {
  if (process.env.CONFIRM_DB_RESET !== CONFIRM) {
    throw new Error(`Refusing to reset database. Set CONFIRM_DB_RESET=${CONFIRM}.`);
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is required');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const name = mongoose.connection.name;
  console.log(`[Reset] connected to ${name}`);
  await mongoose.connection.dropDatabase();
  console.log(`[Reset] dropped ${name}`);
  await mongoose.disconnect();
};

main().catch((error) => {
  console.error('[Reset] failed:', error.message);
  process.exitCode = 1;
});

const mongoose = require('mongoose');

const phoneAccountMigrationBackupSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    oldPhoneNumber: { type: String, required: true },
    oldAccountNumber: { type: String, required: true },
    newPhoneNumber: { type: String, required: true },
    newAccountNumber: { type: String, required: true },
    migratedAt: { type: Date, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('PhoneAccountMigrationBackup', phoneAccountMigrationBackupSchema);

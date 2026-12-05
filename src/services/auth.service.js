const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, Account, AccessibilityPreferences } = require('../models');
const env = require('../config/env');
const {
  ROLES,
  DEFAULT_BANK_NAME,
  DEFAULT_ACCOUNT_NAME_SUFFIX,
  DEFAULT_ACCOUNT_TYPE,
  DEMO_STARTING_BALANCE_KOBO,
  DEFAULT_CURRENCY
} = require('../constants');
const ApiError = require('../utils/ApiError');
const { deriveAccountNumber } = require('../utils/account');
const { isValidNigerianPhone, normalizeNigerianPhone } = require('../utils/phone');
const { withAtomicWork } = require('../utils/transactionSession');
const { successFeedback } = require('../utils/response');
const { formatKobo } = require('../utils/money');

// Login supports Nigerian phone numbers and usernames only.

const createBankAccount = async (user, session) => {
  const account = await new Account({
    userId: user._id,
    accountNumber: deriveAccountNumber(user.phoneNumber),
    accountName: `${user.fullName} - ${DEFAULT_ACCOUNT_NAME_SUFFIX}`,
    bankName: DEFAULT_BANK_NAME,
    accountType: DEFAULT_ACCOUNT_TYPE,
    balanceKobo: DEMO_STARTING_BALANCE_KOBO,
    currency: DEFAULT_CURRENCY
  }).save({ session });

  return account;
};

const conflictForDuplicateKey = (error) => {
  const field = Object.keys(error.keyPattern || {})[0];
  if (field === 'phoneNumber') return ApiError.conflict('An account with this phone number already exists', 'DUPLICATE_PHONE');
  if (field === 'username') return ApiError.conflict('This username is already taken', 'DUPLICATE_USERNAME');
  return ApiError.conflict('An account with this email already exists', 'DUPLICATE_EMAIL');
};

const register = async ({ fullName, email, phoneNumber, username, password, transactionPin }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = normalizeNigerianPhone(phoneNumber);
  const normalizedUsername = typeof username === 'string' && username.trim() ? username.trim().toLowerCase() : null;

  if (!normalizedPhone || !isValidNigerianPhone(normalizedPhone)) {
    throw ApiError.badRequest('phoneNumber must be a valid Nigerian mobile number', 'INVALID_PHONE_NUMBER');
  }

  if (await User.exists({ email: normalizedEmail })) {
    throw ApiError.conflict('An account with this email already exists', 'DUPLICATE_EMAIL');
  }
  if (await User.exists({ phoneNumber: normalizedPhone })) {
    throw ApiError.conflict('An account with this phone number already exists', 'DUPLICATE_PHONE');
  }
  if (normalizedUsername && (await User.exists({ username: normalizedUsername }))) {
    throw ApiError.conflict('This username is already taken', 'DUPLICATE_USERNAME');
  }

  const [passwordHash, transactionPinHash] = await Promise.all([
    bcrypt.hash(password, env.bcryptRounds),
    bcrypt.hash(transactionPin, env.bcryptRounds)
  ]);

  let user;
  let account;

  try {
    await withAtomicWork(async (session) => {
      user = await new User({
        fullName: fullName.trim(),
        email: normalizedEmail,
        phoneNumber: normalizedPhone,
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        passwordHash,
        transactionPinHash,
        role: ROLES.USER,
        isActive: true
      }).save({ session });

      const preferences = await new AccessibilityPreferences({ userId: user._id }).save({ session });
      user.accessibilityPreferences = preferences._id;
      await user.save({ session });

      account = await createBankAccount(user, session);
    });
  } catch (error) {
    if (user?._id) {
      await Promise.allSettled([
        Account.deleteMany({ userId: user._id }),
        AccessibilityPreferences.deleteMany({ userId: user._id }),
        User.deleteOne({ _id: user._id })
      ]);
    }
    if (error.code === 11000) throw conflictForDuplicateKey(error);
    throw error;
  }

  return {
    user: user.toSafeObject(),
    account: account.toClientObject(),
    preferences: { voiceGuidanceEnabled: true, financialAnnouncementsEnabled: true, privacyMode: false }
  };
};

const findLoginUser = async (identifier) => {
  if (typeof identifier !== 'string' || !identifier.trim()) return null;

  const trimmed = identifier.trim();

  const normalizedPhone = normalizeNigerianPhone(trimmed);
  if (normalizedPhone) {
    return User.findOne({ phoneNumber: normalizedPhone }).select('+passwordHash');
  }

  return User.findOne({ username: trimmed.toLowerCase() }).select('+passwordHash');
};

const login = async ({ identifier, password }) => {
  const user = await findLoginUser(identifier);

  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    throw ApiError.unauthorized('Invalid login details', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const account = await Account.findOne({ userId: user._id });
  if (!account) throw new ApiError(500, 'No bank account is linked to this user', 'CONFIGURATION_ERROR');

  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    token,
    user: user.toSafeObject(),
    account: account.toClientObject(),
    accessibilityFeedback: successFeedback(`Welcome ${user.fullName}. You are signed in.`)
  };
};

const setTransactionPin = async (userId, { password, transactionPin }) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found');

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw ApiError.unauthorized('Incorrect password', 'INVALID_CREDENTIALS');
  }

  user.transactionPinHash = await bcrypt.hash(transactionPin, env.bcryptRounds);
  await user.save();

  return successFeedback('Transaction PIN updated successfully.');
};

const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized('Account not found');

  const account = await Account.findOne({ userId });
  if (!account) throw new ApiError(500, 'No bank account is linked to this user', 'CONFIGURATION_ERROR');

  return { user: user.toSafeObject(), account: account.toClientObject() };
};

const listUsers = async () => {
  const users = await User.find().sort({ createdAt: -1 });
  return users.map((user) => user.toSafeObject());
};

const setUserActive = async (id, isActive) => {
  const user = await User.findByIdAndUpdate(id, { $set: { isActive } }, { new: true, runValidators: true });
  if (!user) throw ApiError.notFound('User not found');
  return user.toSafeObject();
};

const registrationFeedback = (fullName, account) =>
  successFeedback(
    `Registration complete. Welcome ${fullName}. Your AccessFlow account ${account.accountNumber} has a starting balance of ${formatKobo(account.balanceKobo, account.currency)}.`,
    { priority: 'high' }
  );

module.exports = {
  register,
  login,
  getMe,
  setTransactionPin,
  listUsers,
  setUserActive,
  registrationFeedback
};

const request = require('supertest');
const app = require('../../app');
const bcrypt = require('bcrypt');
const { User, AccessibilityPreferences, Account } = require('../../models');
const env = require('../../config/env');
const { deriveAccountNumber } = require('../../utils/account');
const { DEFAULT_BANK_NAME, DEFAULT_ACCOUNT_TYPE, DEFAULT_CURRENCY, DEMO_STARTING_BALANCE_KOBO } = require('../../constants');

const password = 'Test@12345';
const transactionPin = '4321';
let phoneSequence = 0;

const nextPhone = () => {
  phoneSequence += 1;
  return `080${String(phoneSequence).padStart(8, '0')}`;
};

const register = async (overrides = {}) => {
  const payload = {
    fullName: 'Test User',
    email: `user${Date.now()}${Math.random().toString(16).slice(2)}@example.com`,
    phoneNumber: nextPhone(),
    password,
    transactionPin,
    ...overrides
  };

  const response = await request(app).post('/api/v1/auth/register').send(payload);
  expect(response.status).toBe(201);
  return { ...payload, ...response.body.data, phoneNumber: response.body.data.user.phoneNumber };
};

const login = async (identifier, suppliedPassword = password) => {
  const response = await request(app)
    .post('/api/v1/auth/login')
    .send({ identifier, password: suppliedPassword });
  expect(response.status).toBe(200);
  return response.body.data.token;
};

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

const createAdmin = async () => {
  const email = `admin${Date.now()}${Math.random().toString(16).slice(2)}@example.com`;
  const phoneNumber = nextPhone();
  const user = await User.create({
    fullName: 'Research Administrator',
    email,
    phoneNumber,
    passwordHash: await bcrypt.hash(password, env.bcryptRounds),
    transactionPinHash: await bcrypt.hash(transactionPin, env.bcryptRounds),
    role: 'admin'
  });
  const preferences = await AccessibilityPreferences.create({ userId: user._id });
  user.accessibilityPreferences = preferences._id;
  await user.save();
  await Account.create({
    userId: user._id,
    accountNumber: deriveAccountNumber(phoneNumber),
    accountName: 'Administrator AccessFlow Account',
    bankName: DEFAULT_BANK_NAME,
    accountType: DEFAULT_ACCOUNT_TYPE,
    balanceKobo: DEMO_STARTING_BALANCE_KOBO,
    currency: DEFAULT_CURRENCY
  });
  return { email, password, transactionPin, token: await login(phoneNumber), user };
};

module.exports = { app, request, password, transactionPin, register, login, authHeader, createAdmin, nextPhone };

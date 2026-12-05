const { startTestDb, stopTestDb } = require('../helpers/db');
const { app, request, password, transactionPin, register, login, authHeader, nextPhone } = require('../helpers/api');

describe('Authentication API', () => {
  beforeAll(startTestDb);
  afterAll(stopTestDb);

  test('registers a user, normalises the phone and derives the account number', async () => {
    const user = await register({ fullName: 'Vision Impaired Tester', phoneNumber: '+234 803 555 0101' });

    expect(user.phoneNumber).toBe('08035550101');
    expect(user.account.accountNumber).toBe('8035550101');
    expect(user.account.accountNumber).toMatch(/^\d{10}$/);
    expect(user.account.balance).toBeGreaterThan(0);
    expect(JSON.stringify(user)).not.toContain('passwordHash');
    expect(JSON.stringify(user)).not.toContain('transactionPinHash');
    expect(user.preferences.voiceGuidanceEnabled).toBe(true);
  });

  test('rejects duplicate email registration', async () => {
    const user = await register();
    const response = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate User',
      email: user.email,
      phoneNumber: nextPhone(),
      password,
      transactionPin
    });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('DUPLICATE_EMAIL');
  });

  test('rejects duplicate phone registration', async () => {
    const user = await register();
    const response = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate Phone User',
      email: `duplicate${Date.now()}@example.com`,
      phoneNumber: user.phoneNumber,
      password,
      transactionPin
    });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('DUPLICATE_PHONE');
  });

  test('rejects registration without a valid transaction PIN or phone number', async () => {
    const missingPin = await request(app).post('/api/v1/auth/register').send({
      fullName: 'No Pin User',
      email: `nopin${Date.now()}@example.com`,
      phoneNumber: nextPhone(),
      password
    });
    expect(missingPin.status).toBe(400);
    expect(missingPin.body.code).toBe('VALIDATION_ERROR');

    const invalidPhone = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Bad Phone User',
      email: `badphone${Date.now()}@example.com`,
      phoneNumber: '+44 7700 900123',
      password,
      transactionPin
    });
    expect(invalidPhone.status).toBe(400);
    expect(invalidPhone.body.code).toBe('VALIDATION_ERROR');
  });

  test('logs in by phone number and username and rejects an invalid password', async () => {
    const user = await register({ username: `tester_${Date.now()}` });

    for (const identifier of [user.phoneNumber, user.username, `+234${user.phoneNumber.slice(1)}`]) {
      const success = await request(app).post('/api/v1/auth/login').send({ identifier, password });
      expect(success.status).toBe(200);
      expect(success.body.data.token).toBeDefined();
      expect(success.body.accessibilityFeedback.announce).toBe(true);
      expect(JSON.stringify(success.body)).not.toContain('passwordHash');
    }

    const normalizedPhoneLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: `+234${user.phoneNumber.slice(1)}`, password: 'Wrong@12345' });
    expect(normalizedPhoneLogin.status).toBe(401);
    expect(normalizedPhoneLogin.body.code).toBe('INVALID_CREDENTIALS');
    expect(normalizedPhoneLogin.body.accessibilityFeedback.announce).toBe(true);

    const emailLogin = await request(app).post('/api/v1/auth/login').send({ identifier: user.email, password });
    expect(emailLogin.status).toBe(401);
    expect(emailLogin.body.code).toBe('INVALID_CREDENTIALS');
  });

  test('protects authenticated routes and returns the current user', async () => {
    const user = await register();

    const unauthenticated = await request(app).get('/api/v1/auth/me');
    expect(unauthenticated.status).toBe(401);

    const token = await login(user.phoneNumber);
    const response = await request(app).get('/api/v1/auth/me').set(authHeader(token));
    expect(response.status).toBe(200);
    expect(response.body.data.user.email).toBe(user.email);
  });

  test('allows a signed-in user to set a new transaction PIN with their password', async () => {
    const user = await register();
    const token = await login(user.phoneNumber);

    const wrongPassword = await request(app)
      .post('/api/v1/auth/transaction-pin')
      .set(authHeader(token))
      .send({ password: 'Wrong@12345', transactionPin: '1357' });
    expect(wrongPassword.status).toBe(401);

    const updated = await request(app)
      .post('/api/v1/auth/transaction-pin')
      .set(authHeader(token))
      .send({ password, transactionPin: '1357' });
    expect(updated.status).toBe(200);
    expect(updated.body.accessibilityFeedback.announcement).toMatch(/PIN/i);
  });
});

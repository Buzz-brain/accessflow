const { startTestDb, stopTestDb } = require('../helpers/db');
const { app, request, register, login, authHeader, createAdmin } = require('../helpers/api');
const { seedTasks } = require('../../seeders/seed');

describe('Research session, history and export API', () => {
  let admin;
  let participant;
  let participantToken;
  let otherToken;
  let task;

  beforeAll(async () => {
    await startTestDb();
    await seedTasks();
    admin = await createAdmin();

    participant = await register({ fullName: 'Research Participant' });
    participantToken = await login(participant.phoneNumber);

    const otherUser = await register({ fullName: 'Other Participant' });
    otherToken = await login(otherUser.phoneNumber);

    const { EvaluationTask } = require('../../models');
    task = await EvaluationTask.findOne({ taskCode: 'USER_LOGIN' });
  });

  afterAll(stopTestDb);

  test('publishes standard SUS questions without exposing research data', async () => {
    const response = await request(app).get('/api/v1/evaluation/sus/questions').set(authHeader(participantToken));
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(10);
    expect(response.body.data[0].text).toMatch(/frequently/i);
  });

  test('requires an authorised researcher to create and complete sessions', async () => {
    const denied = await request(app)
      .post('/api/v1/evaluation/sessions')
      .set(authHeader(participantToken))
      .send({ participantUserId: participant.user.id });
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('FORBIDDEN');

    const created = await request(app)
      .post('/api/v1/evaluation/sessions')
      .set(authHeader(admin.token))
      .send({ participantUserId: participant.user.id, participantCode: 'P-SESSION', notes: 'Observed session' });
    expect(created.status).toBe(201);
    expect(created.body.data.participantCode).toBe('P-SESSION');
    expect(created.body.data.status).toBe('in_progress');

    admin.sessionId = created.body.data.id;
  });

  test('links task attempts to a session and records abandonment separately', async () => {
    const forbiddenActor = await request(app)
      .post(`/api/v1/evaluation/tasks/${task._id}/start`)
      .set(authHeader(participantToken))
      .send({ participantUserId: participant.user.id, participantCode: 'P-SESSION' });
    expect(forbiddenActor.status).toBe(403);

    const started = await request(app)
      .post(`/api/v1/evaluation/tasks/${task._id}/start`)
      .set(authHeader(admin.token))
      .send({ participantUserId: participant.user.id, participantCode: 'P-SESSION', evaluationSessionId: admin.sessionId });
    expect(started.status).toBe(201);
    expect(started.body.data.evaluationSessionId).toBe(admin.sessionId);
    expect(started.body.data.researcherUserId).toBe(admin.user.id);
    admin.taskEvaluationId = started.body.data.id;

    const duplicateStart = await request(app)
      .post(`/api/v1/evaluation/tasks/${task._id}/start`)
      .set(authHeader(admin.token))
      .send({ participantUserId: participant.user.id, participantCode: 'P-SESSION', evaluationSessionId: admin.sessionId });
    expect(duplicateStart.status).toBe(409);
    expect(duplicateStart.body.code).toBe('DUPLICATE_TASK_ATTEMPT');

    const completed = await request(app)
      .post(`/api/v1/evaluation/tasks/${task._id}/complete`)
      .set(authHeader(admin.token))
      .send({
        participantUserId: participant.user.id,
        participantCode: 'P-SESSION',
        evaluationSessionId: admin.sessionId,
        taskEvaluationId: started.body.data.id,
        outcome: 'abandoned',
        notes: 'Participant stopped the task'
      });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe('abandoned');
    expect(completed.body.data.outcome).toBe('abandoned');
    expect(completed.body.data.isSuccessful).toBe(false);
  });

  test('rejects task completion against a session owned by another researcher', async () => {
    const otherAdmin = await createAdmin();
    const foreign = await request(app)
      .post('/api/v1/evaluation/sessions')
      .set(authHeader(otherAdmin.token))
      .send({ participantUserId: participant.user.id, participantCode: 'P-SESSION' });
    expect(foreign.status).toBe(201);

    const response = await request(app)
      .post(`/api/v1/evaluation/tasks/${task._id}/complete`)
      .set(authHeader(admin.token))
      .send({
        participantUserId: participant.user.id,
        participantCode: 'P-SESSION',
        evaluationSessionId: foreign.body.data.id,
        taskEvaluationId: admin.taskEvaluationId,
        outcome: 'success',
        isSuccessful: true
      });
    expect(response.status).toBe(403);
    expect(response.body.code).toBe('SESSION_OWNER_MISMATCH');
  });

  test('prevents duplicate SUS submissions inside one session', async () => {
    const responses = [5, 1, 4, 2, 3, 2, 4, 2, 3, 3];
    const first = await request(app)
      .post('/api/v1/evaluation/sus')
      .set(authHeader(admin.token))
      .send({
        participantUserId: participant.user.id,
        participantCode: 'P-SESSION',
        evaluationSessionId: admin.sessionId,
        responses
      });
    expect(first.status).toBe(201);
    expect(first.body.data.evaluationSessionId).toBe(admin.sessionId);
    expect(first.body.data.totalSusScore).toBeGreaterThan(0);

    const duplicate = await request(app)
      .post('/api/v1/evaluation/sus')
      .set(authHeader(admin.token))
      .send({
        participantUserId: participant.user.id,
        participantCode: 'P-SESSION',
        evaluationSessionId: admin.sessionId,
        responses
      });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe('DUPLICATE_SUS_SUBMISSION');
  });

  test('exposes participant history only to its owner and administrators', async () => {
    const ownAttempts = await request(app).get('/api/v1/evaluation/attempts').set(authHeader(participantToken));
    expect(ownAttempts.status).toBe(200);
    expect(ownAttempts.body.data.length).toBeGreaterThan(0);

    const ownSus = await request(app).get('/api/v1/evaluation/sus').set(authHeader(participantToken));
    expect(ownSus.status).toBe(200);
    expect(ownSus.body.data[0].participantCode).toBe('P-SESSION');

    const otherSessions = await request(app).get('/api/v1/evaluation/sessions').set(authHeader(otherToken));
    expect(otherSessions.status).toBe(200);
    expect(otherSessions.body.data).toHaveLength(0);

    const participants = await request(app).get('/api/v1/admin/evaluation/participants').set(authHeader(admin.token));
    expect(participants.status).toBe(200);
    expect(participants.body.data.some((item) => item.participantCode === 'P-SESSION')).toBe(true);
    expect(participants.body.data.every((item) => !Object.prototype.hasOwnProperty.call(item, 'displayName'))).toBe(true);
  });

  test('exports research records as JSON and CSV for administrators only', async () => {
    const denied = await request(app).get('/api/v1/admin/evaluation/export').set(authHeader(otherToken));
    expect(denied.status).toBe(403);

    const json = await request(app).get('/api/v1/admin/evaluation/export').set(authHeader(admin.token));
    expect(json.status).toBe(200);
    expect(json.body.data.sessions.some((item) => item.participantCode === 'P-SESSION')).toBe(true);
    expect(json.body.data.taskAttempts.some((item) => item.outcome === 'abandoned')).toBe(true);
    expect(json.body.data.susSubmissions.length).toBeGreaterThan(0);

    const serialised = JSON.stringify(json.body.data);
    expect(serialised).not.toContain(admin.sessionId);
    expect(serialised).not.toContain(participant.user.id);
    expect(serialised).not.toContain('ownerUserId');
    expect(serialised).not.toContain('researcherUserId');
    expect(serialised).not.toContain('participantUserId');
    expect(serialised).not.toContain('assessorId');

    const csv = await request(app).get('/api/v1/admin/evaluation/export?format=csv').set(authHeader(admin.token));
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text).toContain('recordType');
    expect(csv.text).toContain('susSubmission');
    expect(csv.text).not.toContain('ownerUserId');
    expect(csv.text).not.toContain(admin.sessionId);
  });

  test('completes the session after evaluation data is recorded', async () => {
    const response = await request(app)
      .post(`/api/v1/evaluation/sessions/${admin.sessionId}/complete`)
      .set(authHeader(admin.token))
      .send({ notes: 'Session complete' });
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('completed');
    expect(response.body.data.completedAt).not.toBeNull();
  });
});

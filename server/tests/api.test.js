import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-automated-integration-suite-32ch';

let createApp;
let connectDatabase;
let disconnectDatabase;
let seedDatabase;
let app;
let authToken;
let createdServiceId;
let createdRunbookId;
let createdIncidentId;

describe('OpsPulse MERN API integration tests', () => {
  before(async () => {
    ({ createApp } = await import('../src/app.js'));
    ({ connectDatabase, disconnectDatabase } = await import('../src/config/db.js'));
    ({ seedDatabase } = await import('../src/seed/seedData.js'));
    await connectDatabase({ useMemoryDb: true });
    await seedDatabase({ skipIfPopulated: false });
    app = createApp();
  });

  after(async () => {
    await disconnectDatabase();
  });

  it('GET /api/health reports connected database', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database.state, 'connected');
  });

  it('allows localhost and 127.0.0.1 dev origins and rejects unknown origins with 403', async () => {
    await request(app)
      .get('/api/health')
      .set('Origin', 'http://127.0.0.1:5173')
      .expect(200)
      .expect('access-control-allow-origin', 'http://127.0.0.1:5173');

    await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com')
      .expect(403);
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    await request(app).get('/api/incidents').expect(401);
    await request(app).get('/api/dashboard/summary').expect(401);
    await request(app).get('/api/services').expect(401);
  });

  it('registers a new engineer and blocks duplicate email', async () => {
    const payload = {
      name: 'Test SRE',
      email: 'test.sre@opspulse.dev',
      password: 'Password123!',
      title: 'DevOps Engineer',
    };

    const res = await request(app).post('/api/auth/register').send(payload).expect(201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, payload.email);
    assert.equal(res.body.user.passwordHash, undefined);

    await request(app).post('/api/auth/register').send(payload).expect(409);
  });

  it('logs in seeded demo user and validates /api/auth/me', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@opspulse.dev', password: 'wrong-password' })
      .expect(401);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@opspulse.dev', password: 'DemoPass123!' })
      .expect(200);

    authToken = res.body.token;
    assert.ok(authToken);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    assert.equal(me.body.user.email, 'demo@opspulse.dev');
  });

  it('validates service creation and performs full service lifecycle', async () => {
    // Reject invalid URL
    await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Bad URL Service',
        owner: 'Platform',
        repoUrl: 'javascript:alert(1)',
      })
      .expect(400);

    // Create valid service
    const created = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Search Indexer',
        environment: 'production',
        status: 'operational',
        owner: 'Search Team',
        version: 'v1.4.0',
        repoUrl: 'https://github.com/example/search-indexer',
        description: 'Incremental OpenSearch document indexer.',
      })
      .expect(201);

    createdServiceId = created.body.service.id;
    assert.equal(created.body.service.slug, 'search-indexer');

    // Duplicate service name returns 409
    await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Search Indexer',
        owner: 'Search Team',
      })
      .expect(409);

    // Update service status
    const updated = await request(app)
      .patch(`/api/services/${createdServiceId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'degraded' })
      .expect(200);

    assert.equal(updated.body.service.status, 'degraded');
    assert.equal(updated.body.service.name, 'Search Indexer');
    assert.equal(updated.body.service.environment, 'production');
  });

  it('creates, updates, and queries runbooks with deduplicated tags', async () => {
    const res = await request(app)
      .post('/api/runbooks')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'OpenSearch Shard Recovery',
        category: 'database',
        service: createdServiceId,
        summary: 'Steps to recover unassigned shards after node restart.',
        tags: ['OpenSearch', 'shards', 'opensearch'],
        estimatedMinutes: 20,
        steps: [{ label: 'Inspect cluster health', command: 'curl -s localhost:9200/_cluster/health' }],
      })
      .expect(201);

    createdRunbookId = res.body.runbook.id;
    assert.deepEqual(res.body.runbook.tags, ['opensearch', 'shards']);

    const list = await request(app)
      .get('/api/runbooks?category=database&search=shard')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    assert.ok(list.body.items.some((r) => r.id === createdRunbookId));
  });

  it('runs complete incident workflow, timeline comments, filtering, and deletion guards', async () => {
    // Reject invalid ObjectId
    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Invalid ref',
        summary: 'Should fail validation immediately.',
        severity: 'SEV-2',
        service: 'not-an-object-id',
      })
      .expect(400);

    // Create incident
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Search indexer queue backlog growing',
        summary: 'Consumer lag surpassed 50,000 events after schema reindex.',
        severity: 'SEV-2',
        service: createdServiceId,
        runbook: createdRunbookId,
        assignee: 'Aditya Yande',
      })
      .expect(201);

    createdIncidentId = created.body.incident.id;
    assert.match(created.body.incident.key, /^INC-\d+$/);
    assert.equal(created.body.incident.timeline.length, 1);

    // Cannot delete service while incident references it
    await request(app)
      .delete(`/api/services/${createdServiceId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(409);

    // Filter active SEV-2 incidents
    const filtered = await request(app)
      .get('/api/incidents?status=active&severity=SEV-2&search=backlog')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    assert.equal(filtered.body.items.length, 1);
    assert.equal(filtered.body.items[0].id, createdIncidentId);

    // Add comment to timeline
    const commented = await request(app)
      .post(`/api/incidents/${createdIncidentId}/timeline`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ message: 'Scaled indexer workers from 2 to 6 replicas.' })
      .expect(201);

    assert.equal(commented.body.incident.timeline.length, 2);

    // Resolve incident -> sets resolvedAt and appends audit timeline entry
    const resolved = await request(app)
      .patch(`/api/incidents/${createdIncidentId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        status: 'resolved',
        rootCause: 'Batch flush size too small after mapping change.',
        resolutionNotes: 'Increased bulk batch size and drained backlog.',
      })
      .expect(200);

    assert.equal(resolved.body.incident.status, 'resolved');
    assert.ok(resolved.body.incident.resolvedAt);
    assert.equal(resolved.body.incident.timeline.length, 3);

    // Reopen incident -> clears resolvedAt
    const reopened = await request(app)
      .patch(`/api/incidents/${createdIncidentId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'investigating' })
      .expect(200);

    assert.equal(reopened.body.incident.resolvedAt, null);
  });

  it('returns computed dashboard summary metrics and charts', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    assert.ok(res.body.metrics.totalIncidents >= 7);
    assert.ok(res.body.metrics.totalServices >= 7);
    assert.ok(res.body.metrics.mttrMinutes > 0);
    assert.equal(res.body.charts.incidentsBySeverity.length, 4);
    assert.equal(res.body.charts.incidentsByStatus.length, 4);
    assert.ok(res.body.recentActivity.length > 0);
  });

  it('handles malformed IDs cleanly and cleans up created records', async () => {
    await request(app)
      .get('/api/incidents/invalid-id')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(400);

    await request(app)
      .get('/api/incidents/000000000000000000000000')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(404);

    await request(app)
      .delete(`/api/incidents/${createdIncidentId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    await request(app)
      .delete(`/api/runbooks/${createdRunbookId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    await request(app)
      .delete(`/api/services/${createdServiceId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);
  });
});

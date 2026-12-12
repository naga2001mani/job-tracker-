const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const assert = require('node:assert/strict');

const baseUrl = process.env.API_BASE_URL || 'http://localhost:5001';

async function request(method, path, { token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { response, data };
}

async function main() {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const username = `apitest_${suffix}`;
  const email = `${username}@example.com`;
  const password = 'TestUser!123';
  let userToken;
  let adminToken;
  let userId;
  let applicationId;
  let taskId;

  try {
    const health = await request('GET', '/');
    assert.equal(health.response.status, 200);
    assert.match(String(health.data), /Job Tracker API running/i);

    const registered = await request('POST', '/api/auth/register', {
      body: { name: 'API Test User', username, email, password },
    });
    assert.equal(registered.response.status, 201);
    userToken = registered.data.token;
    userId = registered.data.user.id || registered.data.user._id;
    assert.ok(userToken);
    assert.ok(userId);

    const login = await request('POST', '/api/auth/login', {
      body: { identifier: username, password, portal: 'user' },
    });
    assert.equal(login.response.status, 200);
    assert.ok(login.data.token);

    const adminUsername = (process.env.ADMIN_USERNAME || 'hp').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Nagamani@123';
    const adminLogin = await request('POST', '/api/auth/login', {
      body: { identifier: adminUsername, password: adminPassword, portal: 'admin' },
    });
    assert.equal(adminLogin.response.status, 200);
    adminToken = adminLogin.data.token;
    assert.ok(adminToken);

    const crossPortal = await request('POST', '/api/auth/login', {
      body: { identifier: username, password, portal: 'admin' },
    });
    assert.equal(crossPortal.response.status, 403);

    const createdApplication = await request('POST', '/api/applications', {
      token: userToken,
      body: {
        company: 'API Test Co',
        role: 'Test Engineer',
        status: 'applied',
        location: 'Remote',
      },
    });
    assert.equal(createdApplication.response.status, 201);
    applicationId = createdApplication.data._id;

    const listedApplications = await request('GET', '/api/applications', { token: userToken });
    assert.equal(listedApplications.response.status, 200);
    assert.ok(listedApplications.data.some((item) => item._id === applicationId));

    const updatedApplication = await request('PUT', `/api/applications/${applicationId}`, {
      token: userToken,
      body: { status: 'interview' },
    });
    assert.equal(updatedApplication.response.status, 200);
    assert.equal(updatedApplication.data.status, 'interview');

    const createdTask = await request('POST', '/api/tasks', {
      token: userToken,
      body: { title: 'Run API test', priority: 'high', applicationId },
    });
    assert.equal(createdTask.response.status, 201);
    taskId = createdTask.data._id;

    const listedTasks = await request('GET', '/api/tasks', { token: userToken });
    assert.equal(listedTasks.response.status, 200);
    assert.ok(listedTasks.data.some((item) => item._id === taskId));

    const updatedTask = await request('PATCH', `/api/tasks/${taskId}`, {
      token: userToken,
      body: { completed: true },
    });
    assert.equal(updatedTask.response.status, 200);
    assert.equal(updatedTask.data.completed, true);

    const deletedTask = await request('DELETE', `/api/tasks/${taskId}`, { token: userToken });
    assert.equal(deletedTask.response.status, 200);

    const deletedApplication = await request('DELETE', `/api/applications/${applicationId}`, {
      token: userToken,
    });
    assert.equal(deletedApplication.response.status, 200);
    applicationId = null;

    const users = await request('GET', '/api/admin/users', { token: adminToken });
    assert.equal(users.response.status, 200);
    assert.ok(users.data.some((item) => item._id === userId));

    const managedUsername = `admintest_${suffix}`;
    const managedUser = await request('POST', '/api/admin/users', {
      token: adminToken,
      body: {
        name: 'Admin Managed Test',
        username: managedUsername,
        email: `${managedUsername}@example.com`,
        password: 'ManagedTest!123',
        role: 'user',
        status: 'active',
      },
    });
    assert.equal(managedUser.response.status, 201);
    const managedUserId = managedUser.data._id;

    const updatedManagedUser = await request('PATCH', `/api/admin/users/${managedUserId}`, {
      token: adminToken,
      body: { name: 'Updated Admin Test', status: 'suspended' },
    });
    assert.equal(updatedManagedUser.response.status, 200);
    assert.equal(updatedManagedUser.data.status, 'suspended');

    const deletedManagedUser = await request('DELETE', `/api/admin/users/${managedUserId}`, {
      token: adminToken,
    });
    assert.equal(deletedManagedUser.response.status, 200);

    const auditLogs = await request('GET', '/api/admin/audit-logs', { token: adminToken });
    assert.equal(auditLogs.response.status, 200);
    assert.ok(Array.isArray(auditLogs.data));

    const unknown = await request('GET', '/api/unknown');
    assert.equal(unknown.response.status, 404);

    console.log('API integration tests passed');
  } finally {
    if (adminToken && userId) {
      await request('DELETE', `/api/admin/users/${userId}`, { token: adminToken }).catch(() => {});
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

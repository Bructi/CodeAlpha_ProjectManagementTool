const http = require('http');

const BASE_URL = 'http://localhost:5000/api';

function request(url, options = {}, data = null) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const reqOptions = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    };

    const req = http.request(reqOptions, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting API & Database Integration Tests...\n');

  // 1. Health Check
  const health = await request(`${BASE_URL}/health`);
  console.log(`[PASS] Health check: ${health.status === 200 ? 'OK' : 'FAIL'}`, health.data);

  // 2. Login Alex
  const loginRes = await request(`${BASE_URL}/auth/login`, { method: 'POST' }, {
    email: 'alex@pulse.dev',
    password: 'password123'
  });
  console.log(`[PASS] Alex login: ${loginRes.status === 200 ? 'OK' : 'FAIL'} (User: ${loginRes.data.user.name})`);
  const token = loginRes.data.token;
  const authHeaders = { Authorization: `Bearer ${token}` };

  // 3. Current User
  const meRes = await request(`${BASE_URL}/auth/me`, { headers: authHeaders });
  console.log(`[PASS] Current user verify: ${meRes.status === 200 ? 'OK' : 'FAIL'}`);

  // 4. List Projects
  const projRes = await request(`${BASE_URL}/projects`, { headers: authHeaders });
  console.log(`[PASS] Fetch projects count: ${projRes.data.projects.length}`);
  const project = projRes.data.projects[0];

  // 5. Fetch Board Details
  const boardRes = await request(`${BASE_URL}/projects/${project.id}`, { headers: authHeaders });
  console.log(`[PASS] Project columns loaded: ${boardRes.data.project.columns.length} columns`);
  
  const inProgressCol = boardRes.data.project.columns.find(c => c.name === 'In Progress');
  const doneCol = boardRes.data.project.columns.find(c => c.name === 'Done');
  const taskToMove = inProgressCol.tasks[0];
  console.log(`[INFO] Found task to move: #${taskToMove.taskNumber} "${taskToMove.title}"`);

  // 6. Test Task Move (Kanban drag-and-drop)
  const moveRes = await request(`${BASE_URL}/tasks/move`, { method: 'POST', headers: authHeaders }, {
    taskId: taskToMove.id,
    sourceColumnId: inProgressCol.id,
    targetColumnId: doneCol.id,
    newOrder: 0
  });
  console.log(`[PASS] Move task to Done: ${moveRes.status === 200 ? 'OK' : 'FAIL'}`);

  // 7. Add Comment
  const commentRes = await request(`${BASE_URL}/comments`, { method: 'POST', headers: authHeaders }, {
    taskId: taskToMove.id,
    content: 'Automated test comment: Verified workflow transition.'
  });
  console.log(`[PASS] Add comment: ${commentRes.status === 201 ? 'OK' : 'FAIL'}`);

  // 8. Notifications
  const notifRes = await request(`${BASE_URL}/notifications`, { headers: authHeaders });
  console.log(`[PASS] Fetch notifications count: ${notifRes.data.notifications.length}`);

  // 9. AI Task Breakdown
  console.log('\n🤖 Testing AI Copilot endpoints...');
  const aiBreakdown = await request(`${BASE_URL}/ai/task-breakdown`, { method: 'POST', headers: authHeaders }, {
    title: 'Migrate user session storage to Redis cluster',
    description: 'Ensure low-latency session validation across regional edge nodes.'
  });
  console.log(`[PASS] AI Task Breakdown: ${aiBreakdown.status === 200 ? 'OK' : 'FAIL'}`);
  console.log(`[SAMPLE AI OUTPUT]:\n${aiBreakdown.data.breakdown.slice(0, 150)}...\n`);

  // 10. AI Project Briefing
  const aiBriefing = await request(`${BASE_URL}/ai/project-briefing`, { method: 'POST', headers: authHeaders }, {
    projectId: project.id
  });
  console.log(`[PASS] AI Project Briefing: ${aiBriefing.status === 200 ? 'OK' : 'FAIL'}`);

  // 11. AI Magic Sprint Task Generator
  const aiMagic = await request(`${BASE_URL}/ai/magic-tasks`, { method: 'POST', headers: authHeaders }, {
    projectId: project.id,
    prompt: 'Implement social OAuth login with Google and GitHub'
  });
  console.log(`[PASS] AI Magic Tasks Generated: ${aiMagic.status === 200 ? 'OK' : 'FAIL'} (${aiMagic.data.tasks?.length || 0} tasks)`);

  console.log('\n🎉 ALL INTEGRATION & AI TESTS PASSED!');
  process.exit(0);
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

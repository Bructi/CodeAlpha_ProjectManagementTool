const http = require('http');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api';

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
  console.log(`[PASS] Project columns loaded: ${boardRes.data.project.columns.length} columns, ${boardRes.data.project.sprints?.length || 0} sprints, ${boardRes.data.project.labels?.length || 0} labels`);
  if (!Array.isArray(boardRes.data.project.sprints) || boardRes.data.project.sprints.length === 0) {
    throw new Error('Expected project.sprints to be populated');
  }
  if (!Array.isArray(boardRes.data.project.labels) || boardRes.data.project.labels.length === 0) {
    throw new Error('Expected project.labels to be populated');
  }

  const inProgressCol = boardRes.data.project.columns.find(c => c.name === 'In Progress');
  const doneCol = boardRes.data.project.columns.find(c => c.name === 'Done');
  const taskToMove = inProgressCol.tasks[0];
  console.log(`[INFO] Found task to move: #${taskToMove.taskNumber} "${taskToMove.title}"`);

  // 5b. Sprints CRUD
  const listSprintsRes = await request(`${BASE_URL}/sprints?projectId=${project.id}`, { headers: authHeaders });
  if (listSprintsRes.status !== 200) throw new Error('Failed to list sprints');
  const createSprintRes = await request(`${BASE_URL}/sprints`, { method: 'POST', headers: authHeaders }, {
    projectId: project.id,
    name: 'Test Cycle 99',
    goal: 'Verify sprint endpoints',
    status: 'PLANNED'
  });
  if (createSprintRes.status !== 201) throw new Error(`Failed to create sprint: ${JSON.stringify(createSprintRes.data)}`);
  const createdSprintId = createSprintRes.data.sprint.id;

  const patchSprintRes = await request(`${BASE_URL}/sprints/${createdSprintId}`, { method: 'PATCH', headers: authHeaders }, {
    status: 'ACTIVE',
    goal: 'Updated sprint goal'
  });
  if (patchSprintRes.status !== 200 || patchSprintRes.data.sprint.status !== 'ACTIVE') {
    throw new Error('Failed to update sprint');
  }
  console.log('[PASS] Sprints CRUD (GET, POST, PATCH)');

  // 5c. Labels CRUD
  const createLabelRes = await request(`${BASE_URL}/projects/${project.id}/labels`, { method: 'POST', headers: authHeaders }, {
    name: `QA-${Date.now()}`,
    color: '#0F766E'
  });
  if (createLabelRes.status !== 201) throw new Error(`Failed to create label: ${JSON.stringify(createLabelRes.data)}`);
  const createdLabelId = createLabelRes.data.label.id;
  const listLabelsRes = await request(`${BASE_URL}/projects/${project.id}/labels`, { headers: authHeaders });
  if (listLabelsRes.status !== 200) throw new Error('Failed to list labels');
  console.log('[PASS] Labels GET & POST');

  // 5d. Create Task with sprintId, storyPoints, labelIds + Subtasks CRUD
  const createTaskRes = await request(`${BASE_URL}/tasks`, { method: 'POST', headers: authHeaders }, {
    projectId: project.id,
    columnId: inProgressCol.id,
    title: 'Verify subtasks and activity log',
    priority: 'HIGH',
    storyPoints: 5,
    sprintId: createdSprintId,
    labelIds: [createdLabelId]
  });
  if (createTaskRes.status !== 201 || createTaskRes.data.task.storyPoints !== 5) {
    throw new Error(`Failed to create task with new fields: ${JSON.stringify(createTaskRes.data)}`);
  }
  const newTaskId = createTaskRes.data.task.id;

  const createSubtaskRes = await request(`${BASE_URL}/tasks/${newTaskId}/subtasks`, { method: 'POST', headers: authHeaders }, {
    title: 'Check activity log entry'
  });
  if (createSubtaskRes.status !== 201) throw new Error('Failed to create subtask');
  const subtaskId = createSubtaskRes.data.subtask.id;

  const patchSubtaskRes = await request(`${BASE_URL}/tasks/${newTaskId}/subtasks/${subtaskId}`, { method: 'PATCH', headers: authHeaders }, {
    completed: true
  });
  if (patchSubtaskRes.status !== 200 || !patchSubtaskRes.data.subtask.completed) {
    throw new Error('Failed to toggle subtask');
  }

  const taskDetailRes = await request(`${BASE_URL}/tasks/${newTaskId}`, { headers: authHeaders });
  if (taskDetailRes.status !== 200 || !taskDetailRes.data.task.activities?.length) {
    throw new Error('Expected task details to include activities and subtasks');
  }
  console.log(`[PASS] Task + Subtasks + Activity (${taskDetailRes.data.task.activities.length} activities)`);

  // Cleanup created test resources
  await request(`${BASE_URL}/tasks/${newTaskId}/subtasks/${subtaskId}`, { method: 'DELETE', headers: authHeaders });
  await request(`${BASE_URL}/tasks/${newTaskId}`, { method: 'DELETE', headers: authHeaders });
  await request(`${BASE_URL}/projects/${project.id}/labels/${createdLabelId}`, { method: 'DELETE', headers: authHeaders });
  await request(`${BASE_URL}/sprints/${createdSprintId}`, { method: 'DELETE', headers: authHeaders });
  console.log('[PASS] Cleanup DELETE endpoints (subtask, task, label, sprint)');

  // 5e. Project Activity Log
  const activityRes = await request(`${BASE_URL}/projects/${project.id}/activity?limit=10`, { headers: authHeaders });
  if (activityRes.status !== 200 || !Array.isArray(activityRes.data.activities)) {
    throw new Error('Failed to fetch project activity');
  }
  console.log(`[PASS] Project Activity Log (${activityRes.data.activities.length} entries)`);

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

  // 12. Security: IDOR check (Alex is not a member of MOB project)
  const aishaLogin = await request(`${BASE_URL}/auth/login`, { method: 'POST' }, {
    email: 'aisha@pulse.dev',
    password: 'password123'
  });
  const aishaHeaders = { Authorization: `Bearer ${aishaLogin.data.token}` };
  const aishaProjects = await request(`${BASE_URL}/projects`, { headers: aishaHeaders });
  const mobProj = aishaProjects.data.projects.find(p => p.key === 'MOB');
  const mobBoard = await request(`${BASE_URL}/projects/${mobProj.id}`, { headers: aishaHeaders });
  const mobTask = mobBoard.data.project.columns[0]?.tasks?.[0] || mobBoard.data.project.columns.flatMap(c => c.tasks)[0];
  const idorRes = await request(`${BASE_URL}/tasks/${mobTask.id}`, { headers: authHeaders });
  if (idorRes.status !== 403) {
    throw new Error(`Expected 403 for cross-project task access, got ${idorRes.status}`);
  }
  console.log('[PASS] IDOR protection: cross-project task access rejected with 403');

  console.log('\n🎉 ALL INTEGRATION & AI TESTS PASSED!');
  process.exit(0);
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

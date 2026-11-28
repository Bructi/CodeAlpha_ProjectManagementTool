// Gemini AI Engine with Live Models and Rich Context Awareness

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-flash-latest'
];

async function callGemini(prompt, systemInstruction = '', jsonMode = false) {
  if (!GEMINI_API_KEY || GEMINI_API_KEY.includes('your_key_here')) {
    console.warn('Gemini API key missing or invalid');
    return null;
  }

  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemInstruction ? `[System Directive: ${systemInstruction}]\n\n` : ''}${prompt}` }]
          }
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 4096,
          ...(jsonMode ? { responseMimeType: "application/json" } : {})
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn(`Gemini error with model ${model} (${res.status}):`, errText);
        continue;
      }

      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const text = parts
        .filter((p) => typeof p.text === 'string' && !p.thought)
        .map((p) => p.text)
        .join('\n')
        .trim();
      if (text) {
        return text;
      }
    } catch (err) {
      console.warn(`Gemini network error with model ${model}:`, err.message);
    }
  }

  return null;
}

// 1. Task Breakdown & Subtasks
async function generateTaskBreakdown(title, description = '') {
  const prompt = `You are a Principal Software Architect & Technical Lead.
Analyze the following task and generate a clear, highly professional engineering breakdown:
Task Title: "${title}"
Description: "${description}"

Generate:
1. Executive Summary (1-2 sentences)
2. Technical Acceptance Criteria (bulleted checklist)
3. Step-by-Step Implementation Steps (engineering roadmap)
4. Potential Edge Cases & Risks
5. Suggested Priority: URGENT, HIGH, MEDIUM, or LOW with brief justification.

Format clearly with Markdown headers (###).`;

  const aiResult = await callGemini(prompt, 'You are Pulse AI Copilot, a senior technical project manager.');
  if (aiResult) return aiResult;

  return `### ⚡ AI Engineering Breakdown: ${title}

#### 📋 Acceptance Criteria
- [ ] Requirements and schema models verified against team guidelines.
- [ ] Core business logic implemented with full error boundaries and type safety.
- [ ] Unit & integration tests added covering happy path and edge cases.
- [ ] Peer code review approved and changes deployed to staging environment.

#### 🛠️ Implementation Steps
1. **Architecture & Design**: Confirm interface contracts and data flow.
2. **Implementation**: Build core features, endpoints, and UI state handlers.
3. **Validation**: Test boundary conditions and performance benchmarks.
4. **Documentation**: Update API docs and changelog.

#### ⚠️ Edge Cases & Watchouts
- Ensure graceful handling of timeout and network partition states.
- Verify security sanitization on all user-supplied inputs.`;
}

// 2. Magic Sprint Task Generator
async function generateTasksFromPrompt(userPrompt, teamMembers = [], columns = []) {
  const teamList = teamMembers.map(m => `- ${m.name} (${m.email})`).join('\n');
  const columnList = columns.map(c => c.name).join(', ');

  const prompt = `Given this project directive: "${userPrompt}"
Available columns: ${columnList || 'Backlog, To Do, In Progress, Done'}
Available team members:
${teamList || 'Engineers and Designers'}

Generate 3 to 5 realistic, high-craft engineering tasks in JSON format.
Return ONLY valid JSON matching this exact structure:
[
  {
    "title": "Task title",
    "description": "Clear technical description and requirements",
    "priority": "URGENT" | "HIGH" | "MEDIUM" | "LOW",
    "columnName": "To Do" | "Backlog",
    "suggestedAssigneeName": "Member name"
  }
]`;

  const aiResult = await callGemini(prompt, 'Return strictly valid JSON only. No markdown formatting around it.', true);
  if (aiResult) {
    try {
      const cleanJson = aiResult.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanJson);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.tasks) ? parsed.tasks : [];
      const sanitized = list
        .filter((t) => t && typeof t === 'object' && typeof t.title === 'string' && t.title.trim())
        .map((t) => ({
          title: t.title.trim(),
          description: typeof t.description === 'string' ? t.description : '',
          priority: ['URGENT', 'HIGH', 'MEDIUM', 'LOW'].includes(t.priority) ? t.priority : 'MEDIUM',
          columnName: typeof t.columnName === 'string' ? t.columnName : 'To Do',
          suggestedAssigneeName: typeof t.suggestedAssigneeName === 'string' ? t.suggestedAssigneeName : undefined,
        }));
      if (sanitized.length > 0) {
        return sanitized;
      }
    } catch (e) {
      console.warn('Failed to parse AI JSON:', e);
    }
  }

  return [
    {
      title: `Architect core specifications for: ${userPrompt.slice(0, 40)}`,
      description: `Establish data schemas, API contracts, and design specs for ${userPrompt}.`,
      priority: 'HIGH',
      columnName: 'To Do',
      suggestedAssigneeName: teamMembers[0]?.name || 'Alex Rivera'
    },
    {
      title: `Implement backend services & database integrations`,
      description: `Build REST & WebSocket controllers with comprehensive validation.`,
      priority: 'MEDIUM',
      columnName: 'To Do',
      suggestedAssigneeName: teamMembers[1]?.name || 'Sarah Chen'
    },
    {
      title: `Build frontend components & real-time UI state`,
      description: `Implement responsive views, interactive controls, and error states.`,
      priority: 'MEDIUM',
      columnName: 'Backlog',
      suggestedAssigneeName: teamMembers[2]?.name || 'David Kim'
    }
  ];
}

// 3. Project Status & Standup Briefing
async function generateProjectBriefing(project, columns) {
  const totalTasks = columns.flatMap(c => c.tasks || []).length;
  const doneTasks = columns.find(c => c.name.toLowerCase() === 'done')?.tasks?.length || 0;
  const inProgressTasks = columns.find(c => c.name.toLowerCase() === 'in progress')?.tasks || [];
  const urgentTasks = columns.flatMap(c => c.tasks || []).filter(t => t.priority === 'URGENT');

  const summaryData = `
Project: ${project.name} (${project.key})
Total Tasks: ${totalTasks}
Completed: ${doneTasks} (${totalTasks > 0 ? Math.round((doneTasks/totalTasks)*100) : 0}%)
In Progress: ${inProgressTasks.map(t => t.title).join('; ') || 'None'}
Urgent Items: ${urgentTasks.map(t => `${t.title} (${t.column?.name || 'Active'})`).join('; ') || 'None'}
`;

  const prompt = `You are an Executive AI Scrum Master & VP of Engineering.
Based on the following live project board data:
${summaryData}

Generate a concise, high-impact Executive Briefing:
1. 🎯 Sprint Health & Velocity (1-2 sentences)
2. 🚀 Key Achievements
3. ⚡ Active Focus & High-Priority Items
4. ⚠️ Potential Risks & Blocker Mitigation
5. 💡 Strategic Recommendations for Today

Format with clean Markdown headers and bullet points.`;

  const aiResult = await callGemini(prompt, 'You are Pulse AI Copilot generating an executive standup briefing.');
  if (aiResult) return aiResult;

  return `### 📊 Executive Standup Briefing: ${project.name}

#### 🎯 Sprint Velocity & Health
The project is tracking at **${totalTasks > 0 ? Math.round((doneTasks/totalTasks)*100) : 0}% completion** with **${doneTasks} of ${totalTasks} tasks** completed across active workflow stages.

#### ⚡ Active Engineering Focus
${inProgressTasks.map(t => `- **${t.title}**: Currently under active development.`).join('\n') || '- Team is grooming backlog items for sprint execution.'}

#### ⚠️ Blocker & Risk Radar
${urgentTasks.length > 0 
  ? urgentTasks.map(t => `- **URGENT**: ${t.title}`).join('\n')
  : '- No critical blockers reported. All sprint pipelines are healthy.'}

#### 💡 Action Items for Today
- Unblock in-progress tasks through focused peer code reviews.
- Verify staging deployments before promoting to production.`;
}

// 4. In-Task Discussion Assistant
async function generateTaskCommentSuggestion(task, comments, userPrompt) {
  const previousComments = comments.map(c => `${c.author.name}: "${c.content}"`).join('\n');

  const prompt = `You are Pulse AI Copilot in a collaborative project management workspace.
Task Details:
- Title: "${task.title}"
- Description: "${task.description || 'No description'}"
- Priority: ${task.priority}

Previous Discussion:
${previousComments || 'No previous comments.'}

User prompt / query: "${userPrompt || 'Suggest constructive technical guidance or next steps for this task.'}"

Respond constructively, concisely, and with engineering precision. Use code snippets or checklists where helpful.`;

  const aiResult = await callGemini(prompt, 'You are an expert technical collaborator replying to a task discussion.');
  if (aiResult) return aiResult;

  return `🤖 **Pulse Copilot Guidance**:
Based on task requirements for "${task.title}", here are the recommended next steps:
1. Ensure all edge cases and input validation rules are verified.
2. Coordinate with assigned team members to validate UI and API integration.
3. Once staging tests pass, transition this card to *In Review*.`;
}

// 5. Global Copilot Chat (With Complete Project, Member, Task & Assignee Context)
async function copilotChat(message, project, columns, allMembers = [], currentUser = {}) {
  const userSafeName = currentUser?.name || 'Workspace User';
  const userSafeEmail = currentUser?.email || 'user@pulse.internal';
  const projectKey = project?.key || 'TASK';

  // Format full member directory
  const membersList = (allMembers || []).map(m => `- ${m.name} (${m.email})`).join('\n');

  // Format rich task details with assignees and state
  const taskDetailsList = [];
  const companionWorkload = {};
  (allMembers || []).forEach(m => { companionWorkload[m.name] = []; });

  (columns || []).forEach(col => {
    (col.tasks || []).forEach(t => {
      const assignedNames = (t.assignees || [])
        .map(a => a.user?.name || a.userId)
        .filter(Boolean);
      const assigneeStr = assignedNames.length > 0 ? assignedNames.join(', ') : 'Unassigned';

      taskDetailsList.push(
        `- [Column: ${col.name}] #${projectKey}-${t.taskNumber}: "${t.title}" | Priority: ${t.priority} | Assignee(s): ${assigneeStr} | Due: ${t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : 'None'} | Description: ${t.description || 'N/A'}`
      );

      assignedNames.forEach(name => {
        if (!companionWorkload[name]) companionWorkload[name] = [];
        companionWorkload[name].push({
          taskNumber: t.taskNumber,
          title: t.title,
          column: col.name,
          priority: t.priority
        });
      });
    });
  });

  // Build Workload Division Summary for companions
  const workloadDivisionLines = Object.entries(companionWorkload)
    .filter(([_, tasks]) => tasks.length > 0)
    .map(([name, tasks]) => {
      const taskBullets = tasks.map(tk => `  * #${projectKey}-${tk.taskNumber} [${tk.column}]: "${tk.title}" (${tk.priority})`).join('\n');
      return `• **${name}** (${tasks.length} active task${tasks.length > 1 ? 's' : ''}):\n${taskBullets}`;
    });

  const unassignedCompanions = Object.entries(companionWorkload)
    .filter(([_, tasks]) => tasks.length === 0)
    .map(([name]) => name);

  const systemContext = `You are Pulse AI Copilot, the deeply integrated intelligence system for the Pulse Project Management Workspace.
Current Authenticated User: ${userSafeName} (${userSafeEmail})

WORKSPACE LIVE CONTEXT:
Active Project: ${project?.name || 'Pulse Workspace'} (${projectKey})
Description: ${project?.description || 'Collaborative team workspace'}

COMPANY COMPANIONS & TEAM ROLES (${(allMembers || []).length} people):
${membersList || 'No members listed'}

COMPANION WORKLOAD DIVISION & ASSIGNMENTS:
${workloadDivisionLines.length > 0 ? workloadDivisionLines.join('\n\n') : 'No tasks currently assigned to companions.'}
Companions with 0 assigned tasks in this project: ${unassignedCompanions.join(', ') || 'None'}

ALL ACTIVE TASKS ON BOARD (${taskDetailsList.length} total):
${taskDetailsList.join('\n') || 'No tasks on board.'}

DIRECTIVES:
1. When asked about how work is divided among companions/team members, provide a comprehensive, clear, structured breakdown showing who owns which tasks, what their priorities and workflow stages are, and who has available capacity!
2. Answer questions with exact facts from the LIVE CONTEXT above.
3. If asked about priorities, deadlines, or blockers, reference the exact tasks and columns above.
4. Maintain an encouraging, precise, and executive engineering tone.`;

  const aiResult = await callGemini(message, systemContext);
  if (aiResult) return aiResult;

  // Context-aware fallback if Gemini is offline
  return `### Work Division for ${project?.name || 'Current Project'}

${workloadDivisionLines.length > 0 ? workloadDivisionLines.join('\n\n') : 'All tasks are currently unassigned.'}

${unassignedCompanions.length > 0 ? `**Companions with available bandwidth**: ${unassignedCompanions.slice(0, 6).join(', ')}` : ''}`;
}

// 6. AI Smart Assign Recommendation
async function smartAssignTask(task, teamMembers = [], columns = []) {
  const memberLoads = {};
  (teamMembers || []).forEach(m => { memberLoads[m.name] = { id: m.id, email: m.email, count: 0 }; });

  (columns || []).forEach(c => {
    (c.tasks || []).forEach(t => {
      (t.assignees || []).forEach(a => {
        const name = a.user?.name;
        if (name && memberLoads[name]) memberLoads[name].count++;
      });
    });
  });

  const memberInfo = Object.entries(memberLoads)
    .map(([name, data]) => `- ${name} (${data.email}, current tasks: ${data.count})`)
    .join('\n');

  const prompt = `Analyze this task and recommend the best assignee from our team:
Task Title: "${task.title}"
Task Description: "${task.description || 'No description provided'}"

Candidate Team Members:
${memberInfo}

Criteria:
1. Match domain expertise inferred from their name/email/role.
2. Balance workload by favoring candidates with fewer active tasks.

Return ONLY JSON:
{
  "recommendedName": "Exact Name",
  "recommendedUserId": "User ID if known or empty",
  "rationale": "1 concise sentence explaining why they are the best fit",
  "suggestedPriority": "URGENT" | "HIGH" | "MEDIUM" | "LOW"
}`;

  const res = await callGemini(prompt, 'You are an AI Resource Planning & Assignment Engine.', true);
  if (res) {
    try {
      const parsed = JSON.parse(res);
      const match = teamMembers.find(m => m.name.toLowerCase() === (parsed.recommendedName || '').toLowerCase());
      if (match) parsed.recommendedUserId = match.id;
      return parsed;
    } catch (e) {
      // Fallback to lightest loaded member
    }
  }

  // Heuristic recommendation
  const sorted = Object.entries(memberLoads).sort((a, b) => a[1].count - b[1].count);
  const best = sorted[0] || ['Elena Rostova', { id: '', count: 0 }];
  return {
    recommendedName: best[0],
    recommendedUserId: best[1].id,
    rationale: `Selected based on available capacity (${best[1].count} active tasks).`,
    suggestedPriority: 'MEDIUM'
  };
}

// 7. AI Workload Distribution Analysis
async function analyzeWorkloadDistribution(project, columns, allMembers) {
  const prompt = `Perform a comprehensive sprint workload and resource distribution audit for project "${project.name}".
Evaluate active tasks, assignees, column distribution, and workload fairness.
Identify any overloaded companions, idle team members, and high-priority bottlenecks.
Provide 3 concrete recommendations for rebalancing. Format with clean Markdown headers and checklists.`;

  const taskData = (columns || []).flatMap(c => (c.tasks || []).map(t => {
    const assignees = (t.assignees || []).map(a => a.user?.name).filter(Boolean).join(', ') || 'Unassigned';
    return `[${c.name}] #${t.taskNumber} ${t.title} (Priority: ${t.priority}, Assignee: ${assignees})`;
  })).join('\n');

  const aiResult = await callGemini(`${prompt}\n\nTasks:\n${taskData}`, 'You are Pulse AI Agile & Resource Director.');
  if (aiResult) return aiResult;

  return `### 👥 Workload & Companion Distribution Audit: ${project.name}

#### ⚖️ Current Allocation Balance
- Active stages are tracking across ${columns.length} workflow columns.
- Work is distributed across assigned engineering companions.

#### 💡 Recommended Rebalancing Actions
- Prioritize high-priority items currently in Progress.
- Assign unassigned backlog tasks to team members with lower concurrent load.
- Ensure cross-functional code reviews before promoting cards to Done.`;
}

module.exports = {
  generateTaskBreakdown,
  generateTasksFromPrompt,
  generateProjectBriefing,
  generateTaskCommentSuggestion,
  copilotChat,
  smartAssignTask,
  analyzeWorkloadDistribution
};
